import test from "node:test";
import assert from "node:assert/strict";

const transitions = {
  WAITING: ["CALLED", "CANCELLED", "ON_HOLD", "SKIPPED"],
  CALLED: ["IN_PROGRESS", "NO_SHOW", "RECALLED", "WAITING", "SKIPPED"],
  IN_PROGRESS: ["PAUSED", "COMPLETED", "TRANSFERRED"],
  PAUSED: ["IN_PROGRESS", "CANCELLED"],
  RECALLED: ["CALLED", "NO_SHOW", "WAITING"],
  ON_HOLD: ["WAITING", "CANCELLED"],
  NO_SHOW: [], SKIPPED: [], COMPLETED: [], CANCELLED: [], TRANSFERRED: []
};

test("waiting tickets can be called", () => assert.ok(transitions.WAITING.includes("CALLED")));
test("completed tickets are terminal", () => assert.deepEqual(transitions.COMPLETED, []));
test("waiting tickets cannot complete directly", () => assert.ok(!transitions.WAITING.includes("COMPLETED")));
test("in-progress tickets can be paused or completed", () => {
  assert.ok(transitions.IN_PROGRESS.includes("PAUSED"));
  assert.ok(transitions.IN_PROGRESS.includes("COMPLETED"));
});
test("only in-progress tickets can be transferred", () => {
  assert.ok(transitions.IN_PROGRESS.includes("TRANSFERRED"));
  for (const state of Object.keys(transitions).filter(value => value !== "IN_PROGRESS")) {
    assert.ok(!transitions[state].includes("TRANSFERRED"));
  }
});
test("transferred tickets are terminal", () => assert.deepEqual(transitions.TRANSFERRED, []));
test("recalled tickets can be called again", () => assert.ok(transitions.RECALLED.includes("CALLED")));
