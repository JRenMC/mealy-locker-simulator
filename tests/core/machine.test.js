import { describe, expect, it } from "vitest";
import { dispatch, initialSnapshot } from "../../src/core/machine.js";
import { PREDEFINED_CASES } from "../../src/core/testcases.js";

function run(keys) {
  let snapshot = initialSnapshot();
  for (const key of keys) snapshot = dispatch(snapshot, key);
  return snapshot;
}

describe("machine dispatch", () => {
  it("stores and unlocks a credential", () => {
    const stored = run(["1","2","3","4","5","6","7","8","9","0","ENTER"]);
    expect(stored.state).toBe("q_occupied");
    expect(stored.memory).toBe("1234567890");
    expect(stored.locked).toBe(true);

    const unlocked = runFrom(stored, ["1","2","3","4","5","6","7","8","9","0","ENTER"]);
    expect(unlocked.state).toBe("q_vacant");
  });

  it("keeps memory after wrong unlock and clear", () => {
    let snapshot = run(["1","2","3","4","5","6","7","8","9","0","ENTER"]);
    snapshot = runFrom(snapshot, ["1","2","3","4","5","6","7","8","1","0","ENTER","CLEAR"]);
    expect(snapshot.state).toBe("q_occupied");
    expect(snapshot.memory).toBe("1234567890");
  });

  it("has predefined cases with expected final states", () => {
    for (const testCase of PREDEFINED_CASES) {
      let snapshot = initialSnapshot();
      if (testCase.setup) snapshot = runFrom(snapshot, testCase.setup);
      snapshot = runFrom(snapshot, testCase.keys);
      expect(snapshot.state, testCase.name).toBe(testCase.finalState);
      expect(snapshot.lastOutput, testCase.name).toEqual(testCase.lastOutputs);
    }
  });
});

function runFrom(snapshot, keys) {
  for (const key of keys) snapshot = dispatch(snapshot, key);
  return snapshot;
}
