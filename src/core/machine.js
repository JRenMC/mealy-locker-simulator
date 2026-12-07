// @ts-check
import { refine } from "./comparator.js";
import { step } from "./engine.js";
import { applyEffects } from "./effects.js";

export function initialSnapshot() {
  return {
    state: "q_vacant",
    buffer: "",
    memory: "",
    locked: false,
    trace: [],
    lastInput: null,
    lastBefore: null,
    lastNext: null,
    lastOutput: [],
  };
}

export function dispatch(snapshot, key) {
  const before = snapshot.state;
  const input = refine(before, key, snapshot.buffer, snapshot.memory);
  const result = step(before, input);
  let registers = applyEffects(
    { ...snapshot, state: before },
    result.outputs,
    /^\d$/.test(key) ? key : null,
  );

  if (input === "CLEAR") {
    registers.buffer = "";
  }

  registers.state = result.next;
  registers.lastInput = input;
  registers.lastBefore = before;
  registers.lastNext = result.next;
  registers.lastOutput = [...result.outputs];
  registers.trace = [
    ...snapshot.trace,
    {
      step: snapshot.trace.length + 1,
      before,
      input,
      after: result.next,
      outputs: [...result.outputs],
      key,
    },
  ];
  return registers;
}

