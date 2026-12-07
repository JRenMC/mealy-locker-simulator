// @ts-check

export const STATES = [
  "q_vacant",
  ...Array.from({ length: 10 }, (_, i) => `q_v${i + 1}`),
  "q_occupied",
  ...Array.from({ length: 10 }, (_, i) => `q_o${i + 1}`),
  "q_err_v",
  "q_err_o",
];

export const INPUTS = ["DIGIT", "ENTER", "ENTER_MATCH", "CLEAR", "OTHER"];
export const OUTPUTS = ["NONE", "UPDATE_UI", "WRITE_MEM", "CLEAR_MEM", "LOCK", "UNLOCK", "BEEP_ERROR"];

export const DEFINITION = {
  Q: STATES,
  Sigma: INPUTS,
  Delta: OUTPUTS,
  q0: "q_vacant",
};

export const rules = {};
let ruleCount = 0;

function setRule(state, inputs, next, outputs) {
  for (const input of inputs) {
    const key = `${state}|${input}`;
    if (rules[key]) throw new Error(`Duplicate transition: ${key}`);
    rules[key] = { state, input, next, outputs };
    ruleCount += 1;
  }
}

setRule("q_vacant", ["DIGIT"], "q_v1", ["UPDATE_UI"]);
setRule("q_vacant", ["ENTER", "ENTER_MATCH", "OTHER"], "q_err_v", ["BEEP_ERROR"]);
setRule("q_vacant", ["CLEAR"], "q_vacant", ["NONE"]);

for (let n = 1; n <= 9; n += 1) {
  setRule(`q_v${n}`, ["DIGIT"], `q_v${n + 1}`, ["UPDATE_UI"]);
  setRule(`q_v${n}`, ["ENTER", "ENTER_MATCH", "OTHER"], "q_err_v", ["BEEP_ERROR"]);
  setRule(`q_v${n}`, ["CLEAR"], "q_vacant", ["NONE"]);
}

setRule("q_v10", ["ENTER", "ENTER_MATCH"], "q_occupied", ["WRITE_MEM", "LOCK"]);
setRule("q_v10", ["DIGIT", "OTHER"], "q_err_v", ["BEEP_ERROR"]);
setRule("q_v10", ["CLEAR"], "q_vacant", ["NONE"]);

setRule("q_err_v", ["DIGIT", "ENTER", "ENTER_MATCH", "OTHER"], "q_err_v", ["BEEP_ERROR"]);
setRule("q_err_v", ["CLEAR"], "q_vacant", ["NONE"]);

setRule("q_occupied", ["DIGIT"], "q_o1", ["UPDATE_UI"]);
setRule("q_occupied", ["ENTER", "ENTER_MATCH", "OTHER"], "q_err_o", ["BEEP_ERROR"]);
setRule("q_occupied", ["CLEAR"], "q_occupied", ["NONE"]);

for (let n = 1; n <= 9; n += 1) {
  setRule(`q_o${n}`, ["DIGIT"], `q_o${n + 1}`, ["UPDATE_UI"]);
  setRule(`q_o${n}`, ["ENTER", "ENTER_MATCH", "OTHER"], "q_err_o", ["BEEP_ERROR"]);
  setRule(`q_o${n}`, ["CLEAR"], "q_occupied", ["NONE"]);
}

setRule("q_o10", ["ENTER_MATCH"], "q_vacant", ["CLEAR_MEM", "UNLOCK"]);
setRule("q_o10", ["ENTER"], "q_err_o", ["BEEP_ERROR"]);
setRule("q_o10", ["DIGIT", "OTHER"], "q_err_o", ["BEEP_ERROR"]);
setRule("q_o10", ["CLEAR"], "q_occupied", ["NONE"]);

setRule("q_err_o", ["DIGIT", "ENTER", "ENTER_MATCH", "OTHER"], "q_err_o", ["BEEP_ERROR"]);
setRule("q_err_o", ["CLEAR"], "q_occupied", ["NONE"]);

export const transitionRuleCount = ruleCount;

