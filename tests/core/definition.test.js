import { describe, expect, it } from "vitest";
import { STATES, INPUTS, DEFINITION, rules } from "../../src/core/definition.js";
import { step } from "../../src/core/engine.js";

describe("formal definition", () => {
  it("contains exactly 24 states and 120 transitions", () => {
    expect(STATES).toHaveLength(24);
    expect(Object.keys(rules)).toHaveLength(120);
  });

  it("has the specified initial state", () => {
    expect(DEFINITION.q0).toBe("q_vacant");
  });

  it("is total and deterministic", () => {
    for (const state of STATES) {
      for (const input of INPUTS) {
        expect(step(state, input).next).toBe(rules[`${state}|${input}`].next);
      }
    }
  });
});
