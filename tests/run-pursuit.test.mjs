import assert from "node:assert/strict";
import test from "node:test";
import { advanceRunPursuit, fitLandmark, runFitPlan } from "../dist/run-fits.js";
import { createPlay, simulate, STEP } from "../dist/simulation.js";
import { applyHash, TWO_TE_RUN_FIT_VERSION } from "../dist/situation.js";

const tick = time => Math.round(time / STEP);
const at = (film, time) => film.frames[tick(time)];
const defender = (play, id) => play.defense.findIndex(player => player.id === id);
const blocked = (frame, index) => frame.blocks.some(([, slot]) => index === slot);
const fromTo = (from, to) => to.map((coordinate, axis) => (coordinate - from[axis]) / STEP);

function velocity(film, index, time) {
  const frame = tick(time);
  return fromTo(film.frames[frame - 1].defense[index], film.frames[frame].defense[index]);
}

for (const hash of ["left", "right"]) {
  test(`Mike holds the cutback until Pin-and-Pull clears the fit (${hash} HS hash)`, () => {
    const play = createPlay("pinPull", "over43Tampa");
    applyHash(play, hash, "hs");
    const fits = runFitPlan(play);
    const film = simulate(play, { seed: 33 });
    const previous = simulate(play, { ...film.replay, runFitVersion: TWO_TE_RUN_FIT_VERSION });
    const index = defender(play, "MIKE");
    assert.equal(film.runFit.cutback, "MIKE");
    assert.ok(film.runFit.notes.some(note => note.text === "Mike holds the backside Right A cutback."));

    const holding = at(film, 1.80);
    const earlier = at(previous, 1.80);
    assert.ok(holding.ball[0] < fits.center - 8.8 && holding.ball[1] < -.25);
    assert.ok(!blocked(holding, index) && !blocked(earlier, index));
    assert.deepEqual(holding.defense[index], [fits.gaps.aRight, 1.32]);
    assert.ok(earlier.defense[index][0] < fits.center - 1);

    const starts = film.runFit.notes.filter(note => note.fit?.id === "MIKE" && note.text.includes("to pursue"));
    assert.equal(starts.length, 1);
    const [start] = starts;
    assert.equal(start.text, "Mike leaves the cutback to pursue · the runner clears the fit depth.");
    const first = at(film, start.time);
    assert.deepEqual(start.fit.point, first.ball);
    assert.ok(first.ball[1] >= 1.70 && at(film, start.time - STEP).ball[1] < 1.70);
    const step = velocity(film, index, start.time);
    const next = velocity(film, index, start.time + .16);
    assert.ok(step[0] < 0 && Math.hypot(...step) < 1);
    assert.ok(next[0] < 0 && Math.hypot(...next) > 6);
    assert.ok(at(film, start.time + .20).defense[index][0] < fits.gaps.aRight - .75);
  });

  test(`the safety turns after the Toss Crack gets outside while Will holds (${hash} HS hash)`, () => {
    const play = createPlay("bunchRToss", "over43Spill");
    applyHash(play, hash, "hs");
    const film = simulate(play, { seed: 33 });
    const fits = runFitPlan(play);
    const start = film.runFit.notes.find(note => note.text === "SS leaves force to pursue · the runner gets outside the fit.");
    assert.equal(start?.fit?.id, "SS");
    const [landmark] = fitLandmark(fits.jobs.get("SS"));
    const earlier = at(film, start.time - STEP);
    const current = at(film, start.time);
    const safety = defender(play, "SS");
    const will = defender(play, "WILL");
    assert.ok(earlier.ball[0] < landmark + .95 && current.ball[0] > landmark + .95);
    const settingEdge = at(film, start.time - .12);
    assert.ok(settingEdge.defense[safety][0] > settingEdge.ball[0]);
    assert.ok(!blocked(earlier, safety) && !blocked(current, safety));
    const before = velocity(film, safety, start.time - STEP);
    const after = velocity(film, safety, start.time);
    const ceiling = play.defense[safety].speed * 1.104 / .20 * STEP;
    assert.ok(Math.hypot(after[0] - before[0], after[1] - before[1]) <= ceiling + 1e-8);

    const holding = at(film, 2.00);
    assert.ok(holding.ball[1] < -.85 && holding.ball[0] > fits.center + 8.8);
    assert.ok(!blocked(holding, will));
    assert.deepEqual(holding.defense[will], [fits.gaps.bLeft, 1.32]);
    assert.ok(!film.runFit.notes.some(note => note.fit?.id === "WILL" && note.text.includes("to pursue")));
  });
}

test("a free defender brakes before reversing direction on a pursuit angle", () => {
  const player = { pos: [0, 0], velocity: [8, 0] };
  const track = [];
  for (let index = 0; index < 24; index++) {
    const next = advanceRunPursuit(player, [-8, 0], 8, STEP);
    const change = fromTo(player.pos, next);
    assert.ok(Math.abs(change[0] - player.velocity[0]) <= 8 / .20 * STEP + 1e-8);
    player.velocity = change;
    player.pos = next;
    track.push([next[0], change[0]]);
  }
  assert.ok(track[0][1] > 0 && track[0][1] < 8);
  assert.ok(track[9][0] > track[4][0] && track[9][1] > 0);
  assert.ok(track[18][0] < track[11][0] && track[18][1] < 0);
});
