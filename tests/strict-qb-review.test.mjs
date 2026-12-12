import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import test from "node:test";
import { mergePlaybookBackup, serializePlaybookBackup } from "../dist/playbook-backup.js";
import { importPractice, serializePractice, setupPracticeRep } from "../dist/practice.js";
import { createPlay, simulate, STEP } from "../dist/simulation.js";
import { applyDriveSnap, applyHash, driveReplayOptions, newDrive, PLAY_VERSION, STRICT_QB_PLAY_VERSION } from "../dist/situation.js";
import { captureInstallFilm } from "../dist/staff-install.js";

const script = importPractice(JSON.parse(readFileSync(new URL("../docs/examples/strict-qb-review.json", import.meta.url))));
const digest = ({ frames, events, result, duration }) =>
  createHash("sha256").update(JSON.stringify({ frames, events, result, duration })).digest("hex");
const tick = time => Math.round(time / STEP);
const seed = 33;
function snap(call, defense, hash = "left", edits = {}) {
  const play = createPlay(call, defense);
  applyHash(play, hash, "hs");
  Object.assign(play, edits);
  const log = [];
  const film = simulate(play, { seed, playVersion: STRICT_QB_PLAY_VERSION, onQBDecision: d => log.push(d) });
  return { play, film, log };
}

test("1, 34–35 · hybrid takes the clearer back, strict takes viable Y on identical pre-release frames", () => {
  const [hybrid, strict] = script.reps;
  assert.deepEqual(hybrid.play, strict.play);
  assert.deepEqual({ ...hybrid.replay, playVersion: 7 }, strict.replay);
  const old = simulate(hybrid.play, hybrid.replay);
  const { film, log } = snap("yCross", "cover3");
  assert.equal(old.reads.reason, "Clear window off the progression");
  assert.equal(old.pass.id, "RB");
  assert.ok(old.pass.expected > old.reads.reads[0].expected);
  assert.ok(old.reads.reads[0].expected > log[0].threshold);
  assert.equal(log[0].id, "Y");
  assert.ok(log[0].window.expected > log[0].threshold);
  assert.deepEqual(log[0].permitted, ["Y"]);
  assert.equal(film.pass.id, "Y");
  assert.equal(tick(film.pass.start), 113);
  assert.equal(old.pass.start, film.pass.start);
  assert.deepEqual(old.frames.slice(0, 114), film.frames.slice(0, 114));
  assert.equal(film.result.code, "incomplete");
  assert.equal(log[1].releaseTick, log[0].commitTick);
});

for (const hash of ["left", "right"]) {
  test(hash + " HS · 2–3, 6, 33 · reject Y, wait for H and respect a reordered progression", () => {
    const { film, log } = snap("stick", "under34Press", hash);
    assert.deepEqual(log.map(d => [d.tick, d.id, d.action]), [[77, "Y", "advance"], [98, "H", "throw"], [98, "H", "release"]]);
    assert.equal(log[0].nextLook, 94);
    assert.ok(log[0].window.separation < .2 && log[1].window.separation > 6);
    assert.equal(film.reads.reads.length, 2);
    const reordered = snap("stick", "under34Press", hash, { qbProgression: ["H", "Y"] });
    assert.deepEqual(reordered.log[0].permitted, ["H"]);
    assert.equal(reordered.film.pass.id, "H");
    assert.equal(tick(reordered.film.pass.start), 77);
  });

  test(hash + " HS · 12, 14, 33 · the five-man protection authorizes RB, keeping him in removes that alert", () => {
    const { film, log } = snap("stick", "crossdog", hash);
    assert.equal(film.pass.id, "RB");
    assert.ok(film.pass.hot && log[0].override && log[0].window.lane < .47);
    assert.deepEqual([log[0].pressureTick, log[0].pressureAvailable, log[0].commitTick], [77, 77, 77]);
    assert.equal(log[0].key, "MIKE");
    const kept = snap("stick", "crossdog", hash, { protection: "back" });
    assert.deepEqual(kept.log[0].permitted, ["Y"]);
    assert.equal(kept.film.pass.id, "Y");
  });

  test(hash + " HS · 16–18, 33 · read through a short window to a permitted conversion", () => {
    for (const down of [3, 4]) {
      const { film, log } = snap("drive", "mugFire", hash, { down, toGo: 10 });
      assert.equal(log[0].reason, "Short of the marker");
      assert.deepEqual(log[0].permitted, ["H"]);
      assert.deepEqual(log[1].permitted, ["X"]);
      assert.deepEqual([log[0].tick, log[1].tick], [95, 116]);
      assert.ok(film.pass.canConvert && log[1].window.depth >= 10);
      if (down === 3 && hash === "left") {
        const short = snap("drive", "mugFire", hash, { down, toGo: 5 });
        assert.deepEqual(short.film.frames.slice(0, 96), film.frames.slice(0, 96));
        assert.equal(short.log[0].window.expected, log[0].window.expected);
        assert.ok(short.log[0].window.canConvert && short.log[0].window.depth < 5);
        assert.equal(short.film.pass.id, "H");
        assert.equal(short.log[0].commitTick, 95);
      }
    }
  });
}

test("19–20, 38 · pressure ends in sack or escape, an empty plan reaches the pocket deadline", () => {
  const long = { down: 4, toGo: 28 };
  const sack = snap("drive", "zero", "left", long);
  assert.equal(sack.film.result.code, "sack");
  assert.deepEqual(sack.log.map(d => d.tick), [95, 115]);
  const escape = snap("stick", "crossdog", "left", { ...long, qbResponse: "escape" });
  assert.equal(tick(escape.film.scramble.start), 80);
  assert.ok(!escape.film.pass);
  const play = createPlay("drive", "cover3");
  applyHash(play, "left", "hs");
  for (const player of play.offense) if (player.id !== "QB" && player.kind === "route") player.path = [];
  const film = simulate(play, { seed, playVersion: 7 });
  assert.equal(film.result.code, "throwaway");
  assert.ok(film.duration <= 3.95);
  assert.deepEqual(film.reads.reads, []);
});

test("24 · unsupported looks disclose exclusion and keep their actual policy, film and result", () => {
  for (const [call, reason] of [["tripsRGlanceRPO", "RPO"], ["tripsRBubbleRPO", "RPO"],
    ["rbScreen", "Designed screen"], ["verts", "shot"], ["boot", "action"], ["duo", "run"]]) {
    const { play, film, log } = snap(call, "cover3");
    const old = simulate(play, { seed });
    assert.deepEqual(film.qbPolicy, { requested: "strict", active: false, exclusion: reason });
    assert.deepEqual(log, []);
    assert.deepEqual(film.rpo, old.rpo);
    assert.deepEqual(film.reads, old.reads);
    assert.equal(digest(film), digest(old));
  }
});

test("23, 34–38 · archived hybrid, detached diagnostics, unrendered film, pins, drive, backup and staff capture", () => {
  // Captured from 74caaf3 with the same setups and seed, all play v6.
  const prior = [
    "c0861a3b356c5c09bdf8094b2c31b3148b82ceb3e5376d365979b3a9fd248b6e",
    "c0861a3b356c5c09bdf8094b2c31b3148b82ceb3e5376d365979b3a9fd248b6e",
    "a20f0d1dd80eaf9362f7f96e4bc6a57b2f9215a08f3fa63c01adcc9f181e81ff",
    "54a42d2c20b9e18059301f1c5dea5b3272f5f11be808a453c13a8fa8a37efef1",
    "d052388bafb3e80034669b64df2e7eb2b3776e9a24fba7bc5807a88467b192cc",
    "7aaa78bd5bfbc3b0da7d6750d2ae964420e9a265a2fcd0a5a5813d4e105ffcf8"
  ];
  const restored = importPractice(JSON.parse(serializePractice(script)));
  const empty = { calls: [], scripts: [], plans: [] };
  assert.equal(restored.reps.length, 6);
  for (const [i, rep] of restored.reps.entries()) {
    const play = setupPracticeRep(restored, rep);
    const old = simulate(play, { seed });
    assert.equal(old.playVersion, PLAY_VERSION);
    assert.equal(digest(old), prior[i]);
    const film = simulate(play, rep.replay);
    const traced = simulate(play, { ...rep.replay, onQBDecision(d) {
      d.permitted?.fill("QB");
      if (d.window) d.window.expected = 0;
      d.action = "end";
    } });
    assert.equal(digest(traced), digest(film));
    assert.deepEqual(traced.reads, film.reads);
    const batch = simulate(play, { ...rep.replay, recordFrames: false });
    assert.deepEqual(batch.reads, film.reads);
    assert.deepEqual(batch.events, film.events);
    assert.deepEqual(batch.result, film.result);
    assert.equal(batch.duration, film.duration);
    const { drive } = applyDriveSnap(newDrive(play), play, film.result, film.replay);
    const data = serializePlaybookBackup({ ...empty, scripts: [script] }, { draft: play, drive, grid: .5 });
    const backup = mergePlaybookBackup(JSON.parse(data), empty);
    const [entry] = backup.workspace.drive.entries;
    const saved = simulate(entry.setup, driveReplayOptions(entry));
    assert.deepEqual(backup.library.scripts[0].reps[i].replay.playVersion, rep.replay.playVersion);
    assert.equal(digest(saved), digest(film));
    assert.deepEqual(captureInstallFilm(play, saved), captureInstallFilm(play, film));
  }
  restored.reps[1].replay.playVersion = 10;
  assert.equal(importPractice(JSON.parse(serializePractice(restored))), null);
});

test("1, 6 · a coach-tagged Y then RB has a clearer second read and preserves the hybrid priority bonus", () => {
  const { play, film, log } = snap("yCross", "cover3", "left", { qbProgression: ["Y", "RB"] });
  const hybrid = simulate(play, { seed });
  assert.equal(digest(hybrid), "3d85052f338d42be745c285887ef333202959699e44b522944c8922a21525646");
  const [first, second] = hybrid.reads.reads;
  assert.deepEqual([first.id, second.id], ["Y", "RB"]);
  assert.ok(second.expected > first.expected && second.separation > first.separation);
  assert.deepEqual(log[0].permitted, ["Y"]);
  assert.equal(film.pass.id, "Y");
  assert.equal(hybrid.pass.id, "Y");
  assert.equal(log[0].commitTick, 113);
});
