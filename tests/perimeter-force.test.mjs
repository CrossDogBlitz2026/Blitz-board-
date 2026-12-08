import assert from "node:assert/strict";
import test from "node:test";
import { runFitPlan } from "../dist/run-fits.js";
import { createPlay, simulate, STEP } from "../dist/simulation.js";
import { applyHash, FORCE_RECOVERY_RUN_FIT_VERSION } from "../dist/situation.js";

function sweep(hash, look) {
  const play = createPlay("toss", "over425Tampa");
  if (look === "deep") {
    for (const [id, x] of [["NCB", .8], ["SS", 1.5]]) {
      Object.assign(play.defense.find(player => player.id === id), { x, y: 13.45, fixedAlignment: true });
    }
  }
  if (look === "inside") {
    play.customOffense = true;
    play.runTempo = "direct";
    play.offense.find(player => player.id === "RB").path = [[2.5, -4.8], [7, -2.3], [4.4, .25], [4.6, 16], [4.6, 28]];
  }
  applyHash(play, hash, "hs");
  return play;
}

const tick = time => Math.round(time / STEP);
const at = (film, time) => film.frames[tick(time)];
const index = (play, id) => play.defense.findIndex(player => player.id === id);
const block = (play, frame, id) => play.offense[frame.blocks.find(([, d]) => d === index(play, id))?.[0]]?.id;
const note = (film, phrase) => film.runFit.notes.find(event => event.text.includes(phrase));
const prior = (play, film) => simulate(play, { ...film.replay, runFitVersion: FORCE_RECOVERY_RUN_FIT_VERSION });

for (const hash of ["left", "right"]) {
  test(`the nickel gets outside a blocked end without pulling the cutback (${hash} HS hash)`, () => {
    const play = sweep(hash);
    const film = simulate(play, { seed: 33 });
    const old = prior(play, film);
    const plan = runFitPlan(play);
    assert.equal(plan.jobs.get("RE").role, "force");
    assert.equal(plan.jobs.get("NCB").role, "alley");
    const widens = note(film, "widens to replace force");
    const ready = note(film, "sets replacement force");
    assert.equal(widens?.text, "Nickel widens to replace force · RT has Right end blocked.");
    assert.equal(widens.fit.id, "NCB");
    assert.equal(ready?.fit?.id, "NCB");
    assert.ok(ready.time > widens.time);
    assert.equal(note(old, "widens to replace force"), undefined);
    assert.deepEqual(film.frames.slice(0, tick(widens.time)), old.frames.slice(0, tick(widens.time)));

    const landed = at(film, ready.time);
    for (const frame of [at(film, widens.time), landed]) {
      assert.equal(block(play, frame, "RE"), "RT");
      assert.equal(block(play, frame, "NCB"), undefined);
    }
    const nickel = index(play, "NCB");
    const [x, y] = landed.defense[nickel];
    const [oldX, oldY] = at(old, ready.time).defense[nickel];
    assert.ok(landed.ball[1] < -.5 && x > landed.ball[0] + 1.5);
    assert.ok(x > oldX + 1 && y < oldY - 1);
    assert.equal(film.runFit.cutback, "WILL");
    assert.deepEqual(landed.defense[index(play, "WILL")], [plan.gaps.bLeft, 1.32]);
  });

  test(`deep alley players stay home when they cannot reach the force point (${hash} HS hash)`, () => {
    const play = sweep(hash, "deep");
    const film = simulate(play, { seed: 33 });
    const previous = prior(play, film);
    const plan = runFitPlan(play);
    const frame = at(film, 1.32);
    const [rx, ry] = frame.ball;
    const [px, py] = at(film, 1.32 - STEP).ball;
    const framesLeft = (.66 - ry) / (ry - py);
    const target = rx + (rx - px) * framesLeft + .82;
    assert.equal(block(play, frame, "RE"), "RT");
    for (const id of ["NCB", "SS"]) {
      assert.equal(plan.jobs.get(id).role, "alley");
      assert.equal(block(play, frame, id), undefined);
      const i = index(play, id);
      const [x, y] = frame.defense[i];
      assert.ok(Math.hypot(x - target, y - .66) > play.defense[i].speed * 1.104 * framesLeft * STEP);
    }
    assert.equal(note(film, "widens to replace force"), undefined);
    assert.deepEqual(film.frames, previous.frames);
    assert.deepEqual(film.events, previous.events);
  });

  test(`help returns to the alley when the runner plants and cuts inside (${hash} HS hash)`, () => {
    const play = sweep(hash, "inside");
    const film = simulate(play, { seed: 33 });
    const widens = note(film, "widens to replace force");
    const returns = note(film, "returns to the alley as the runner cuts inside");
    assert.equal(widens?.fit?.id, "NCB");
    assert.equal(returns?.fit?.id, "NCB");
    assert.ok(returns.time > widens.time && returns.time - widens.time < .40);
    const plants = at(film, returns.time);
    assert.ok(plants.ball[0] < at(film, returns.time - STEP).ball[0] - .05);
    assert.ok(plants.ball[1] < -1);
    assert.equal(note(film, "sets replacement force"), undefined);
  });
}

test("a new block takes the replacement out of the fit on the short side", () => {
  const play = sweep("right");
  const film = simulate(play, { seed: 33 });
  const ready = note(film, "sets replacement force");
  const lost = note(film, "is blocked out of the force fit");
  assert.equal(lost?.fit?.id, "NCB");
  assert.ok(ready && ready.time < lost.time);
  assert.equal(block(play, at(film, lost.time), "NCB"), "Y");
  assert.equal(film.runFit.notes.filter(event => event.text.includes("sets replacement force")).length, 1);
});

test("an end who gets free folds inside the replacement once help has outside leverage", () => {
  const play = createPlay("tightToss", "over43Sky");
  applyHash(play, "left", "hs");
  const film = simulate(play, { seed: 33 });
  const ready = note(film, "sets replacement force");
  const fold = note(film, "folds inside the replacement force");
  assert.equal(ready?.fit?.id, "SS");
  assert.equal(fold?.fit?.id, "RE");
  assert.ok(fold.time >= ready.time);
  const frame = at(film, fold.time);
  assert.equal(block(play, frame, "RE"), undefined);
  assert.ok(fold.fit.point[0] < frame.ball[0] && frame.defense[index(play, "SS")][0] > frame.ball[0]);
});

test("a coach can hold the alley players in their called jobs", () => {
  const play = sweep("left");
  for (const id of ["NCB", "SS"]) play.defense[index(play, id)].runRole = "alley";
  const film = simulate(play, { seed: 33 });
  assert.equal(block(play, at(film, 1.32), "RE"), "RT");
  assert.equal(note(film, "widens to replace force"), undefined);
});

test("a free force defender keeps the edge on Toss Crack", () => {
  const play = createPlay("bunchRToss", "over43Spill");
  applyHash(play, "right", "hs");
  const film = simulate(play, { seed: 33 });
  assert.ok(note(film, "SS has force"));
  assert.ok(film.frames.every(frame => block(play, frame, "SS") === undefined));
  assert.equal(note(film, "widens to replace force"), undefined);
  assert.deepEqual(film.frames, prior(play, film).frames);
});
