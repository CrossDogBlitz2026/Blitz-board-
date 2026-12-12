import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import test from "node:test";
import { startCoverage, readCoverage } from "../dist/coverage.js";
import { readZoneAssignments } from "../dist/coverage-reads.js";
import { simulate, STEP } from "../dist/simulation.js";
import { repRoll } from "../dist/rep-stats.js";
import { importPractice, serializePractice, setupPracticeRep } from "../dist/practice.js";
import { applyDriveSnap, driveReplayOptions, newDrive } from "../dist/situation.js";
import { mergePlaybookBackup, serializePlaybookBackup } from "../dist/playbook-backup.js";
import { captureInstallFilm } from "../dist/staff-install.js";
import { executeAnalysis } from "../dist/analysis-jobs.js";

const load = file => JSON.parse(readFileSync(new URL(file, import.meta.url)));
const { cases } = load("fixtures/v9-rip-crossing-replays.json");
const script = importPractice(load("../docs/examples/rip-hook-review.json"));
const passes = unit => unit.notes.filter(n => n.text.includes("passed the crosser"));

// Inject only already delivered samples at the zone-read boundary, after
// classification. These are discrete decisions, not interpolated route film.
function rig({ old = false, reverseWalls, reverseTracks, overlap, off, man, end = -16 } = {}) {
  const play = structuredClone(cases[0].setup);
  play.ballOn = 35;
  const offense = play.offense.filter(p => ["H", "RB"].includes(p.id)).map(player => {
    player.path = [[5, 4], [end, 4]];
    return { player, pos: [0, -1] };
  });
  const actor = (id, x) => ({ player: play.defense.find(p => p.id === id), pos: [x, 5] });
  const mike = actor("MIKE", 5);
  const will = actor("WILL", -5);
  if (overlap) {
    mike.player.path = [[3, 5]];
    will.player.path = [[-3, 5]];
  }
  if (off) will.player.matchRule = "off";
  if (man) Object.assign(will.player, { kind: "man", target: "RB" });
  const log = [];
  const unit = startCoverage(play, reverseTracks ? offense.reverse() : offense,
    reverseWalls ? [mike, will] : [will, mike], [], p => p.id,
    { hookExchanges: !old, onHookExchange: event => log.push(event) });
  const read = (tick, x, vx, rbX = null) => {
    for (const [id, track] of unit.tracks) {
      track.athlete.pos = id === "H" ? [x, 4] : [rbX ?? 0, rbX === null ? -1 : 4];
      track.vx = vx;
    }
    readZoneAssignments(unit, tick * STEP, (u, time, text, links) => u.notes.push({ time, text, links }));
    return [mike.coverage.focus, will.coverage?.focus ?? null];
  };
  return { unit, mike, will, log, read };
}

test("11–12 · overlapping drawn hooks use score, equal crossers use stable IDs", () => {
  for (const reverseWalls of [false, true]) {
    assert.deepEqual(rig({ overlap: true, reverseWalls, old: true }).read(30, 1, 0),
      reverseWalls ? ["H", null] : [null, "H"]);
    assert.deepEqual(rig({ overlap: true, reverseWalls }).read(30, 1, 0), ["H", null]);
    for (const reverseTracks of [false, true]) {
      const config = { reverseTracks, reverseWalls };
      assert.deepEqual(rig({ ...config, old: true }).read(30, 5, -6, 5), [reverseTracks ? "RB" : "H", null]);
      const { read, log } = rig(config);
      assert.deepEqual(read(30, 5, -6, 5), ["H", null]);
      assert.deepEqual(read(90, -2.5, -6, -2.5), [null, "H"]);
      assert.deepEqual(log.map(e => e.receiver), ["H"]);
    }
  }
});

test("1, 10, 13–14 · an observed pivot can earn a second genuine Mike-to-Will handoff", () => {
  for (const old of [true, false]) {
    const { read, unit, log } = rig({ old });
    assert.deepEqual(read(30, 5, -6), ["H", null]);
    assert.deepEqual(read(90, -2.5, -6), [null, "H"]);
    assert.deepEqual(read(95, -2.5, -6), [null, "H"]);
    assert.deepEqual(read(100, -2.5, 6), [null, "H"]);
    assert.deepEqual(read(150, 2.5, 6), ["H", null]);
    assert.deepEqual(read(210, -2.5, -6), [null, "H"]);
    assert.deepEqual(passes(unit).map(e => Math.round(e.time / STEP)), old ? [90, 150] : [90, 150, 210]);
    if (old) continue;
    assert.deepEqual(log.map(e => e.exchangeID), ["MIKE:WILL:H:90", "WILL:MIKE:H:150", "MIKE:WILL:H:210"]);
    assert.ok(log.every(e => e.state === "committed" && e.recipientInRange));
    assert.ok(unit.hooks.last.size <= 2);
  }
});

test("3–5, 18 · no transfer to a blocked, occupied, matched, man or override hook", () => {
  const prior = rig({ off: true, old: true });
  prior.read(30, 5, -6);
  assert.deepEqual(prior.read(90, -2.5, -6), [null, "H"]);
  assert.equal(passes(prior.unit).length, 1);
  for (const key of ["blocked", "occupied", "locked", "man", "off"]) {
    const { unit, will, log, read } = rig({ [key]: true });
    const other = key === "occupied" ? -9 : null;
    read(30, 5, -6, other);
    if (key === "blocked") will.blocked = true;
    if (key === "locked") will.matched = "RB";
    assert.deepEqual(read(90, -2.5, -6, other), ["H", other ? "RB" : null]);
    assert.equal(log[0].reason, ["man", "off"].includes(key) ? "no compatible hook" : key);
    assert.equal(passes(unit).length, 0);
    if (key === "blocked") {
      assert.deepEqual(read(95, -2.5, -6), ["H", null]);
      will.blocked = false;
      assert.deepEqual(read(100, -2.5, -6), [null, "H"]);
      assert.deepEqual(log.map(e => [e.tick, e.state]), [[90, "retained"], [100, "committed"]]);
    }
  }
});

test("6–9 · absent sample, hidden endpoints, settle and delivery at the next permitted scan", () => {
  const missing = rig();
  missing.read(30, 5, -6);
  missing.unit.tracks.delete("H");
  missing.read(90, -2.5, -6);
  assert.equal(missing.log[0].state, "unknown");
  assert.equal(missing.log[0].observedTick, null);
  assert.equal(passes(missing.unit).length, 0);
  const sit = rig();
  sit.read(30, 5, -6);
  assert.deepEqual(sit.read(90, .5, 0), ["H", null]);
  assert.equal(passes(sit.unit).length, 0);
  const sample = end => {
    const { unit, mike, will, log, read } = rig({ end });
    read(30, 5, -6);
    read(95, -1.35, -6);
    unit.clock = 95 * STEP;
    const h = unit.tracks.get("H");
    h.at = [-1.35, 4];
    h.athlete.pos = [-1.85, 4];
    readCoverage(unit, 99 * STEP, unit.goal);
    assert.equal(mike.coverage.focus, "H");
    assert.deepEqual(log.map(e => e.reason), ["outside overlap"]);
    readCoverage(unit, 100 * STEP, unit.goal);
    assert.equal(will.coverage.focus, "H");
    assert.equal(log[1].availableTick, 100);
    return log;
  };
  assert.deepEqual(sample(-16), sample(12));
});

test("2, 16–17 · intended carry can fail physically and expires outside the landmark", () => {
  const { unit, mike, will, log, read } = rig();
  will.pos = [-15, 8];
  read(30, 5, -6);
  assert.deepEqual(read(90, -2.5, -6), ["H", null]);
  assert.equal(log[0].sourceInRange, false);
  assert.equal(log[0].recipientInRange, false);
  assert.equal(log[0].reason, "out of reach");
  assert.equal(log[0].goals[0][0], -2.75);
  assert.deepEqual(mike.pos, [5, 5]);
  read(120, -5.5, -6);
  assert.equal(mike.coverage.focus, null);
  assert.equal(log.at(-1).state, "released");
  assert.equal(passes(unit).length, 0);
});

// SHA-256 of v17 film from the clean 44e5510 checkout with the same six setups.
const prior = [
  "aa6195fb3e53041c3386452aba01174edaaff88117fecafb2fe493c58ae7a414",
  "489932f4cb43d3d775a58c4147a1eda125019e5fdc36ab19b39962860438f8da",
  "fb536c99028d038b2e005531a7d27978300614fa754417ad27579b9fa186147c",
  "939f635762ee1a0d46095038b2ef9c8d5a0a5ede5623f80cb09239bba49bf416",
  "bee360d3ca423a74dae43ea8309a06348bfae92c9e66e5dde28a31c88c708bb7",
  "a169f31c0899790c4baf3a84bf3e5af9e4851eaa2c1e2de82a4c0648c45e206b",
];
const digest = ({ frames, events, result, duration }) =>
  createHash("sha256").update(JSON.stringify({ frames, events, result, duration })).digest("hex");
const focus = (frame, id) => frame.zones?.find(([who,, technique]) => who === id && technique === "wall")?.[1];

test("1–4, 17, 30 · Empty Mesh, both HS hashes, readiness precedes physical movement", () => {
  assert.equal(script.reps.length, 6);
  for (const [i, rep] of script.reps.entries()) {
    const play = setupPracticeRep(script, rep);
    const [source, helper] = i % 2 ? ["WILL", "MIKE"] : ["MIKE", "WILL"];
    assert.deepEqual([play.hashProfile, play.hash, play.ballOn, play.down, play.toGo, rep.replay.seed],
      ["hs", i % 2 ? "right" : "left", 35, 1, 10, 27]);
    const log = [];
    const film = simulate(play, { ...rep.replay, onHookExchange: e => log.push(e) });
    const { frames } = film;
    assert.equal(focus(frames[33], source), "H");
    assert.equal(focus(frames[87], source), "H");
    assert.deepEqual(log.map(e => [e.tick, e.state, e.reason]), i < 2
      ? [[53, "retained", "out of reach"], [88, "committed", "ready"]]
      : i < 4 ? [[53, "retained", "out of reach"], [98, "retained", "occupied"]]
        : [[53, "retained", "occupied"], [108, "released", "occupied"]]);
    assert.equal(passes(film.coverage).length, i < 2 ? 1 : 0);
    for (const e of log) {
      assert.deepEqual([e.source, e.recipient, e.receiver, e.rule, e.version], [source, helper, "H", "ripLiz", 18]);
      assert.ok(e.tick === e.observedTick && e.tick === e.availableTick && e.tick * STEP < film.pass.start);
      for (const [j, id] of [source, helper].entries()) {
        assert.equal(focus(frames[e.tick], id) ?? null, e.after[j]);
        const k = play.defense.findIndex(p => p.id === id);
        const [x, y] = frames[e.tick].defense[k];
        const [a, b] = frames[e.tick - 1].defense[k];
        assert.deepEqual([a, b], j ? e.recipientPosition : e.sourcePosition);
        const player = play.defense[k];
        const variation = repRoll(rep.replay.seed, player.role + ":" + id + ":speed") - .5;
        assert.ok(Math.hypot(x - a, y - b) <= player.speed * (1 + variation * .104) * STEP + 1e-6);
      }
    }
    if (i < 2) {
      assert.equal(log[1].recipientInRange, true);
      assert.deepEqual(log[1].before, ["H", null]);
      assert.deepEqual(log[1].after, [null, "H"]);
    } else if (i < 4) {
      assert.equal(focus(frames[104], source), "H");
      assert.equal(log[1].recipientInRange, false);
    } else {
      assert.equal(log[1].recipientInRange, true);
      assert.deepEqual(log[1].after, [null, "Y"]);
      const release = film.coverage.notes.find(note => note.text.includes("carry limit"));
      assert.deepEqual(release.links, [[helper, "Y"]]);
    }
  }
});

test("31–35 · replay, detached trace, batch, practice, backup, drive and portable staff film", async () => {
  const restored = importPractice(JSON.parse(serializePractice(script)));
  const empty = { calls: [], plans: [], scripts: [] };
  const setups = [];
  const results = [];
  for (const [i, rep] of restored.reps.entries()) {
    const play = setupPracticeRep(restored, rep);
    setups.push(play);
    const old = simulate(play, { ...rep.replay, coverageVersion: 17, onHookExchange: assert.fail });
    assert.equal(digest(old), prior[i]);
    const log = [];
    const film = simulate(play, { ...rep.replay, onHookExchange: e => log.push(e) });
    assert.equal(film.coverageVersion, 18);
    assert.deepEqual(film.frames, old.frames);
    results.push(film.result);
    const clean = simulate(play, { seed: 27 });
    assert.equal(digest(clean), digest(film));
    const events = [];
    const batch = simulate(play, { ...rep.replay, recordFrames: false, onHookExchange(e) {
      events.push(structuredClone(e));
      for (const goal of e.goals) goal?.fill(123);
      e.position.fill(123);
      e.sourcePosition.fill(123);
      e.recipientPosition.fill(123);
      e.after.fill("RB");
    } });
    assert.deepEqual(events, log);
    assert.deepEqual(batch.result, film.result);
    assert.deepEqual(batch.events, film.events);
    assert.equal(batch.duration, film.duration);
    const { drive } = applyDriveSnap(newDrive(play), play, film.result, film.replay);
    const backup = serializePlaybookBackup({ ...empty, scripts: [restored] }, { draft: play, drive, grid: .5 });
    const { workspace, library } = mergePlaybookBackup(JSON.parse(backup), empty);
    const [entry] = workspace.drive.entries;
    const saved = simulate(entry.setup, driveReplayOptions(entry));
    assert.equal(library.scripts[0].reps[i].replay.coverageVersion, 18);
    assert.equal(digest(saved), digest(film));
    assert.deepEqual(captureInstallFilm(play, saved), captureInstallFilm(play, film));
  }
  const groups = [];
  await executeAnalysis({ setups, seeds: [27] }, {
    running: () => true, onProgress() {}, onGroup(i, [rep]) { groups[i] = rep.result; }
  });
  assert.deepEqual(groups, results);
  restored.reps[0].play.defense[0].id = "invented";
  assert.equal(importPractice(JSON.parse(serializePractice(restored))), null);
});
