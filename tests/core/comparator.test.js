import { describe, expect, it } from "vitest";
import { refine } from "../../src/core/comparator.js";

describe("comparator", () => {
  it("emits ENTER_MATCH only for an exact q_o10 match", () => {
    expect(refine("q_o10", "ENTER", "1234567890", "1234567890")).toBe("ENTER_MATCH");
    expect(refine("q_o10", "ENTER", "1234567891", "1234567890")).toBe("ENTER");
    expect(refine("q_o9", "ENTER", "1234567890", "1234567890")).toBe("ENTER");
  });
});
