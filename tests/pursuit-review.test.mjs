import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import test from "node:test";
import { mergePlaybookBackup, serializePlaybookBackup } from "../dist/playbook-backup.js";
import { importPractice, serializePractice } from "../dist/practice.js";
import { assignDefender } from "../dist/defense-personnel.js";
import { runFitPlan } from "../dist/run-fits.js";
import { createPlay, simulate, STEP } from "../dist/simulation.js";
import { applyDriveSnap, applyHash, driveReplayOptions, newDrive, EXPERIMENTAL_PURSUIT_VERSION } from "../dist/situation.js";
import { captureInstallFilm } from "../dist/staff-install.js";

const load = name => importPractice(JSON.parse(readFileSync(new URL("../docs/examples/" + name + ".json", import.meta.url))));
const script = load("pursuit-motion-review");
const [original, pilot, quick, gradual, turn, stretch, wide] = script.reps;
const tick = time => Math.round(time / STEP);
const trace = (rep, id) => {
  const moves = [];
  const film = simulate(rep.play, { ...rep.replay, onPursuit(m) { if (m.id === id) moves.push(m); } });
  return { film, moves };
};
const note = (film, cue) => film.runFit.notes.find(e => e.text.includes(cue));
const digest = ({ frames, events, result, duration }) =>
  createHash("sha256").update(JSON.stringify({ frames, events, result, duration })).digest("hex");

for (const [hash, archived] of [
  ["left", "6c4f5da9c0cedeb96dbd89b793e5ba87d66090524769eff9ec806ff3e554c1ba"],
  ["right", "813476be5ce5ea146bbba1c12eedd22ab7a54f0138d35d4ccff0e0b62231ac79"]
]) {
  test(hash + " HS · 13, 24, 36 · return to alley keeps momentum, v11 keeps original reversal", () => {
    // Recreate the archived setups from midfield. Remapping a saved left-hash
    // split to the right hash would change the opposite wideout's position.
    const play = createPlay("toss", "over425Tampa");
    play.customOffense = true;
    play.runTempo = "direct";
    play.offense.find(p => p.id === "RB").path = [[2.5, -4.8], [7, -2.3], [4.4, .25], [4.6, 16], [4.6, 28]];
    applyHash(play, hash, "hs");
    if (hash === "left") assert.deepEqual(play, original.play);
    const old = simulate(play, original.replay);
    assert.equal(digest(old), archived);
    assert.equal(digest(simulate(play, { seed: 33 })), archived);
    const { film, moves } = trace({ play, replay: pilot.replay }, "NCB");
    const cut = note(film, "returns to the alley");
    assert.equal(tick(cut.time), 94);
    assert.equal(cut.time, note(old, "returns to the alley").time);
    assert.equal(note(film, "sets replacement force"), undefined);
    const index = play.defense.findIndex(p => p.id === "NCB");
    const oldVX = tick => (old.frames[tick].defense[index][0] - old.frames[tick - 1].defense[index][0]) / STEP;
    assert.ok(oldVX(93) > 7.7 && oldVX(94) < -5);
    const redirect = moves.find(m => m.time === cut.time);
    assert.ok(redirect.goal[0] < redirect.from[0] && redirect.previous[0] > 7.7 && redirect.velocity[0] > 7);
    assert.equal(redirect.limit, "turn");
    assert.equal(tick(moves.find(m => m.velocity[0] < 0).time), 108);
    const safety = structuredClone(play);
    safety.defense[index] = assignDefender(safety.defense[index], "nickel", "S");
    const sub = trace({ play: safety, replay: pilot.replay }, "NCB");
    const plant = note(sub.film, "returns to the alley");
    assert.match(plant.text, /Nickel \(S\)/);
    assert.ok(sub.moves.find(m => m.time === plant.time).velocity[0] > 7);
    assert.equal(tick(sub.moves.find(m => m.velocity[0] < 0).time), 108);
    for (const m of moves) {
      assert.deepEqual(m.pos, film.frames[tick(m.time)].defense[index]);
      assert.ok(Math.hypot(...m.velocity.map((v, i) => v - m.previous[i])) <= m.limits.acceleration * STEP + 1e-8);
    }
  });
}

test("04, 08 · changing only the nickel profile changes turn time at equal speed", () => {
  const turns = [quick, pilot, gradual].map(rep => {
    const { moves, film } = trace(rep, "NCB");
    assert.equal(tick(note(film, "returns to the alley").time), 94);
    return moves.find(m => m.velocity[0] < 0);
  });
  assert.equal(new Set(turns.map(m => m.limits.speed)).size, 1);
  assert.deepEqual(turns.map(m => tick(m.time)), [104, 108, 113]);
});

test("20–21, 27–28 · shed starts from contact velocity and only attainable force resets", () => {
  for (const rep of [turn, stretch]) {
    const { film, moves } = trace(rep, "RE");
    const index = rep.play.defense.findIndex(p => p.id === "RE");
    const first = moves[0];
    const i = tick(first.time);
    assert.equal(i, 110);
    const old = simulate(rep.play, { seed: 33 });
    const untilShed = rep => rep.frames.slice(0, i).map(frame => frame.defense[index]);
    assert.deepEqual(untilShed(film), untilShed(old));
    assert.ok(film.frames[i - 1].blocks.some(([, d]) => d === index));
    assert.ok(!film.frames[i].blocks.some(([, d]) => d === index));
    assert.deepEqual(first.previous, first.from.map((v, k) => (v - film.frames[i - 2].defense[index][k]) / STEP));
    assert.ok(first.speed > 0 && first.speed < first.limits.speed / 4);
    assert.ok(moves.every(m => m.speed <= m.limits.speed + 1e-8));
    if (rep === turn) {
      assert.equal(note(film, "works back outside").time, first.time);
      const set = note(film, "regains outside leverage");
      assert.equal(tick(set.time), 135);
      assert.ok(set.fit.point[0] >= film.frames[135].ball[0] + .65);
    } else {
      assert.match(note(film, "cannot reach").text, /0.52 s from 4.91 yd/);
      assert.equal(note(film, "regains outside leverage"), undefined);
      assert.equal(note(film, "gets outside the fit").time, first.time);
    }
  }
});

test("23, 29–30 · credit requires arrival while Will holds backside and explicit alley stays home", () => {
  const { film, moves } = trace(wide, "NCB");
  const set = note(film, "sets replacement force");
  const launch = note(film, "widens to replace");
  const arrival = moves.find(m => m.time === set.time);
  assert.ok(set.time > launch.time);
  assert.deepEqual(set.fit.point, arrival.from);
  assert.ok(Math.hypot(...arrival.goal.map((x,i) => x - arrival.from[i])) <= 1.12);
  assert.ok(arrival.from[0] > film.frames[tick(set.time)].ball[0] + .35);
  assert.equal(film.runFit.cutback, "WILL");
  const will = wide.play.defense.findIndex(p => p.id === "WILL");
  assert.deepEqual(film.frames[tick(set.time)].defense[will], [runFitPlan(wide.play).gaps.bLeft, 1.32]);
  assert.equal(note(film, "leaves the cutback"), undefined);
  const locked = structuredClone(wide.play);
  for (const p of locked.defense) if (["NCB", "SS"].includes(p.id)) p.runRole = "alley";
  assert.equal(note(simulate(locked, wide.replay), "widens to replace"), undefined);
});

test("22–23, 32, 34 · unchanged routes, drawn keeper, scrape exchange and RPO film", () => {
  const plays = [createPlay("verts", "cover3"), createPlay("tripsRBubbleRPO", "cover3"),
    ...["read-option-scrape-coach-review", "glance-rpo-coach-review"].flatMap(name => load(name).reps.map(r => r.play))];
  for (const play of plays) {
    const old = simulate(play, { seed: 33 });
    const current = simulate(play, { seed: 33, runFitVersion: EXPERIMENTAL_PURSUIT_VERSION, onPursuit: () => assert.fail() });
    assert.equal(digest(current), digest(old), play.offenseCall);
  }
});

test("31, 33 · Counter box, spill and both puller arrivals survive the pilot", () => {
  const [box, spill] = load("counter-spill-coach-review").reps;
  const [counter] = load("counter-coach-review").reps;
  const run = rep => simulate(rep.play, { ...rep.replay, runFitVersion: EXPERIMENTAL_PURSUIT_VERSION });
  assert.equal(note(run(box), "wrong-arms"), undefined);
  assert.equal(note(run(spill), "wrong-arms").fit.id, "RE");
  assert.equal(note(run(spill), "replaces on force").fit.id, "SS");
  const old = simulate(counter.play, counter.replay);
  for (const cue of ["RG arrived to kick out", "RT turned up to lead", "RB accelerated behind"]) {
    assert.equal(note(run(counter), cue).time, note(old, cue).time);
  }
});

test("35 · long Toss Crack pursuit crosses the drawing edge", () => {
  const { film, moves } = trace({ ...stretch, replay: { ...stretch.replay, seed: 12 } }, "RE");
  assert.ok(film.frames.at(-1).ball[1] > 31 && moves.some(m => m.pos[1] > 31));
});

test("36–39 · pins, diagnostic isolation, batch, drive, backup and staff film", () => {
  assert.equal(script.reps.length, 7);
  const restored = importPractice(JSON.parse(serializePractice(script)));
  const empty = { calls: [], scripts: [], plans: [] };
  for (const { play, replay } of restored.reps) {
    const film = simulate(play, replay);
    const traced = simulate(play, { ...replay, onPursuit(m) {
      for (const key of ["from", "previous", "pos", "velocity", "goal"]) m[key].fill(999);
      m.limits.speed = 999;
    } });
    assert.equal(digest(traced), digest(film));
    const batch = simulate(play, { ...replay, recordFrames: false });
    assert.deepEqual(batch.events, film.events);
    assert.deepEqual(batch.result, film.result);
    assert.equal(batch.duration, film.duration);
    const { drive } = applyDriveSnap(newDrive(play), play, film.result, replay);
    const data = serializePlaybookBackup({ ...empty, scripts: [script] }, { draft: play, drive, grid: .5 });
    const [entry] = mergePlaybookBackup(JSON.parse(data), empty).workspace.drive.entries;
    const saved = simulate(entry.setup, driveReplayOptions(entry));
    assert.equal(digest(saved), digest(film));
    assert.deepEqual(captureInstallFilm(play, saved), captureInstallFilm(play, film));
  }
  restored.reps[1].replay.runFitVersion++;
  assert.equal(importPractice(JSON.parse(serializePractice(restored))), null);
});
