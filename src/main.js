// @ts-check
import "./styles.css";
import { dispatch, initialSnapshot } from "./core/machine.js";
import { STATES, INPUTS, OUTPUTS, DEFINITION, rules } from "./core/definition.js";
import { buildSvg } from "./core/diagram.js";
import { validate } from "./core/validate.js";
import { PREDEFINED_CASES } from "./core/testcases.js";

const storageKey = "mealy-locker-snapshot";
const themeKey = "mealy-locker-theme";
let snapshot = loadSnapshot();
let showDigits = false;
let muted = true;
let expandedTable = false;
let compactDiagram = false;
let theoryTab = "formal";
let testRunning = null;
let testPosition = 0;
let testCaseResult = null;
let testSnapshot = initialSnapshot();
let demoRunning = false;
let demoPaused = false;
let demoPauseMessage = "";
let demoPosition = 0;
let demoTimer = null;

function loadSnapshot() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) || "null");
    if (saved && STATES.includes(saved.state) && typeof saved.buffer === "string") return saved;
  } catch {
    // Storage is optional.
  }
  return initialSnapshot();
}

function persist() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(snapshot));
  } catch {
    // Storage is optional.
  }
}

function resetMachine() {
  if (demoTimer) clearTimeout(demoTimer);
  demoRunning = false;
  demoPaused = false;
  demoPauseMessage = "";
  demoPosition = 0;
  snapshot = initialSnapshot();
  persist();
  render();
}

function keyLabel(key) {
  return key === "ENTER" ? "E" : key === "CLEAR" ? "C" : key === "OTHER" ? "*" : key;
}

function sendKey(key) {
  snapshot = dispatch(snapshot, key);
  persist();
  if (!muted && snapshot.lastOutput.includes("BEEP_ERROR")) beep();
  render();
}

function beep() {
  try {
    const context = new (window.AudioContext || window.webkitAudioContext)();
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.frequency.value = 180;
    gain.gain.value = 0.08;
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start();
    oscillator.stop(context.currentTime + 0.12);
  } catch {
    // Web Audio is optional.
  }
}

function esc(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
}

function route() {
  return (location.hash.slice(1) || "/").toLowerCase();
}

function shell(content) {
  const current = route();
  return `
    <header class="app-header">
      <button class="brand" data-route="/" aria-label="Simulator home">
        <span class="brand-mark">M</span><span><strong>Mealy Locker</strong><small>Finite-state simulator</small></span>
      </button>
      <nav class="top-nav" aria-label="Main navigation">
        ${navLink("/", "Simulator", current)}
        ${navLink("/theory", "Theory", current)}
        ${navLink("/tests", "Test Lab", current)}
        ${navLink("/verification", "Verification", current)}
      </nav>
      <div class="header-actions">
        <button id="theme-toggle" class="icon-button" aria-label="Toggle theme">${document.documentElement.dataset.theme === "dark" ? "☀" : "◐"}</button>
        <button id="reset-machine" class="reset-button">Reset</button>
      </div>
    </header>
    <main class="app-main">${content}</main>
    <div id="offline-status" class="offline-status" role="status"></div>
  `;
}

function navLink(path, label, current) {
  const active = current === path || (path === "/theory" && current.startsWith("/theory"));
  return `<button class="${active ? "active" : ""}" data-route="${path}">${label}</button>`;
}

function render() {
  const current = route();
  let content;
  if (current === "/theory") content = theoryView();
  else if (current === "/tests") content = testLabView();
  else if (current === "/verification") content = verificationView();
  else content = simulatorView();
  document.querySelector("#app").innerHTML = shell(content);
  bindEvents();
  updateOfflineStatus();
  requestAnimationFrame(() => {
    document.querySelectorAll(".live-panel .trace-table-wrap").forEach((container) => {
      container.scrollTop = container.scrollHeight;
    });
  });
}

function simulatorView() {
  const inVacant = snapshot.state.includes("v");
  const isError = snapshot.state === "q_err_v" || snapshot.state === "q_err_o";
  const digits = snapshot.buffer.split("");
  const idDigits = showDigits ? digits.slice(0, 6).join("") : "•".repeat(Math.min(digits.length, 6));
  const pinDigits = showDigits ? digits.slice(6, 10).join("") : "•".repeat(Math.max(0, digits.length - 6));
  const alertClass = snapshot.lastOutput.includes("BEEP_ERROR") ? "alerted" : "";

  return `
    <div class="sim-grid">
      <section class="panel simulator-panel ${alertClass}">
        <div class="section-heading"><div><span class="eyebrow">LIVE MACHINE</span><h1>Locker simulator</h1></div><div class="heading-actions"><button id="demo-flow" class="pill-button demo-button" ${demoRunning ? "disabled" : ""}>${demoRunning ? "Running demo..." : "▶ Run guided demo"}</button><button id="mute-toggle" class="icon-button" aria-label="${muted ? "Enable sound" : "Mute sound"}">${muted ? "🔇" : "🔊"}</button></div></div>
        <div class="mode-guide ${demoPaused ? "paused" : ""}">
          <span class="mode-step">${snapshot.state.includes("v") ? "1" : "2"}</span>
          <div><strong>${demoPaused ? demoPauseMessage : snapshot.state.includes("q_err") ? "Recover with CLEAR" : snapshot.state.includes("q_v") ? "Create a 10-digit credential" : "Enter a credential to unlock"}</strong><small>${demoPaused ? "Review the animation and trace, then continue the guided demo." : snapshot.state.includes("q_err") ? "The machine is holding the error state until CLEAR is pressed." : snapshot.state.includes("q_v") ? "Enter six ID digits and four PIN digits, then press ENTER." : "The saved credential stays in memory until a correct unlock."}</small></div>
          ${demoPaused ? `<button id="demo-continue" class="pill-button continue-button">Continue demo</button>` : ""}
        </div>
        <div class="locker-stage">
          <div class="locker ${snapshot.locked ? "locked" : "open"}">
            <div class="locker-door"><div class="locker-window">${snapshot.locked ? "LOCKED" : "VACANT"}</div><div class="locker-lock">${snapshot.locked ? "●" : "○"}</div></div>
          </div>
          <div class="locker-state">
            <span class="state-badge ${inVacant ? "vacant" : "occupied"}">${inVacant ? "Vacant" : snapshot.locked ? "Occupied" : "Occupied"}</span>
            <strong>${snapshot.locked ? "Locked" : "Unlocked"}</strong>
          </div>
        </div>

        <div class="credential-display" aria-label="Credential display">
          <div class="credential-row">
            <div><small>ID · 6 digits</small><strong>${idDigits || "••••••"}</strong></div>
            <div><small>PIN · 4 digits</small><strong>${pinDigits || "••••"}</strong></div>
            <button id="show-toggle" class="pill-button">${showDigits ? "Hide" : "Show"}</button>
          </div>
          <div class="progress"><span style="width:${snapshot.buffer.length * 10}%"></span></div>
          <div class="progress-label">${snapshot.buffer.length}/10 digits</div>
        </div>

        ${isError ? `<div class="error-banner" role="alert">Press CLEAR to recover</div>` : ""}

        <div class="status-strip" aria-live="polite">
          <div><small>Current state</small><code>${snapshot.state}</code></div>
          <div><small>Last input</small><code>${snapshot.lastInput || "—"}</code></div>
          <div><small>Next state</small><code>${snapshot.lastNext || "—"}</code></div>
          <div><small>Output</small><span>${snapshot.lastOutput.length ? snapshot.lastOutput.map((x) => `<b class="chip">${x}</b>`).join("") : "<b>—</b>"}</span></div>
        </div>

        <div class="keypad" aria-label="Locker keypad">
          ${"123456789".split("").map((digit) => `<button class="key" data-key="${digit}" aria-label="Digit ${digit}">${digit}</button>`).join("")}
          <button class="key utility" data-key="OTHER" aria-label="Invalid key">*</button>
          <button class="key" data-key="0" aria-label="Digit 0">0</button>
          <button class="key utility" data-key="CLEAR" aria-label="Clear">CLEAR</button>
          <button class="key enter" data-key="ENTER" aria-label="Enter">ENTER</button>
        </div>
      </section>

      <aside class="panel live-panel">
        <div class="section-heading"><div><span class="eyebrow">TRACE</span><h2>Step log</h2></div><button id="copy-trace" class="pill-button">Copy</button></div>
        ${traceView()}
      </aside>
    </div>
  `;
}

function traceView(limit = null) {
  const rows = limit ? snapshot.trace.slice(-limit) : snapshot.trace;
  if (!rows.length) return `<div class="empty-state">No steps yet. Press a keypad key to begin.</div>`;
  return `<div class="trace-table-wrap"><table class="trace-table"><thead><tr><th>Step</th><th>Before</th><th>Input</th><th>After</th><th>Output</th></tr></thead><tbody>${rows.map((row) => `<tr><td>${row.step}</td><td><code>${row.before}</code></td><td><code>${row.input}</code></td><td><code>${row.after}</code></td><td>${row.outputs.map((x) => `<b class="chip">${x}</b>`).join("+")}</td></tr>`).join("")}</tbody></table></div>`;
}

function theoryView() {
  return `
    <section class="page-header"><div><span class="eyebrow">THEORY</span><h1>Machine views</h1></div></section>
    <div class="theory-tabs" role="tablist">
      ${tabButton("formal", "Formal definition")}
      ${tabButton("table", "Transition table")}
      ${tabButton("diagram", "State diagram")}
      ${tabButton("trace", "Trace log")}
      ${tabButton("notes", "Model notes")}
    </div>
    ${theoryTab === "formal" ? formalView() : ""}
    ${theoryTab === "table" ? tableView() : ""}
    ${theoryTab === "diagram" ? diagramView() : ""}
    ${theoryTab === "trace" ? traceLogView() : ""}
    ${theoryTab === "notes" ? modelNotesView() : ""}
  `;
}

function tabButton(id, label) {
  return `<button role="tab" aria-selected="${theoryTab === id}" class="${theoryTab === id ? "active" : ""}" data-theory="${id}">${label}</button>`;
}

function formalView() {
  return `<div class="formal-grid"><article class="panel"><span class="eyebrow">SIX-TUPLE</span><h2><code>M = (Q, Σ, Δ, δ, λ, q₀)</code></h2><dl class="formal-list">
    <div><dt>Q</dt><dd>${STATES.length} states: 1 vacant + 10 entry states + 1 occupied + 10 entry states + 2 error states</dd></div>
    <div><dt>Σ</dt><dd>${INPUTS.map((x) => `<code>${x}</code>`).join(", ")}</dd></div>
    <div><dt>Δ</dt><dd>${OUTPUTS.map((x) => `<code>${x}</code>`).join(", ")}</dd></div>
    <div><dt>δ</dt><dd><code>Q × Σ → Q</code></dd></div>
    <div><dt>λ</dt><dd><code>Q × Σ → Δ*</code></dd></div>
    <div><dt>q₀</dt><dd><code>${DEFINITION.q0}</code></dd></div>
  </dl></article><article class="panel count-card"><span class="eyebrow">DERIVED COUNTS</span><div class="count-grid"><div><strong>24</strong><span>States</span></div><div><strong>5</strong><span>Inputs</span></div><div><strong>7</strong><span>Outputs</span></div><div><strong>120</strong><span>Rules</span></div></div></article></div>`;
}

function tableView() {
  const displayed = expandedTable ? STATES : compactTableStates();
  return `<article class="panel"><div class="section-heading"><div><span class="eyebrow">TRANSITION FUNCTION</span><h2>Transition table</h2></div><button id="expand-table" class="pill-button">${expandedTable ? "Collapse" : "Expand all 24 states"}</button></div>
    <div class="table-wrap"><table class="transition-table"><thead><tr><th>State</th><th>DIGIT</th><th>ENTER</th><th>ENTER_MATCH</th><th>CLEAR</th><th>OTHER</th></tr></thead><tbody>${displayed.map((state) => `<tr><td><code>${state}</code></td>${INPUTS.map((input) => {
      const rule = rules[`${state}|${input}`];
      if (!rule) return "<td>—</td>";
      const highlighted = snapshot.lastInput === input && snapshot.lastBefore === state ? "highlight" : "";
      return `<td class="${highlighted}"><code>${rule.next}</code><br><span>${rule.outputs.join("+")}</span></td>`;
    }).join("")}</tr>`).join("")}</tbody></table></div></article>`;
}

function compactTableStates() {
  return ["q_vacant", "q_v1", "q_v10", "q_err_v", "q_occupied", "q_o1", "q_o10", "q_err_o"];
}

function diagramView() {
  return `<article class="panel"><div class="section-heading"><div><span class="eyebrow">GRAPH</span><h2>State diagram</h2></div><div><button id="compact-diagram" class="pill-button">${compactDiagram ? "Expanded" : "Compact"}</button><button id="download-svg" class="pill-button">SVG</button><button id="download-png" class="pill-button">PNG</button></div></div><div class="diagram-wrap">${buildSvg(DEFINITION, { compact: compactDiagram, current: snapshot.state })}</div></article>`;
}

function traceLogView() {
  return `<article class="panel"><div class="section-heading"><div><span class="eyebrow">EXECUTION</span><h2>Trace log</h2></div><div><button id="export-csv" class="pill-button">CSV</button><button id="export-md" class="pill-button">Markdown</button><button id="trace-reset" class="pill-button">Reset trace</button></div></div>${traceView()}</article>`;
}

function modelNotesView() {
  return `<article class="panel notes-panel"><span class="eyebrow">MODEL NOTES</span><h2>Design rules</h2><ul><li><strong>Comparator:</strong> ENTER becomes ENTER_MATCH only in <code>q_o10</code> when the 10-digit buffer exactly equals memory.</li><li><strong>Auxiliary registers:</strong> the input buffer and memory are outside the finite-state set.</li><li><strong>Digit count:</strong> q_vn and q_on encode n typed digits; the UI derives progress from the buffer.</li><li><strong>Credential display:</strong> digits 1–6 are ID and 7–10 are PIN.</li><li><strong>Output symbols:</strong> LOCK and UNLOCK are model signals, not real electrical commands.</li><li><strong>Educational model:</strong> this is not a real security system.</li></ul></article>`;
}

function testLabView() {
  return `<section class="page-header"><div><span class="eyebrow">ACADEMIC CHECK</span><h1>Test Lab</h1></div></section><div class="test-layout"><aside class="panel test-list"><h2>Predefined cases</h2>${PREDEFINED_CASES.map((testCase, index) => `<button class="test-case ${testRunning === index ? "active" : ""}" data-case="${index}"><span>${index + 1}</span><strong>${esc(testCase.name)}</strong></button>`).join("")}</aside><section class="panel test-runner"><div class="section-heading"><div><span class="eyebrow">CASE RUNNER</span><h2>${testRunning === null ? "Select a case" : esc(PREDEFINED_CASES[testRunning].name)}</h2></div><div><button id="run-selected" class="pill-button" ${testRunning === null ? "disabled" : ""}>Run all</button><button id="next-step" class="pill-button" ${testRunning === null ? "disabled" : ""}>Next</button></div></div>${testRunnerBody()}</section></div>`;
}

function testRunnerBody() {
  if (testRunning === null) {
    return `<div class="own-sequence"><label for="own-sequence">Your sequence <small>Use digits, E, C, X</small></label><div class="sequence-row"><input id="own-sequence" value="1 2 3 4 5 6 7 8 9 0 E" /><button id="run-own" class="pill-button">Run</button></div></div>`;
  }
  const testCase = PREDEFINED_CASES[testRunning];
  const status = testCaseResult ? `<div class="test-result ${testCaseResult.pass ? "pass" : "fail"}">${testCaseResult.pass ? "PASS" : "FAIL"} · Final state ${testCaseResult.actual}</div>` : "";
  return `${status}<div class="sequence-chips">${testCase.keys.map((key) => `<b>${keyLabel(key)}</b>`).join("")}</div><div class="test-expectation"><div><small>Expected final state</small><code>${testCase.finalState}</code></div><div><small>Expected last output</small><code>${testCase.lastOutputs.join("+")}</code></div></div><div id="case-trace">${traceView()}</div>`;
}

function verificationView() {
  const result = validate();
  const checks = [
    ["Total", result.total, `${result.pairCount}/${result.expectedPairs} pairs defined`],
    ["Deterministic", result.deterministic, "No duplicate rule keys"],
    ["Closed", result.closed, "Targets and outputs belong to the formal sets"],
    ["Reachable", result.reachable, result.unreachable.length ? `Unreachable: ${result.unreachable.join(", ")}` : "All 24 states reachable"],
    ["No deadlock", result.noDeadlock, "Every state has CLEAR recovery"],
    ["Cyclic", result.cyclic, "q_vacant → q_occupied → q_vacant"],
  ];
  return `<section class="page-header"><div><span class="eyebrow">VERIFICATION</span><h1>Formal checks</h1></div></section><div class="verification-grid">${checks.map(([name, pass, detail]) => `<article class="panel check-card ${pass ? "pass" : "fail"}"><div class="check-icon">${pass ? "✓" : "×"}</div><div><h2>${name}</h2><p>${detail}</p></div></article>`).join("")}</div>`;
}

function bindEvents() {
  document.querySelectorAll("[data-route]").forEach((button) => button.addEventListener("click", () => {
    location.hash = button.dataset.route;
  }));

  document.querySelector("#reset-machine")?.addEventListener("click", resetMachine);
  document.querySelector("#theme-toggle")?.addEventListener("click", toggleTheme);
  document.querySelector("#show-toggle")?.addEventListener("click", () => { showDigits = !showDigits; render(); });
  document.querySelector("#mute-toggle")?.addEventListener("click", () => { muted = !muted; render(); });
  document.querySelector("#demo-flow")?.addEventListener("click", runGuidedDemo);
  document.querySelector("#demo-continue")?.addEventListener("click", continueGuidedDemo);
  document.querySelectorAll("[data-key]").forEach((button) => button.addEventListener("click", () => sendKey(button.dataset.key)));

  document.querySelector("#copy-trace")?.addEventListener("click", async (event) => {
    try {
      await navigator.clipboard?.writeText(traceText());
      event.currentTarget.textContent = "Copied";
      setTimeout(() => { event.currentTarget.textContent = "Copy"; }, 1200);
    } catch {
      event.currentTarget.textContent = "Unavailable";
    }
  });
  document.querySelector("#expand-table")?.addEventListener("click", () => { expandedTable = !expandedTable; render(); });
  document.querySelector("#compact-diagram")?.addEventListener("click", () => { compactDiagram = !compactDiagram; render(); });
  document.querySelector("#download-svg")?.addEventListener("click", downloadSvg);
  document.querySelector("#download-png")?.addEventListener("click", downloadPng);
  document.querySelector("#export-csv")?.addEventListener("click", () => downloadText("mealy-trace.csv", csvText(), "text/csv"));
  document.querySelector("#export-md")?.addEventListener("click", () => downloadText("mealy-trace.md", markdownText(), "text/markdown"));
  document.querySelector("#trace-reset")?.addEventListener("click", () => { snapshot = { ...snapshot, trace: [] }; persist(); render(); });

  document.querySelectorAll("[data-theory]").forEach((button) => button.addEventListener("click", () => { theoryTab = button.dataset.theory; render(); }));
  document.querySelectorAll("[data-case]").forEach((button) => button.addEventListener("click", () => {
    testRunning = Number(button.dataset.case);
    testPosition = 0;
    testCaseResult = null;
    testSnapshot = initialSnapshot();
    render();
  }));
  document.querySelector("#next-step")?.addEventListener("click", runTestNext);
  document.querySelector("#run-selected")?.addEventListener("click", runSelectedTest);
  document.querySelector("#run-own")?.addEventListener("click", runOwnSequence);
}

const guidedDemoSteps = [
  ...["1","2","3","4","5","6","7","8","9","0","ENTER"].map((key, index, keys) => ({
    key,
    pause: index === keys.length - 1 ? "Credential stored - locker locked" : null,
  })),
  ...["0","9","8","7","6","5","4","3","2","1","ENTER"].map((key, index, keys) => ({
    key,
    pause: index === keys.length - 1 ? "Wrong credential - error triggered" : null,
  })),
  { key: "CLEAR", pause: null },
  ...["1","2","3","4","5","6","7","8","9","0","ENTER"].map((key, index, keys) => ({
    key,
    pause: index === keys.length - 1 ? "Credential matched - locker unlocked" : null,
  })),
];

function runGuidedDemo() {
  if (demoRunning) return;
  if (demoTimer) clearTimeout(demoTimer);
  demoRunning = true;
  demoPaused = false;
  demoPauseMessage = "";
  demoPosition = 0;
  snapshot = initialSnapshot();
  persist();
  render();
  demoTimer = setTimeout(playNextDemoStep, 1000);
}

function playNextDemoStep() {
  if (!demoRunning || demoPaused) return;
  if (demoPosition >= guidedDemoSteps.length) {
    demoRunning = false;
    demoPaused = false;
    demoPauseMessage = "";
    render();
    return;
  }

  const step = guidedDemoSteps[demoPosition];
  demoPosition += 1;
  snapshot = dispatch(snapshot, step.key);
  persist();
  render();

  if (step.pause) {
    demoPaused = true;
    demoPauseMessage = step.pause;
    render();
    return;
  }
  demoTimer = setTimeout(playNextDemoStep, 1000);
}

function continueGuidedDemo() {
  if (!demoRunning || !demoPaused) return;
  demoPaused = false;
  demoPauseMessage = "";
  render();
  demoTimer = setTimeout(playNextDemoStep, 1000);
}

function toggleTheme() {
  const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  document.documentElement.dataset.theme = next;
  try { localStorage.setItem(themeKey, next); } catch { /* Storage is optional. */ }
  render();
}

function runTestNext() {
  if (testRunning === null) return;
  const testCase = PREDEFINED_CASES[testRunning];
  const keys = [...(testCase.setup || []), ...testCase.keys];
  if (testPosition >= keys.length) return;
  testSnapshot = dispatch(testSnapshot, keys[testPosition]);
  testPosition += 1;
  snapshot = testSnapshot;
  persist();
  if (testPosition >= keys.length) evaluateTest(testCase);
  render();
}

function runSelectedTest() {
  if (testRunning === null) return;
  const testCase = PREDEFINED_CASES[testRunning];
  testSnapshot = initialSnapshot();
  for (const key of [...(testCase.setup || []), ...testCase.keys]) testSnapshot = dispatch(testSnapshot, key);
  testPosition = ((testCase.setup || []).length + testCase.keys.length);
  evaluateTest(testCase);
  render();
}

function evaluateTest(testCase) {
  testCaseResult = {
    pass: testSnapshot.state === testCase.finalState && testSnapshot.lastOutput.join("+") === testCase.lastOutputs.join("+"),
    actual: testSnapshot.state,
  };
  snapshot = testSnapshot;
  persist();
}

function runOwnSequence() {
  const input = document.querySelector("#own-sequence")?.value || "";
  let own = initialSnapshot();
  const tokens = input.toUpperCase().match(/\d|E|C|X/g) || [];
  for (const token of tokens) {
    const key = token === "E" ? "ENTER" : token === "C" ? "CLEAR" : token === "X" ? "OTHER" : token;
    own = dispatch(own, key);
  }
  snapshot = own;
  persist();
  location.hash = "/";
  render();
}

function traceText() {
  return snapshot.trace.map((row) => `${row.step}. ${row.before} --${row.input}--> ${row.after} [${row.outputs.join("+")}]`).join("\n");
}

function csvText() {
  return ["Step,State before,Input,State after,Output", ...snapshot.trace.map((row) => [row.step, row.before, row.input, row.after, row.outputs.join("+")].join(","))].join("\n");
}

function markdownText() {
  return ["| Step | State before | Input | State after | Output |", "|---|---|---|---|---|", ...snapshot.trace.map((row) => `| ${row.step} | ${row.before} | ${row.input} | ${row.after} | ${row.outputs.join("+")} |`)].join("\n");
}

function downloadText(filename, text, type) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

function downloadSvg() {
  const svg = buildSvg(DEFINITION, { compact: compactDiagram, current: snapshot.state });
  downloadText("mealy-state-diagram.svg", svg, "image/svg+xml");
}

function downloadPng() {
  const svg = buildSvg(DEFINITION, { compact: compactDiagram, current: snapshot.state });
  const blob = new Blob([svg], { type: "image/svg+xml" });
  const url = URL.createObjectURL(blob);
  const image = new Image();
  image.onload = () => {
    const canvas = document.createElement("canvas");
    canvas.width = 920;
    canvas.height = compactDiagram ? 300 : 540;
    canvas.getContext("2d").drawImage(image, 0, 0);
    canvas.toBlob((png) => {
      if (!png) return;
      const downloadUrl = URL.createObjectURL(png);
      const link = document.createElement("a");
      link.href = downloadUrl;
      link.download = "mealy-state-diagram.png";
      link.click();
      URL.revokeObjectURL(downloadUrl);
    }, "image/png");
  };
  image.src = url;
}

function updateOfflineStatus() {
  const status = document.querySelector("#offline-status");
  if (!status) return;
  status.textContent = navigator.onLine ? "Online · Offline-ready" : "Offline · Running locally";
  status.className = `offline-status ${navigator.onLine ? "online" : "offline"}`;
}

window.addEventListener("hashchange", render);
window.addEventListener("offline", render);
window.addEventListener("online", render);
window.addEventListener("keydown", (event) => {
  if (document.activeElement?.tagName === "INPUT") return;
  if (/^\d$/.test(event.key)) sendKey(event.key);
  else if (event.key === "Enter") sendKey("ENTER");
  else if (event.key === "Backspace" || event.key === "Escape") sendKey("CLEAR");
});

try {
  document.documentElement.dataset.theme = localStorage.getItem(themeKey) || "light";
} catch {
  document.documentElement.dataset.theme = "light";
}

render();
