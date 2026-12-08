import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { importPractice, setupPracticeRep } from "../dist/practice.js";
import { runFitPlan } from "../dist/run-fits.js";
import { createPlay, simulate, STEP } from "../dist/simulation.js";
import { applyHash, OPTION_EXCHANGE_RUN_FIT_VERSION } from "../dist/situation.js";

const file = new URL("../docs/examples/read-option-scrape-coach-review.json", import.meta.url);
const script = importPractice(JSON.parse(readFileSync(file, "utf8")));
const frameAt = (film, time) => film.frames[Math.round(time / STEP)];
const note = (film, cue) => film.runFit.notes.find(event => event.text.includes(cue));

function review(index, hash) {
  const rep = script.reps[index];
  const play = setupPracticeRep(script, rep);
  assert.equal(play.hash, hash);
  assert.equal(play.hashProfile, "hs");
  assert.equal(rep.replay.runFitVersion, OPTION_EXCHANGE_RUN_FIT_VERSION);
  return { play, replay: rep.replay };
}

function position(play, frame, side, id) {
  return frame[side][play[side].findIndex(player => player.id === id)];
}

function blockerOf(play, frame, id) {
  const link = frame.blocks.find(([, index]) => play.defense[index].id === id);
  return link && play.offense[link[0]].id;
}

for (const [index, hash] of [[0, "left"], [3, "right"]]) {
  test(`the Even Over scraper clears the guard and meets the keeper on the ${hash} high school hash`, () => {
    const { play, replay } = review(index, hash);
    const plan = runFitPlan(play, { readID: "RE" });
    assert.equal(plan.jobs.get("RE").role, "dive");
    assert.equal(plan.jobs.get("MIKE").exchange, "RE");
    const film = simulate(play, replay);
    const old = simulate(play, { ...replay, runFitVersion: 5 });

    const read = note(film, "QB kept it");
    const turn = note(film, "Mike clears the dive fit and turns downhill for the QB");
    assert.equal(read.fit.id, "MIKE");
    assert.equal(turn.fit.id, "MIKE");
    assert.ok(turn.time > read.time);
    assert.equal(blockerOf(play, frameAt(old, .90), "MIKE"), "RG");
    const clear = frameAt(film, .90);
    assert.equal(blockerOf(play, clear, "MIKE"), undefined);
    assert.ok(position(play, clear, "defense", "MIKE")[1] > 4);
    const downhill = frameAt(film, turn.time + .17);
    const [endX, endY] = position(play, downhill, "defense", "RE");
    const [mikeX, mikeY] = position(play, downhill, "defense", "MIKE");
    assert.ok(mikeX > endX + 1.5 && mikeY < 4);
    assert.ok(Math.abs(endX - plan.gaps.bRight) < .25 && endY < .40);
    assert.deepEqual(downhill.ball, position(play, downhill, "offense", "QB"));
    assert.equal(film.runFit.contact.id, "MIKE");
    assert.ok(film.runFit.contact.time > turn.time);
    assert.equal(note(film, "after the give"), undefined);
  });

  test(`the scraper folds only after the back separates on a give on the ${hash} high school hash`, () => {
    const { play: keep } = review(index, hash);
    const { play, replay } = review(index + 1, hash);
    assert.deepEqual(play.offense, keep.offense);
    assert.deepEqual(play.defense.filter(player => player.id !== "RE"), keep.defense.filter(player => player.id !== "RE"));
    const film = simulate(play, replay);
    const old = simulate(play, { ...replay, runFitVersion: 5 });
    const read = note(film, "Handoff to RB");
    assert.match(read.text, /Right end held width/);
    assert.match(read.text, /Mike holds the QB edge through the mesh/);
    const fold = note(film, "folds back in pursuit after the give");
    assert.equal(fold.fit.id, "MIKE");
    assert.ok(fold.time > .60 && fold.time < film.duration);
    const mesh = frameAt(film, read.time);
    const confirm = frameAt(film, fold.time);
    const chase = frameAt(film, fold.time + .19);
    assert.ok(position(play, confirm, "defense", "MIKE")[0] > position(play, mesh, "defense", "MIKE")[0] + .6);
    assert.ok(position(play, chase, "defense", "MIKE")[0] < position(play, confirm, "defense", "MIKE")[0] - .9);
    assert.ok(position(play, chase, "defense", "RE")[0] < position(play, mesh, "defense", "RE")[0] - 1.5);
    assert.deepEqual(chase.ball, position(play, chase, "offense", "RB"));
    assert.equal(blockerOf(play, chase, "MIKE"), undefined);
    assert.equal(blockerOf(play, frameAt(old, fold.time + .19), "MIKE"), "RG");
  });

  test(`the Pistol keeper follows the QB route past the mesh on the ${hash} high school hash`, () => {
    const { play, replay } = review(index + 2, hash);
    const film = simulate(play, replay);
    const old = simulate(play, { ...replay, runFitVersion: 5 });
    assert.ok(note(film, "QB kept it"));
    assert.ok(note(old, "QB read the blocks"));
    assert.equal(note(film, "QB read the blocks"), undefined);
    const center = play.offense.find(player => player.id === "C").x;
    const sample = frameAt(film, 1.55);
    assert.ok(position(play, sample, "offense", "QB")[0] > center + 6);
    assert.ok(position(play, frameAt(old, 1.55), "offense", "QB")[0] < center);
    assert.deepEqual(sample.ball, position(play, sample, "offense", "QB"));
  });
}

test("a left-side Pistol keeper follows his drawn route in the Odd scrape exchange", () => {
  const play = createPlay("pistolTripsRRead", "odd34Scrape");
  applyHash(play, "right", "hs");
  const center = play.offense.find(player => player.id === "C").x;
  const film = simulate(play, { seed: 27 });
  assert.match(note(film, "QB kept it").text, /Field OLB closed inside/);
  assert.equal(note(film, "turns downhill for the QB").fit.id, "WILL");
  assert.ok(position(play, frameAt(film, 1.55), "offense", "QB")[0] < center - 5);
});

test("a scrape linebacker tied up at the edge keeps the block in Film", () => {
  const { play, replay } = review(2, "left");
  const center = play.offense.find(player => player.id === "C").x;
  Object.assign(play.defense.find(player => player.id === "RE"), { x: center + 9.8, fixedAlignment: true, delay: .55 });
  const film = simulate(play, replay);
  assert.ok(note(film, "Handoff to RB"));
  assert.ok(note(film, "RB read the blocks"));
  assert.equal(blockerOf(play, frameAt(film, 1.32), "WILL"), "RT");
  assert.equal(note(film, "Will folds back in pursuit"), undefined);
});

test("an explicit force assignment on the read end takes precedence over the scrape", () => {
  const { play, replay } = review(0, "left");
  Object.assign(play.defense.find(player => player.id === "RE"), { runRole: "force", runGap: "cRight" });
  const plan = runFitPlan(play, { readID: "RE" });
  assert.equal(plan.jobs.get("RE").role, "force");
  assert.ok([...plan.jobs.values()].every(job => !job.exchange));
  const film = simulate(play, replay);
  assert.match(note(film, "RB has the ball").text, /Right end held width/);
  assert.deepEqual(film.frames, simulate(play, { ...replay, runFitVersion: 5 }).frames);
});
