// @ts-check

export const PREDEFINED_CASES = [
  { name: "Store full credential", keys: ["1","2","3","4","5","6","7","8","9","0","ENTER"], finalState: "q_occupied", lastOutputs: ["WRITE_MEM","LOCK"] },
  { name: "Unlock with matching credential", setup: ["1","2","3","4","5","6","7","8","9","0","ENTER"], keys: ["1","2","3","4","5","6","7","8","9","0","ENTER"], finalState: "q_vacant", lastOutputs: ["CLEAR_MEM","UNLOCK"] },
  { name: "Wrong unlock then clear", setup: ["1","2","3","4","5","6","7","8","9","0","ENTER"], keys: ["1","2","3","4","5","6","7","8","1","0","ENTER","CLEAR"], finalState: "q_occupied", lastOutputs: ["NONE"] },
  { name: "ENTER on empty vacant", keys: ["ENTER"], finalState: "q_err_v", lastOutputs: ["BEEP_ERROR"] },
  { name: "ENTER after four digits", keys: ["1","2","3","4","ENTER"], finalState: "q_err_v", lastOutputs: ["BEEP_ERROR"] },
  { name: "11th digit on vacant", keys: ["1","2","3","4","5","6","7","8","9","0","1"], finalState: "q_err_v", lastOutputs: ["BEEP_ERROR"] },
  { name: "OTHER mid-entry", keys: ["1","2","OTHER","CLEAR"], finalState: "q_vacant", lastOutputs: ["NONE"] },
  { name: "CLEAR mid-entry vacant", keys: ["1","2","CLEAR"], finalState: "q_vacant", lastOutputs: ["NONE"] },
  { name: "CLEAR in occupied entry", setup: ["1","2","3","4","5","6","7","8","9","0","ENTER"], keys: ["1","2","CLEAR"], finalState: "q_occupied", lastOutputs: ["NONE"] },
  { name: "Full cycle store, wrong, clear, correct", setup: ["1","2","3","4","5","6","7","8","9","0","ENTER"], keys: ["1","2","3","4","5","6","7","8","1","0","ENTER","CLEAR","1","2","3","4","5","6","7","8","9","0","ENTER"], finalState: "q_vacant", lastOutputs: ["CLEAR_MEM","UNLOCK"] },
];
