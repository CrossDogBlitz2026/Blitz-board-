import assert from "node:assert/strict";
import test from "node:test";
import { fitLandmark, runFitPlan } from "../dist/run-fits.js";
import { createPlay, simulate, STEP } from "../dist/simulation.js";
import { applyHash, RUN_PURSUIT_VERSION } from "../dist/situation.js";

function tossCrack(hash, look = "turn-up") {
  const play = createPlay("tightToss", "over43Tampa");
  if (look !== "sweep") {
    play.customOffense = true;
    play.runTempo = "direct";
    play.offense.find(player => player.id === "RB").path = [[8.2, -6], [8.2, 16], [8.2, 28]];
  }
  if (look === "free-edge") Object.assign(play.offense.find(player => player.id === "H"), { kind: "route", path: [] });
  applyHash(play, hash, "hs");
  return play;
}

const frameAt = (film, time) => film.frames[Math.round(time / STEP)];
const rightEnd = play => play.defense.findIndex(player => player.id === "RE");
const engagedBy = (play, frame, index) => play.offense[frame.blocks.find(([, defender]) => defender === index)?.[0]]?.id;
const cue = (film, words) => film.runFit.notes.find(note => note.fit?.id === "RE" && note.text.includes(words));
const velocity = (from, to) => to.map((value, axis) => (value - from[axis]) / STEP);

for (const hash of ["left", "right"]) {
  test(`the right end recovers outside leverage after shedding the crack block (${hash} HS hash)`, () => {
    const play = tossCrack(hash);
    const film = simulate(play, { seed: 33 });
    const previous = simulate(play, { ...film.replay, runFitVersion: RUN_PURSUIT_VERSION });
    const index = rightEnd(play);
    const [calledEdge] = fitLandmark(runFitPlan(play).jobs.get("RE"));
    const reset = cue(film, "works back outside after shedding H");
    const recovered = cue(film, "regains outside leverage");
    const pursuit = cue(film, "leaves force to pursue");
    assert.ok(reset && recovered && pursuit && reset.time < recovered.time && recovered.time < pursuit.time);
    assert.equal(pursuit.text, "Right end leaves force to pursue · the runner is within reach.");

    const before = frameAt(film, reset.time - STEP);
    const shed = frameAt(film, reset.time);
    assert.equal(engagedBy(play, before, index), "H");
    assert.equal(engagedBy(play, shed, index), undefined);
    assert.ok(before.defense[index][0] < shed.ball[0] && shed.ball[0] > calledEdge + .95 && shed.ball[1] < -3);
    assert.ok(reset.fit.point[0] > shed.ball[0] + .8);
    const priorShed = frameAt(previous, reset.time - STEP);
    assert.deepEqual(before.ball, priorShed.ball);
    assert.deepEqual(before.defense[index], priorShed.defense[index]);
    assert.equal(cue(previous, "the runner gets outside the fit")?.time, reset.time);

    const braking = velocity(frameAt(film, reset.time - 2 * STEP).defense[index], before.defense[index]);
    const first = velocity(before.defense[index], shed.defense[index]);
    const accelerationLimit = play.defense[index].speed * 1.104 / .20 * STEP;
    assert.ok(first[0] > braking[0]);
    assert.ok(Math.hypot(first[0] - braking[0], first[1] - braking[1]) <= accelerationLimit + 1e-8);
    const square = frameAt(film, recovered.time);
    assert.equal(engagedBy(play, square, index), undefined);
    assert.ok(square.defense[index][0] >= square.ball[0] + .65 && square.ball[1] < -.85);
    assert.ok(square.defense[index][1] > square.ball[1]);
    assert.ok(frameAt(film, reset.time + .25).defense[index][0] > frameAt(previous, reset.time + .25).defense[index][0] + .3);
  });

  test(`the right end pursues when the same runner keeps stretching outside (${hash} HS hash)`, () => {
    const play = tossCrack(hash, "sweep");
    const film = simulate(play, { seed: 33 });
    const index = rightEnd(play);
    const turn = cue(film, "leaves force to pursue");
    assert.equal(turn?.text, "Right end leaves force to pursue · the runner gets outside the fit.");
    const before = frameAt(film, turn.time - STEP);
    const after = frameAt(film, turn.time);
    assert.equal(engagedBy(play, before, index), "H");
    assert.equal(engagedBy(play, after, index), undefined);
    assert.ok(after.ball[0] > before.ball[0] + .09 && after.ball[0] > after.defense[index][0] + .65);
    assert.equal(cue(film, "works back outside"), undefined);
    assert.equal(cue(film, "regains outside leverage"), undefined);
  });

  test(`a free edge keeps its original pursuit timing (${hash} HS hash)`, () => {
    const play = tossCrack(hash, "free-edge");
    const film = simulate(play, { seed: 33 });
    const previous = simulate(play, { ...film.replay, runFitVersion: RUN_PURSUIT_VERSION });
    assert.ok(film.frames.every(frame => !engagedBy(play, frame, rightEnd(play))));
    assert.ok(cue(film, "leaves force to pursue"));
    assert.deepEqual(film.frames, previous.frames);
    assert.deepEqual(film.events, previous.events);
  });
}

test("an explicit spill job does not turn into post-block force recovery", () => {
  const play = tossCrack("left");
  Object.assign(play.defense[rightEnd(play)], { runRole: "spill", runGap: "cRight" });
  assert.equal(runFitPlan(play).jobs.get("RE").role, "spill");
  const film = simulate(play, { seed: 33 });
  assert.equal(cue(film, "works back outside"), undefined);
  assert.equal(cue(film, "regains outside leverage"), undefined);
});
