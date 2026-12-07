import { describe, expect, it } from "vitest";
import { validate } from "../../src/core/validate.js";

describe("formal validation", () => {
  it("passes every structural check", () => {
    const result = validate();
    expect(result.total).toBe(true);
    expect(result.deterministic).toBe(true);
    expect(result.closed).toBe(true);
    expect(result.reachable).toBe(true);
    expect(result.noDeadlock).toBe(true);
    expect(result.cyclic).toBe(true);
  });
});
