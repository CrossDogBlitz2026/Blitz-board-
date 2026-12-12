import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { inspectFormation } from "../dist/formation-inspection.js";
import { createPlay, makeOffense, OFFENSIVE_CALLS, simulate } from "../dist/simulation.js";
import { FIELD, applyHash } from "../dist/situation.js";
import { receiverDistribution } from "../dist/motion.js";
import { importPractice, serializePractice } from "../dist/practice.js";
import { coveragePlan } from "../dist/coverage.js";
import { runFitPlan } from "../dist/run-fits.js";
import { scoutAssignments } from "../dist/scout-card.js";

const script = importPractice(JSON.parse(readFileSync(new URL("../docs/examples/formation-review.json", import.meta.url))));
const spot = (play, id) => play.offense.find(p => p.id === id);
const keys = group => group.receivers.map(p => p.id);
function example(index, overrides = {}) {
  const { play, replay } = script.reps[index];
  const film = simulate(play, { ...replay, ...overrides });
  return inspectFormation(play, { motion: film.motion, frame: film.frames[0] });
}

test("11 personnel can empty the backfield while 00 uses a WR in the same tactical slot", () => {
  const a = example(0), b = example(1), c = example(2);
  assert.deepEqual([a.personnel, a.snap.empty, a.snap.count], ["11", false, [2, 2]]);
  assert.deepEqual([b.personnel, b.snap.empty, b.snap.count], ["11", true, [3, 2]]);
  assert.deepEqual(b.motion.before.count, a.snap.count);
  assert.deepEqual(keys(b.snap.left), ["X", "RB", "H"]);
  assert.equal(b.snap.left.receivers[1].position, "RB");
  assert.deepEqual([c.personnel, c.snap.empty, c.snap.count], ["00", true, [2, 3]]);
  assert.deepEqual(keys(c.snap.right), ["Z", "RB", "Y"]);
  const fifth = c.snap.right.receivers[1];
  assert.deepEqual([fifth.label, fifth.position, fifth.number], ["W", "WR", 2]);
  assert.equal(c.snap.backs.length, 1);
});

test("10, 12 and 21 personnel keep tactical slots separate from receiver and backfield positions", () => {
  const ten = createPlay("verts", "cover1");
  ten.personnel = "10";
  ten.offense = makeOffense("verts", "10", "doubles");
  const reports = [ten, createPlay("aceWide"), createPlay("iRightInsert")].map(p => inspectFormation(p));
  assert.deepEqual(reports.map(r => r.personnel), ["10", "12", "21"]);
  assert.equal(reports[0].snap.right.receivers.find(p => p.id === "Y").position, "WR");
  assert.equal(reports[1].snap.surface, "tie");
  assert.deepEqual(reports[1].snap.attached.map(p => p.id), ["H", "Y"]);
  assert.deepEqual(reports[2].snap.backs.map(p => p.position).sort(), ["FB", "QB", "RB"]);
  assert.equal(reports[2].snap.surface, "right");
  assert.equal(reports[2].snap.protection, null);
});

test("a raw passing tie, surface, coverage tie-break, actual point and protection orientation remain distinct", () => {
  const { snap, coachStrength } = example(0);
  assert.deepEqual([snap.passing, snap.coverageSide, snap.surface, snap.frontSide], ["tie", "left", "tie", "right"]);
  assert.equal(coachStrength, null);
  assert.equal(snap.protection.direction, "right");
  assert.equal(snap.protection.declared, "WILL");
  assert.equal(snap.protection.point, "WILL");
  const play = structuredClone(script.reps[0].play);
  play.protection = "man";
  assert.equal(inspectFormation(play).snap.protection.direction, null);
  play.protection = "fullLeft";
  assert.equal(inspectFormation(play).snap.protection.direction, "left");
  const wing = example(5).snap;
  assert.deepEqual([wing.surface, wing.space.field, wing.attached], ["left", "right", [{ id: "Y", side: "left" }]]);
});

for (const hash of ["left", "middle", "right"]) {
  test(hash + " HS geometry uses the ball, preserves nominal vs engine width and shows the actual tie break", () => {
    const play = createPlay("doublesMeshRail", "quarters");
    applyHash(play, hash, "hs");
    const { space, passing, coverageSide } = inspectFormation(play).snap;
    const distances = { left: [17.78, 35.56], middle: [26.67, 26.67], right: [35.56, 17.78] };
    assert.deepEqual([space.left, space.right].map(n => +n.toFixed(2)), distances[hash]);
    assert.equal(space.engineLeft + space.engineRight, FIELD.right - FIELD.left);
    assert.equal(space.boundary, hash === "middle" ? null : hash);
    assert.equal(passing, "tie");
    assert.equal(coverageSide, hash === "right" ? "left" : "right");
    spot(play, "C").x = 1;
    assert.equal(inspectFormation(play).snap.space.field, "left");
  });
}

test("4×1, Bunch, spread and a depth-separated stack describe geometry independently of assignment", () => {
  const four = example(3).snap;
  assert.deepEqual(four.count, [1, 4]);
  assert.equal(four.right.receivers[3].number, 4);
  assert.equal(four.right.bunch, false);
  const bunch = example(4).snap;
  assert.equal(bunch.right.bunch, true);
  assert.equal(bunch.check, "Right bunch · Box check");
  assert.ok(Math.abs(bunch.right.span - 5.45) < 1e-8);
  assert.equal(example(2).snap.right.bunch, false);
  const stack = example(6).snap;
  assert.deepEqual(stack.left.stacks, [["X", "H"]]);
  assert.equal(stack.left.receivers[1].gap, 0);
  const play = structuredClone(script.reps[6].play);
  const h = spot(play, "H");
  h.y = spot(play, "X").y;
  h.path = [];
  h.kind = "block";
  const level = inspectFormation(play).snap;
  assert.deepEqual(level.left.stacks, []);
  assert.deepEqual(keys(level.left), keys(stack.left));
  assert.ok(level.issue);
});

test("motion reports recorded movement separately from the resulting check, including holds and v7 film", () => {
  const current = example(7), historical = example(7, { coverageVersion: 7 });
  assert.deepEqual([current.motion.before.check, current.snap.check], ["Right bunch · Box check", "Left bunch · Box check"]);
  assert.deepEqual(keys(current.snap.left), ["X", "H", "RB"]);
  assert.ok(current.motion.changes.some(p => p.id === "NCB" && p.dx < -8));
  assert.ok(!historical.motion.changes.some(p => p.id === "NCB"));
  const held = structuredClone(script.reps[7].play);
  held.motion.response = "hold";
  const film = simulate(held, { seed: 27 });
  const report = inspectFormation(held, { motion: film.motion, frame: film.frames[0] });
  assert.equal(report.snap.check, current.snap.check);
  assert.deepEqual(report.motion.changes, []);
});

test("all installed formations on both HS hashes use existing coverage numbers and front keys without mutation", () => {
  let inspected = 0;
  for (const [id, call] of Object.entries(OFFENSIVE_CALLS)) {
    if (!call.formation) continue;
    for (const hash of ["left", "right"]) {
      const play = createPlay(id, "box");
      applyHash(play, hash, "hs");
      const original = structuredClone(play);
      const { snap } = inspectFormation(play);
      const groups = receiverDistribution(play.offense);
      for (const side of ["left", "right"]) assert.deepEqual(keys(snap[side]), groups[side].map(p => p.id));
      assert.equal(snap.coverageSide, coveragePlan(play).read.strong);
      assert.equal(snap.frontSide, runFitPlan(play).strength < 0 ? "left" : "right");
      assert.deepEqual(play, original);
      inspected++;
    }
  }
  assert.equal(inspected, 248);
});

test("inspecting all eight pins preserves practice bytes, replay frames, events, results and scout assignments", () => {
  const original = serializePractice(script);
  assert.equal(script.reps.length, 8);
  for (const { play, replay } of script.reps) {
    const film = simulate(play, replay);
    const scout = scoutAssignments(play, replay);
    const report = inspectFormation(play, { motion: film.motion, frame: film.frames[0] });
    assert.deepEqual(report.snap, inspectFormation(scout.snap, { preparedSnap: true }).snap);
    report.snap.left.receivers[0].split = -1;
    assert.deepEqual(scoutAssignments(play, replay).snap, scout.snap);
    const again = simulate(play, replay);
    for (const field of ["frames", "events", "result", "replay"]) assert.deepEqual(film[field], again[field]);
  }
  assert.equal(serializePractice(script), original);
});
