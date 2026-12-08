import assert from "node:assert/strict";
import test from "node:test";
import { createPlay, simulate, STEP } from "../dist/simulation.js";
import { fitLandmark, runFitPlan } from "../dist/run-fits.js";
import { applyHash } from "../dist/situation.js";

function jetRun(hash, offense = "tripsLGT", defense = "over43Spill") {
  const play = createPlay(offense, defense);
  applyHash(play, hash, "hs");
  play.motion = { player: "H", spot: hash === "left" ? "rightHash" : "rightNumbers", style: "jet", response: "adjust" };
  return play;
}

function fitPlan(play, film) {
  return runFitPlan({ ...play, offense: film.motion.offense, defense: film.motion.defense }, { prepared: true });
}

function defenderAt(play, frame, id) {
  return frame.defense[play.defense.findIndex(player => player.id === id)];
}

const frameAt = (film, time) => film.frames[Math.round(time / STEP)];

for (const hash of ["left", "right"]) {
  test(`Counter against Spill keeps the box fit and adjusts the perimeter with jet motion on the ${hash} HS hash`, () => {
    const play = jetRun(hash);
    const film = simulate(play, { seed: 33 });
    const held = simulate({ ...play, motion: { ...play.motion, response: "hold" } }, { seed: 33 });
    const plan = fitPlan(play, film);
    const expected = fitPlan(play, held);
    const atSet = film.motion.frame(-film.motion.duration);

    assert.equal(film.motion.hold, 0);
    assert.ok(film.motion.from[0] < plan.center && film.motion.to[0] > plan.center);
    assert.deepEqual(film.motion.frame(0).defense, film.frames[0].defense);
    assert.deepEqual(held.motion.frame(-held.motion.duration).defense, held.frames[0].defense);
    assert.ok(film.motion.calls.some(call => call.text.includes("held their gaps")));
    assert.ok(!held.motion.calls.some(call => call.text.includes("held their gaps")));
    assert.ok(Math.abs(defenderAt(play, atSet, "RCB")[0] - defenderAt(play, film.frames[0], "RCB")[0]) > .25);
    for (const [id, gap] of [["WILL", "bRight"], ["MIKE", "aLeft"]]) {
      assert.deepEqual(defenderAt(play, film.frames[0], id), defenderAt(play, atSet, id));
      assert.equal(plan.jobs.get(id).role, "gap");
      assert.equal(plan.jobs.get(id).gap, gap);
    }
    assert.deepEqual(plan.uncovered, expected.uncovered);
    assert.deepEqual(plan.missingForce, []);
    assert.equal(plan.jobs.get("SS").role, "force");
    assert.equal(plan.jobs.get("NCB").role, "force");
    assert.equal(plan.jobs.get("LE").role, "spill");

    const notes = film.runFit.notes;
    const pull = notes.find(note => note.text === "RG pulls left.");
    const declare = notes.find(note => note.text.startsWith("Ball declares right"));
    const bend = notes.find(note => note.text === "Ball cuts back left.");
    const cutbacks = notes.filter(note => note.text.includes("holds the backside"));
    assert.ok(pull && declare && bend);
    assert.ok(pull.time < .60 && pull.time < declare.time && declare.time < bend.time);
    assert.equal(declare.fit.id, "SS");
    assert.deepEqual(cutbacks.map(note => note.fit.id), ["WILL", "MIKE", "WILL"]);
    assert.equal(cutbacks.at(-1).time, bend.time);
    assert.ok(notes.some(note => note.fit?.id === "LE" && note.text.includes("wrong-arms the kick-out by RG")));
    const heldFit = frameAt(film, bend.time + .30);
    assert.ok(Math.abs(defenderAt(play, heldFit, "WILL")[0] - plan.gaps.bRight) < .18);
    assert.ok(heldFit.ball[0] < plan.center - 2 && heldFit.ball[1] < -1);
  });

  test(`the backside fit folds into pursuit after the Duo back clears the fit on the ${hash} HS hash`, () => {
    const play = jetRun(hash, "duo", "over43Tampa");
    const film = simulate(play, { seed: 27 });
    const plan = fitPlan(play, film);
    const before = frameAt(film, 1.40);
    const after = frameAt(film, 1.80);
    const [willBefore] = defenderAt(play, before, "WILL");
    const [willAfter, depthAfter] = defenderAt(play, after, "WILL");
    const [forceX] = fitLandmark(plan.jobs.get("RE"));
    assert.equal(film.runFit.cutback, "WILL");
    assert.ok(film.runFit.notes.some(note => note.fit?.id === "RE" && note.text === "Ball declares right · Right end has force."));
    assert.ok(before.ball[1] < 1 && after.ball[1] > 3);
    assert.ok(Math.abs(willBefore - plan.gaps.bLeft) < .15);
    assert.ok(Math.abs(defenderAt(play, before, "RE")[0] - forceX) < .12);
    assert.ok(willAfter > willBefore + 1.20 && depthAfter > 2.20);
    assert.ok(Math.abs(willAfter - after.ball[0]) < 1.2);
    assert.ok(defenderAt(play, after, "RE")[0] < forceX - 1);
  });
}

test("a coach's gap and fixed corner stay in place while explicit man travels with the jet", () => {
  const play = jetRun("right");
  const [will, corner, sam] = ["WILL", "RCB", "NCB"].map(id => play.defense.find(player => player.id === id));
  Object.assign(will, { runRole: "cutback", runGap: "aRight" });
  Object.assign(corner, { fixedAlignment: true });
  Object.assign(sam, { kind: "man", target: "H" });
  const film = simulate(play, { seed: 33 });
  const before = film.motion.frame(-film.motion.duration);
  const after = film.frames[0];
  const [samX] = defenderAt(play, before, sam.id);
  assert.deepEqual(defenderAt(play, after, will.id), defenderAt(play, before, will.id));
  assert.deepEqual(defenderAt(play, after, corner.id), defenderAt(play, before, corner.id));
  assert.ok(defenderAt(play, after, sam.id)[0] > samX + 6);
  assert.equal(fitPlan(play, film).jobs.get(will.id).gap, "aRight");
  assert.equal(fitPlan(play, film).jobs.get(will.id).role, "cutback");
});

test("set motion and a pass with a jet route retain their recorded adjustments", () => {
  const shift = jetRun("left");
  shift.motion.style = "set";
  const pass = jetRun("right", "tripsLStick", "over43Spill");
  for (const setup of [shift, pass]) {
    const previous = simulate(setup, { seed: 33, runFitVersion: 6 });
    const current = simulate(setup, { seed: 33 });
    assert.ok(current.motion?.duration > 0);
    assert.deepEqual(current.events, previous.events);
    assert.deepEqual(current.frames, previous.frames);
  }
});
