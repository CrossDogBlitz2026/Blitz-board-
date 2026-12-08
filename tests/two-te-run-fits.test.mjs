import assert from "node:assert/strict";
import test from "node:test";
import { fitLandmark, runFitPlan } from "../dist/run-fits.js";
import { scoutAssignments } from "../dist/scout-card.js";
import { STEP, changePersonnel, createPlay, simulate } from "../dist/simulation.js";
import { JET_MOTION_RUN_FIT_VERSION, applyHash } from "../dist/situation.js";

const defenderIndex = (play, id) => play.defense.findIndex(player => player.id === id);
const frameAt = (film, time) => film.frames[Math.round(time / STEP)];
const simulateRep = play => simulate(play, { seed: 33 });

function assertJob(plan, id, role, gap) {
  const job = plan.jobs.get(id);
  assert.equal(job.role, role, id);
  assert.equal(job.gap, gap, id);
  return job;
}

for (const hash of ["left", "right"]) {
  test(`4–3 Under Box places the safety in the weak C alley with both D edges covered (${hash} HS hash)`, () => {
    const play = createPlay("aceWide", "under43Sky");
    applyHash(play, hash, "hs");
    const plan = runFitPlan(play);
    assert.deepEqual(plan.edgeGaps, { [-1]: "dLeft", 1: "dRight" });
    assert.deepEqual(plan.missingForce, []);
    assert.deepEqual(plan.uncovered, []);
    assertJob(plan, "LE", "force", "dLeft");
    assertJob(plan, "NCB", "force", "dRight");
    assertJob(plan, "RE", "gap", "cRight");
    const safety = assertJob(plan, "SS", "alley", "cLeft");

    const film = simulateRep(play);
    const index = defenderIndex(play, "SS");
    const [start] = film.frames[0].defense[index];
    assert.ok(start < plan.center);
    const fit = film.runFit.notes.find(note => note.text === "SS has the Left C alley.");
    assert.equal(fit?.time, 0);
    assert.deepEqual(fit.fit, { id: "SS", point: fitLandmark(safety) });
    const cutback = film.runFit.notes.find(note => note.text === "Will holds the backside Left A cutback.");
    const declare = film.runFit.notes.find(note => note.text === "Ball declares right · Sam has force.");
    assert.equal(cutback?.fit?.id, "WILL");
    assert.equal(declare?.fit?.id, "NCB");
    assert.ok(cutback.time < declare.time);
    const approach = frameAt(film, 1.75);
    assert.ok(approach.ball[0] > plan.center);
    assert.ok(Math.abs(approach.defense[index][0] - plan.gaps.cLeft) < .55);
    assert.ok(approach.defense[defenderIndex(play, "WILL")][0] < plan.center);

    const oldCard = scoutAssignments(play, { ...film.replay, runFitVersion: JET_MOTION_RUN_FIT_VERSION });
    assert.ok(oldCard.snap.defense[index].x > plan.center);
    assert.ok(oldCard.fits.uncovered.includes("cLeft"));
    assertJob(scoutAssignments(play, film.replay).fits, "SS", "alley", "cLeft");
  });

  test(`3–4 Under Spill keeps safety force outside Jack and Mike in the cutback (${hash} HS hash)`, () => {
    const play = createPlay("counter", "under34Spill");
    changePersonnel(play, "12", "singlebackAce");
    applyHash(play, hash, "hs");
    const plan = runFitPlan(play);
    assert.deepEqual(plan.edgeGaps, { [-1]: "dLeft", 1: "dRight" });
    assert.deepEqual(plan.missingForce, []);
    assert.deepEqual(plan.uncovered, ["cLeft"]);
    assertJob(plan, "DT", "spill", "dLeft");
    assertJob(plan, "NCB", "force", "dRight");
    const safety = assertJob(plan, "SS", "force", "dLeft");

    const film = simulateRep(play);
    const notes = film.runFit.notes;
    assert.deepEqual(notes.find(note => note.text === "SS has Left D force.")?.fit, { id: "SS", point: fitLandmark(safety) });
    const cutback = notes.find(note => note.text === "Mike holds the backside Right B cutback.");
    const declare = notes.find(note => note.text === "Ball declares left · SS has force.");
    const spill = notes.find(note => note.text === "J wrong-arms the kick-out by RG.");
    assert.equal(cutback?.fit?.id, "MIKE");
    assert.equal(declare?.fit?.id, "SS");
    assert.equal(spill?.fit?.id, "DT");
    assert.ok(cutback.time < declare.time && declare.time < spill.time);

    const safetyIndex = defenderIndex(play, "SS");
    const samIndex = defenderIndex(play, "NCB");
    const jackIndex = defenderIndex(play, "DT");
    const mikeIndex = defenderIndex(play, "MIKE");
    const kickout = frameAt(film, spill.time);
    assert.ok(kickout.defense[safetyIndex][0] < Math.min(plan.gaps.dLeft, kickout.defense[jackIndex][0]));
    assert.ok(kickout.defense[samIndex][0] >= plan.gaps.dRight);
    for (const time of [spill.time, 1.75]) {
      const frame = frameAt(film, time);
      const [x, y] = frame.defense[mikeIndex];
      assert.ok(frame.ball[0] < plan.center && frame.ball[1] < 0);
      assert.ok(Math.abs(x - plan.gaps.bRight) < .3 && y > .5 && y < 1.85);
      assert.ok(!frame.blocks.some(([, defender]) => defender === mikeIndex));
    }
  });
}

test("the Under safety keeps a fixed or drawn starting position and an explicit run job", () => {
  for (const [edit, role] of [[{ fixedAlignment: true }, "alley"], [{ path: [[12, 5.5], [11, 6.5]] }, "alley"],
    [{ runRole: "deep" }, "deep"]]) {
    const play = createPlay("aceWide", "under43Sky");
    const index = defenderIndex(play, "SS");
    Object.assign(play.defense[index], edit);
    applyHash(play, "left", "hs");
    const plan = runFitPlan(play);
    assertJob(plan, "SS", role, undefined);
    assert.deepEqual(plan.uncovered, ["cLeft"]);
    const film = simulateRep(play);
    assert.deepEqual(film.frames[0].defense[index], [play.defense[index].x, play.defense[index].y]);
    assert.ok(!film.runFit.notes.some(note => note.text === "SS has the Left C alley."));
  }
});

test("a detached weak tight end leaves a C edge and keeps the previous film behavior", () => {
  const play = createPlay("aceWide", "under43Sky");
  Object.assign(play.offense.find(player => player.id === "H"), { x: -11, y: -1.7 });
  applyHash(play, "left", "hs");
  const plan = runFitPlan(play);
  assert.equal(plan.edgeGaps[-1], "cLeft");
  assert.ok(!Object.hasOwn(plan.gaps, "dLeft"));
  assertJob(plan, "LE", "force", "cLeft");
  const current = simulateRep(play);
  const prior = simulate(play, { ...current.replay, runFitVersion: JET_MOTION_RUN_FIT_VERSION });
  assert.deepEqual(current.frames, prior.frames);
  assert.deepEqual(current.events, prior.events);
});

test("a set shift adds the second D gap and limits the safety's reset to his one-second reach", () => {
  const play = createPlay("aceWide", "under43Sky");
  play.offense.find(player => player.id === "RT").x = 6.1;
  Object.assign(play.offense.find(player => player.id === "Y"), { x: 10.7, y: -1.4, kind: "route" });
  applyHash(play, "middle", "hs");
  play.motion = { player: "Y", spot: "rightHash", style: "set", response: "adjust" };
  const before = runFitPlan(play);
  assert.equal(before.edgeGaps[1], "cRight");
  assert.equal(before.strength, -1);
  const film = simulateRep(play);
  const { motion } = film;
  const atSnap = runFitPlan({ ...play, offense: motion.offense, defense: motion.defense }, { prepared: true });
  assert.equal(atSnap.edgeGaps[1], "dRight");
  assert.equal(atSnap.strength, 1);

  const index = defenderIndex(play, "SS");
  const [setX] = motion.frame(-motion.hold).defense[index];
  const [halfX] = motion.frame(-motion.hold / 2).defense[index];
  const [snapX] = film.frames[0].defense[index];
  assert.ok(snapX > atSnap.center && snapX < halfX && halfX < setX);
  assert.ok(setX - snapX <= play.defense[index].speed * motion.hold + 1e-8);
  assert.deepEqual(motion.frame(0).defense[index], film.frames[0].defense[index]);
  assert.notEqual(atSnap.jobs.get("SS").gap, "cLeft");
});
