// @ts-check

export function applyEffects(registers, outputs, digit = null) {
  const next = { ...registers, buffer: registers.buffer, memory: registers.memory };

  for (const output of outputs) {
    if (output === "UPDATE_UI" && digit !== null) {
      if (registers.state === "q_vacant" || registers.state === "q_occupied") {
        next.buffer = digit;
      } else {
        next.buffer += digit;
      }
    }
    if (output === "WRITE_MEM") next.memory = next.buffer;
    if (output === "CLEAR_MEM") next.memory = "";
    if (output === "CLEAR") next.buffer = "";
    if (output === "LOCK") next.locked = true;
    if (output === "UNLOCK") next.locked = false;
  }

  if (outputs.includes("CLEAR_MEM")) next.buffer = "";
  if (outputs.includes("NONE") && registers.state && String(registers.state).startsWith("q_")) {
    // CLEAR is the state-transition-driven reset; handled by machine.
  }
  return next;
}

