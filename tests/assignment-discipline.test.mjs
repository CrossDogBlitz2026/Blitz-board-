import assert from "node:assert/strict";
import test from "node:test";
import { stepFilmTime } from "../dist/film-step.js";
import { manLeverage, observeManReleases, startManReads } from "../dist/man-coverage.js";
import { createPlay, simulate, STEP } from "../dist/simulation.js";
import { applyDriveSnap, applyHash, driveReplayOptions, newDrive } from "../dist/situation.js";

const frameAt = (rep, time) => rep.frames[Math.round(time / STEP)];
const origin = player => [player.x, player.y];

test("man coverage observes the delayed release, including a receiver held and displaced at the line", () => {
  const athlete = { player: { id: "Y" }, pos: [7, -.5] };
  const corner = { player: { id: "LCB", kind: "man", target: "Y", role: "corner" } };
  const mike = { player: { id: "MIKE", kind: "man", target: "Y", role: "linebacker" } };
  const routes = startManReads([corner, mike], new Map([["Y", athlete]]), STEP);
  assert.equal(routes.tracks.size, 1);
  for (let tick = 1; tick <= 18; tick++) {
    athlete.pos = tick <= 6 ? [7.6, -.5] : [7.6 + (tick - 6) / 10, (tick - 6) / 5];
    observeManReleases(routes);
  }
  assert.deepEqual(manLeverage(routes, corner, 0), [7.75, 1.65]);
  assert.deepEqual(manLeverage(routes, mike, 0).map(value => Number(value.toFixed(3))), [7.35, .85]);
  assert.deepEqual(routes.links, [["LCB", "Y"], ["MIKE", "Y"]]);
});

test("man defenders shade inside relative to the formation on both high school hashes", () => {
  for (const hash of ["left", "right"]) {
    const setup = createPlay("verts", "cover1");
    applyHash(setup, hash, "hs");
    const center = setup.offense.find(player => player.id === "C").x;
    const inside = Math.sign(center);
    const slot = setup.offense.find(player => player.id === "H");
    slot.x = center - inside * 3;
    slot.path = [[slot.x, 9], [slot.x, 27]];
    const mike = setup.defense.find(player => player.id === "MIKE");
    Object.assign(mike, { x: slot.x, y: .8, kind: "man", target: "H" });
    const index = setup.defense.indexOf(mike);
    const old = simulate(setup, { coverageVersion: 4 });
    const live = simulate(setup);
    const position = frameAt(live, .30).defense[index];
    assert.ok((position[0] - slot.x) * inside > .25, hash);
    assert.ok((frameAt(old, .30).defense[index][0] - slot.x) * inside < -.25, hash);
    assert.ok(live.frames[0].matches.some(([defender, key]) => defender === "MIKE" && key === "H"));
  }
});

test("a man defender retains his live tight end key through chip and release", () => {
  const setup = createPlay("chipFlood", "cover1");
  const end = setup.offense.find(player => player.id === "Y");
  const mike = setup.defense.find(player => player.id === "MIKE");
  Object.assign(mike, { x: 7.2, y: 1.05 });
  const rep = simulate(setup);
  const chip = rep.events.find(event => event.technique === "chip");
  const release = rep.events.find(event => event.text === "Y released into the route.");
  assert.ok(chip && release && chip.time < release.time);
  const chipFrame = frameAt(rep, .40);
  const endFrame = chipFrame.offense[setup.offense.indexOf(end)];
  const defenderFrame = chipFrame.defense[setup.defense.indexOf(mike)];
  assert.ok(Math.abs(defenderFrame[0] - endFrame[0]) <= .45);
  assert.ok(chipFrame.matches.some(([defender, key]) => defender === "MIKE" && key === "Y"));
  assert.ok(frameAt(rep, .95).defense[setup.defense.indexOf(mike)][0] > defenderFrame[0] + .45);
});

test("a delayed end sets force on the guard key, honoring that job instead of following the drawn rush", () => {
  const setup = createPlay("stretch", "cover3");
  const end = setup.defense.find(player => player.id === "RE");
  Object.assign(end, { delay: .90, runRole: "force", runGap: "cRight", path: [[4, 1], [2, -3]] });
  const index = setup.defense.indexOf(end);
  const legacy = simulate(setup, { runFitVersion: 3 });
  const current = simulate(setup);
  assert.deepEqual(frameAt(current, .1).defense[index], origin(end));
  assert.deepEqual(frameAt(legacy, .5).defense[index], origin(end));
  assert.ok(current.events.some(event => event.time < .5 && event.text.includes("Guard steps show flow right")));
  const [x, y] = frameAt(current, .5).defense[index];
  assert.ok(x > 6.5 && y < 1.1);
  assert.ok(frameAt(current, .94).defense[index][0] > 6.5);
  const pass = simulate({ ...setup, offenseCall: "verts", offense: createPlay("verts").offense });
  assert.deepEqual(frameAt(pass, .7).defense[index], origin(end));
});

test("a saved drive snap replays the actual engine version used by its film", () => {
  const setup = createPlay("flood", "greenDogOne");
  const replay = { seed: 35, coverageVersion: 4, runFitVersion: 3, blockingVersion: 1, playVersion: 0 };
  const original = simulate(setup, replay);
  const { drive } = applyDriveSnap(newDrive(setup), setup, original.result, original.replay);
  const entry = drive.entries[0];
  assert.equal(entry.coverageVersion, 4);
  assert.equal(entry.runFitVersion, 3);
  assert.equal(entry.playVersion, 0);
  const rebuilt = simulate(entry.setup, driveReplayOptions(entry));
  assert.deepEqual(rebuilt.frames, original.frames);
  assert.deepEqual(rebuilt.events, original.events);
});

test("film steps snap to the displayed frame grid and stay within the motion and replay bounds", () => {
  const bounds = { step: STEP, preroll: .204, duration: 2.30 };
  assert.equal(stepFilmTime(-.204, -1, bounds), -.204);
  assert.ok(stepFilmTime(-.204, 1, bounds) > -.204);
  assert.equal(stepFilmTime(-STEP, 1, bounds), 0);
  assert.equal(stepFilmTime(.50, 1, bounds), 31 * STEP);
  assert.equal(stepFilmTime(.511, -1, bounds), 30 * STEP);
  assert.equal(stepFilmTime(2.30, 1, bounds), 2.30);
});
