// @ts-check
import { rules } from "./definition.js";

export function step(state, input) {
  const rule = rules[`${state}|${input}`];
  if (!rule) throw new Error(`Missing transition: ${state}|${input}`);
  return { next: rule.next, outputs: [...rule.outputs] };
}

