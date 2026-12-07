// @ts-check

export function refine(state, key, buffer, memory) {
  if (/^\d$/.test(key)) return "DIGIT";
  if (key === "ENTER") {
    if (state === "q_o10" && buffer.length === 10 && buffer === memory) return "ENTER_MATCH";
    return "ENTER";
  }
  if (key === "CLEAR") return "CLEAR";
  return "OTHER";
}

