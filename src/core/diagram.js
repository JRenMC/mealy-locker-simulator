// @ts-check

export function buildSvg(definition, options = {}) {
  const current = options.current || definition.q0;
  const compact = Boolean(options.compact);
  const states = compact
    ? ["q_vacant", "q_v1", "q_occupied", "q_o1", "q_err_v", "q_err_o"]
    : definition.Q;

  const positions = {};
  states.forEach((state, index) => {
    const col = index % 6;
    const row = Math.floor(index / 6);
    positions[state] = { x: 70 + col * 145, y: 70 + row * 120 };
  });
  if (compact) {
    positions.q_vacant = { x: 100, y: 90 };
    positions.q_v1 = { x: 320, y: 90 };
    positions.q_occupied = { x: 540, y: 90 };
    positions.q_o1 = { x: 760, y: 90 };
    positions.q_err_v = { x: 320, y: 220 };
    positions.q_err_o = { x: 760, y: 220 };
  }

  const nodeLabels = compact
    ? { q_v1: "q_v1..q_v10", q_o1: "q_o1..q_o10" }
    : {};

  const nodes = states.map((state) => {
    const pos = positions[state];
    const cls = state === current ? "diagram-node current" : "diagram-node";
    return `<g class="${cls}" data-state="${state}"><rect x="${pos.x - 58}" y="${pos.y - 23}" width="116" height="46" rx="8"/><text x="${pos.x}" y="${pos.y + 5}" text-anchor="middle">${nodeLabels[state] || state}</text></g>`;
  }).join("");

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 920 ${compact ? 300 : 540}" role="img" aria-label="Mealy machine state diagram">${nodes}</svg>`;
}
