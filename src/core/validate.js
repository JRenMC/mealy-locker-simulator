// @ts-check
import { STATES, INPUTS, OUTPUTS, DEFINITION, rules } from "./definition.js";

export function validate() {
  const total = STATES.length * INPUTS.length;
  let pairCount = 0;
  let deterministic = true;
  let closed = true;

  for (const state of STATES) {
    for (const input of INPUTS) {
      const rule = rules[`${state}|${input}`];
      if (rule) pairCount += 1;
      else deterministic = false;
    }
  }

  for (const rule of Object.values(rules)) {
    if (!STATES.includes(rule.next)) closed = false;
    if (rule.outputs.some((output) => !OUTPUTS.includes(output))) closed = false;
  }

  const reachable = new Set([DEFINITION.q0]);
  const queue = [DEFINITION.q0];
  while (queue.length) {
    const state = queue.shift();
    for (const input of INPUTS) {
      const next = rules[`${state}|${input}`]?.next;
      if (next && !reachable.has(next)) {
        reachable.add(next);
        queue.push(next);
      }
    }
  }

  let noDeadlock = true;
  for (const state of STATES) {
    const clearTarget = rules[`${state}|CLEAR`]?.next;
    if (clearTarget !== "q_vacant" && clearTarget !== "q_occupied") noDeadlock = false;
  }

  function reachableFrom(state, target) {
    const visited = new Set([state]);
    const pending = [state];
    while (pending.length) {
      const current = pending.shift();
      if (current === target) return true;
      for (const input of INPUTS) {
        const next = rules[`${current}|${input}`]?.next;
        if (next && !visited.has(next)) {
          visited.add(next);
          pending.push(next);
        }
      }
    }
    return false;
  }

  let cyclic = false;
  for (const input of INPUTS) {
    const next = rules[`q_vacant|${input}`]?.next;
    if (next) {
      if (next === "q_occupied" || reachableFrom(next, "q_occupied")) {
        if (reachableFrom("q_occupied", "q_vacant")) cyclic = true;
      }
    }
  }

  const unreachable = STATES.filter((state) => !reachable.has(state));
  return {
    total: pairCount === total,
    pairCount,
    expectedPairs: total,
    deterministic,
    closed,
    reachable: unreachable.length === 0,
    unreachable,
    noDeadlock,
    cyclic,
  };
}
