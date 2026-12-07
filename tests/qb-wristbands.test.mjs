import assert from "node:assert/strict";
import test from "node:test";
import { wristbandCalls } from "../dist/qb-wristbands.js";
import { createPlay } from "../dist/simulation.js";

const rep = (title, wristband, play = null, formation = "") => ({ title, play, details: { wristband, formation } });

test("wristbands preserve coach codes and script order, including printable calls", () => {
  const play = createPlay("tripsRVerts", "poach");
  const result = wristbandCalls([
    rep("Check motion", "AZ"),
    rep("Four Verticals", "07", play),
    rep("Open period", ""),
    rep("Counter", "7"),
    rep("Four Verticals", "07", createPlay("tripsRVerts", "cover3")),
    rep("Four Verticals", "07")
  ]);
  assert.deepEqual(result, {
    calls: [
      { code: "AZ", title: "Check motion", formation: "" },
      { code: "07", title: "Four Verticals", formation: "Gun Trips Right" },
      { code: "7", title: "Counter", formation: "" }
    ],
    conflicts: [], uncoded: 1
  });
});

test("code conflicts across call names, formations and linked offenses identify the source reps", () => {
  const result = wristbandCalls([
    rep("Duo", "08", null, "Ace"),
    rep("Counter", "17"),
    rep("Duo", "08", null, "Wing"),
    rep("Stretch", "17"),
    rep("Duo", "12", null, "Ace"),
    rep("Cobra", "21", createPlay("mesh", "cover3"), "Gun Doubles"),
    rep("Cobra", "21", createPlay("slants", "cover3"), "Gun Doubles")
  ]);
  assert.deepEqual(result.conflicts, [
    { code: "08", reps: [1, 3] }, { code: "17", reps: [2, 4] }, { code: "21", reps: [6, 7] }
  ]);
  assert.deepEqual(result.calls, [{ code: "12", title: "Duo", formation: "Ace" }]);
});

test("wristband conflicts within a period point to the original reps", () => {
  const result = wristbandCalls([rep("Duo", "07"), rep("Counter", "07")], [2, 5]);
  assert.deepEqual(result.conflicts, [{ code: "07", reps: [2, 5] }]);
});

test("one imported call can share a code across capitalization and spacing variants", () => {
  const result = wristbandCalls([
    rep("90 Cross", "021", createPlay("mesh", "cover3"), "Gun Doubles"),
    rep("90  cross", "021", createPlay("mesh", "cover2"), "gun doubles")
  ]);
  assert.deepEqual(result.calls, [{ code: "021", title: "90 Cross", formation: "Gun Doubles" }]);
  assert.deepEqual(result.conflicts, []);
});
