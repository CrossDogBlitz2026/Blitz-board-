import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import test from "node:test";
import { createPlay, simulate, STEP } from "../dist/simulation.js";
import { applyHash, applyDriveSnap, newDrive, driveReplayOptions } from "../dist/situation.js";
import { startManReads, observeManReleases, manLeverage } from "../dist/man-coverage.js";
import { manExperiment } from "../dist/man-profile.js";
import { repRoll } from "../dist/rep-stats.js";
import { readCallLibrary } from "../dist/call-library.js";
import { importPractice, serializePractice, setupPracticeRep } from "../dist/practice.js";
import { captureInstallFilm } from "../dist/staff-install.js";
import { mergePlaybookBackup, serializePlaybookBackup } from "../dist/playbook-backup.js";
import { executeAnalysis } from "../dist/analysis-jobs.js";

const file = new URL("../docs/examples/man-profile-review.json", import.meta.url);
const script = importPractice(JSON.parse(readFileSync(file)));
const athlete = { slot: "MIKE", athleteId: "sim-01", alias: "M1", revision: 1 };
const other = { ...athlete, slot: "NCB", athleteId: "sim-02" };
const digest = ({ frames, events, result, duration }) =>
  createHash("sha256").update(JSON.stringify({ frames, events, result, duration })).digest("hex");
const first = (a, b) => a.findIndex((x, i) => JSON.stringify(x) !== JSON.stringify(b[i]));
const player = (play, id = "MIKE") => play.defense.find(p => p.id === id);
function setup(hash = "left") {
  const play = createPlay("verts", "cover1");
  applyHash(play, hash, "hs");
  play.ballOn = 35;
  return play;
}

function run(play, seed, traits = {}) {
  const reads = [], steps = [];
  const film = simulate(play, { seed, ...manExperiment(play, [{ ...athlete, ...traits }]),
    onManRead(event) { if (event.id === "MIKE") reads.push(event); },
    onManStep: event => steps.push(event) });
  return { reads, steps, film, positions: film.frames.map(f => f.defense[play.defense.indexOf(player(play))]) };
}

// Clean 27472fc, default coverage 18. Check events and full frames as well as the score.
for (const [hash, seed, expected] of [
  ["left", 0, "191577a81ceede9ba7f32a95078fb5d85868f536e58eb600451ec101c67509d9"],
  ["left", 27, "cd571e2e0627ca1e7c20a2e92b6b7575e1c29ffcf15df5490a94dc33b31575ad"],
  ["right", 0, "3eafe62ac612bd4fb029da7c9d601cb991ea253cb32d149b370c7c396650e71b"],
  ["right", 27, "0598ad011c07b01db9a36d99b70f16901ae940f501f1ece87646f429fb4f2189"]
]) {
  test(`1–3, 8, 12, 28 · Mike on Y, ${hash} HS, seed ${seed} · neutral replay and independent speed`, () => {
    const play = setup(hash);
    const base = simulate(play, { seed });
    assert.equal(base.coverageVersion, 18);
    assert.equal(digest(base), expected);
    const neutral = run(play, seed, { speedFactor: 1 });
    assert.equal(digest(neutral.film), expected);
    assert.deepEqual(neutral.film.reads, base.reads);
    assert.equal(neutral.film.replay.coverageVersion, 19);
    const [profile] = neutral.film.replay.manProfiles;
    assert.equal(profile.delayTicks, undefined);
    assert.equal(profile.resolvedDelay, 11);
    const speed = player(play).speed * (1 + (seed ? repRoll(seed, "linebacker:MIKE:speed") - .5 : 0) * .104);
    const slow = run(play, seed, { speedFactor: .85 });
    const fast = run(play, seed, { speedFactor: 1.15 });
    assert.deepEqual(slow.reads.slice(0, 90), fast.reads.slice(0, 90));
    assert.equal(first(slow.positions, fast.positions), 1);
    for (const [factor, sample] of [[.85, slow], [1, neutral], [1.15, fast]]) {
      const e = sample.steps[0];
      assert.equal(e.seededSpeed, speed);
      assert.equal(e.manSpeed, speed * factor);
      assert.equal(e.budget, speed * factor * STEP * (.5 + STEP * 2.3));
      assert.ok(Math.abs(Math.hypot(e.to[0] - e.from[0], e.to[1] - e.from[1]) - e.budget) < 1e-12);
      assert.deepEqual(sample.steps[59].to, sample.positions[60]);
    }
  });

  test(`4–5, 40 · ${hash} HS, seed ${seed} · earlier sight changes intent independently of speed`, () => {
    const play = setup(hash);
    for (const speedFactor of [.85, 1.15]) {
      const a = run(play, seed, { speedFactor, delayTicks: 7 });
      const b = run(play, seed, { speedFactor, delayTicks: 18 });
      assert.equal(first(a.reads.map(e => e.intent), b.reads.map(e => e.intent)) + 1, 9);
      assert.equal(first(a.positions, b.positions), 9);
      assert.equal(a.steps[59].manSpeed, b.steps[59].manSpeed);
      assert.equal(a.steps[59].observedTick, 53);
      assert.equal(b.steps[59].observedTick, 42);
    }
  });
}

// A single observed route, two defenders. Control observations independently of
// the authored path, the seed, and whether the world considers Y a blocker.
function controlled({ delay = 18, block = false, missing = false, turn = true, end = 20 } = {}) {
  const receiver = { player: { id: "Y", path: [[5, 4], [end, 12]] }, pos: [5, 0], isBlocking: block };
  const play = setup();
  const defense = ["MIKE", "NCB"].map(id => ({ player: { ...player(play, id), target: "Y" }, pos: [3, 6] }));
  const log = { MIKE: [], NCB: [] };
  const unit = startManReads(defense, new Map([["Y", receiver]]), STEP, {
    delays: new Map([["MIKE", delay], ["NCB", 7]]), onManRead: e => log[e.id].push(e)
  });
  for (let tick = 1; tick <= 160; tick++) {
    receiver.pos = missing && tick === 20 ? [NaN, 0] : [5 + (turn ? Math.max(0, tick - 19) * .1 : 0), tick * .1];
    observeManReleases(unit);
    for (const d of defense) manLeverage(unit, d, 0);
  }
  assert.equal(unit.tracks.size, 1);
  assert.equal(unit.tracks.get("Y").positions.length, Math.max(11, delay) + 2);
  return log;
}

test("4, 6–7, 10, 21, 39–40 · tick 20 cue, independent delivery, wrap, no private path or blocking shortcut", () => {
  const base = controlled({ turn: false });
  const turned = controlled();
  assert.deepEqual(turned, controlled({ block: true, end: -22 }));
  for (const [id, tick] of [["NCB", 27], ["MIKE", 38]]) {
    assert.equal(first(base[id], turned[id]) + 1, tick);
    assert.equal(turned[id][tick - 1].observedAt, 20 * STEP);
    assert.equal(turned[id][tick - 1].availableAt, tick * STEP);
    assert.notDeepEqual(turned[id][tick - 1].intent, base[id][tick - 1].intent);
  }
  const late = controlled({ delay: 30 }).MIKE;
  assert.equal(first(late, controlled({ delay: 30, turn: false }).MIKE) + 1, 50);
  for (let t = 31; t <= 160; t++) {
    assert.equal(late[t - 1].observedAt, (t - 30) * STEP);
    assert.ok(Math.abs(late[t - 1].movement[1] - .1) < 1e-12);
  }
});

test("9 · unknown sample holds only on delivery and recovers from the next point", () => {
  const log = controlled({ missing: true });
  for (const [id, tick] of [["MIKE", 38], ["NCB", 27]]) {
    assert.equal(log[id][tick - 1].state, "unknown");
    assert.deepEqual(log[id][tick - 1].intent, [3, 6]);
    assert.equal(log[id][tick].state, "tracking");
    assert.equal(log[id][tick].movement, null);
  }
});

test("11, 13, 15 · IDs, aliases and insertion order cannot seed a different athlete", () => {
  const p = setup();
  const a = { ...athlete, speedFactor: .85 };
  const b = { ...other, delayTicks: 30 };
  const snap = profiles => simulate(p, { seed: 27, ...manExperiment(p, profiles) });
  const first = snap([a, b]);
  assert.deepEqual(first.manReview.map(r => [r.athleteId, r.alias, r.resolvedDelay]), [["sim-01", "M1", 11], ["sim-02", "M1", 30]]);
  assert.deepEqual(first.manReview, snap([b, a]).manReview);
  assert.equal(digest(first), digest(snap([b, { ...a, alias: "BB2", athleteId: "sim-99" }])));
});

test("14, 16–17, 29 · reject duplicate or unknown bindings, raw measurements and invalid snapshots", () => {
  const p = setup();
  for (const profiles of [[], Array(12).fill(athlete), [athlete, { ...other, athleteId: athlete.athleteId }],
    [athlete, { ...other, slot: "MIKE" }], ...[{ slot: "RB" }, { slot: "unknown" }, { athleteId: "" },
      { alias: "x".repeat(1000) }, { revision: 0 }, { revision: 1.5 }, { revision: Infinity }, { speedFactor: NaN },
      { speedFactor: .74 }, { speedFactor: 1.26 }, { speedFactor: null }, { delayTicks: 31 }, { delayTicks: 0 },
      { delayTicks: 2.5 }, { delayTicks: "7" }, { fortyTime: 4.7 }, { sprintMethod: "unknown" }, { name: "test" }]
      .map(patch => [{ ...athlete, ...patch }])]) assert.throws(() => manExperiment(p, profiles), TypeError);
  const options = manExperiment(p, [{ ...athlete, speedFactor: .75, delayTicks: 1 }, { ...other, speedFactor: 1.25, delayTicks: 30 }]);
  assert.equal(simulate(p, options).manReview.length, 2);
  for (const patch of [{ coverageVersion: 18 }, { legacyCoverage: true }, { manProfiles: null }, { manProfiles: undefined }]) {
    assert.throws(() => simulate(p, { ...options, ...patch }), /Coverage v19/);
  }
  for (const patch of [{ schema: 2 }, { revision: -1 }, { side: "offense" }, { resolvedSpeed: 0 },
    { scope: "all" }, { source: "measured" }, { resolvedDelay: 12 }, { medical: "unused" }]) {
    const raw = JSON.parse(serializePractice(script));
    Object.assign(raw.script.reps[1].replay.manProfiles[0], patch);
    assert.equal(importPractice(raw), null);
  }
});

test("18–19 · unsupported assignments explicitly stay outside the experiment", () => {
  for (const [edits, reason] of [[{ path: [[3, 7]] }, "drawn movement"], [{ pressTechnique: "jam" }, "chuck or press"],
    [{ greenDog: true, target: "RB" }, "green dog"], [{ target: "RB" }, "special back key"],
    [{ kind: "blitz", chuckTarget: "Y" }, "chuck or press"], [{ kind: "spy" }, "other assignment"]]) {
    const play = setup();
    Object.assign(player(play), edits);
    const { film, steps } = run(play, 27, { speedFactor: .75, delayTicks: 30 });
    assert.equal(film.manReview[0].exclusion, reason);
    assert.deepEqual(steps, []);
    assert.equal(digest(film), digest(simulate(play, { seed: 27 })));
  }
});

test("20 · pass break and pursuit restore the unchanged seeded speed", () => {
  const { film, steps } = run(setup("right"), 27, { speedFactor: .85, delayTicks: 18 });
  assert.deepEqual(film.manReview[0].transitions.map(t => [t.tick, t.reason]),
    [[1, null], [156, "break on pass"], [206, "pursuit"]]);
  assert.equal(steps[154].active, true);
  for (const e of steps.slice(155)) {
    assert.equal(e.active, false);
    assert.equal(e.budget, e.seededSpeed * STEP);
    assert.equal(e.observedPosition, null);
  }
});

test("22 · profile revisions are detached from the source and from later edits", () => {
  const play = setup();
  const live = { ...athlete, speedFactor: .85, delayTicks: 18 };
  const original = simulate(play, { ...manExperiment(play, [live]), seed: 27 });
  assert.ok(Object.isFrozen(original.replay.manProfiles[0]));
  Object.assign(live, { revision: 2, speedFactor: 1.15, delayTicks: 7 });
  const later = simulate(play, { ...manExperiment(play, [live]), seed: 27 });
  assert.notEqual(digest(later), digest(original));
  assert.equal(original.replay.manProfiles[0].revision, 1);
  assert.equal(digest(simulate(play, original.replay)), digest(original));
});

test("24–27, 33 · profile pins, backups, counted drives, worker jobs, isolated diagnostics and independent seeds", async () => {
  const restored = importPractice(JSON.parse(serializePractice(script)));
  assert.equal(restored.reps.length, 6);
  const empty = { calls: [], plans: [], scripts: [] };
  const setups = [], replays = [], results = [];
  for (const [index, rep] of restored.reps.entries()) {
    const play = setupPracticeRep(restored, rep);
    const options = rep.replay;
    assert.equal(options.coverageVersion, index ? 19 : 18);
    assert.equal(options.seed, 27);
    assert.deepEqual(play, setup());
    const trace = [];
    const film = simulate(play, { ...options, onManStep: e => trace.push(e) });
    const clean = simulate(play, options);
    assert.equal(digest(film), digest(clean));
    const batchTrace = [];
    const batch = simulate(play, { ...options, recordFrames: false, onManStep(e) {
      batchTrace.push(structuredClone(e));
      for (const key of ["goal", "from", "to", "observedPosition"]) e[key]?.fill(999);
      e.manSpeed = 0;
    } });
    assert.deepEqual(trace, batchTrace);
    assert.deepEqual(batch.manReview, film.manReview);
    assert.deepEqual(batch.events, film.events);
    assert.deepEqual(batch.result, film.result);
    assert.deepEqual(batch.reads, film.reads);
    if (index) {
      const sample = clean.manReview[0].sample;
      assert.equal(sample.tick, 60);
      assert.deepEqual(sample.to, trace[59].to);
      assert.deepEqual(sample.goal, trace[59].goal);
      assert.deepEqual(sample.point, trace[59].observedPosition);
      assert.ok(rep.cue.includes(trace[59].manSpeed.toFixed(2) + " yd/s"));
    }
    setups.push(play);
    replays.push(options);
    results.push(film.result);
    const { drive } = applyDriveSnap(newDrive(play), play, film.result, film.replay);
    const backup = serializePlaybookBackup({ ...empty, scripts: [restored] }, { draft: play, drive, grid: .5 });
    const { workspace, library } = mergePlaybookBackup(JSON.parse(backup), empty);
    const [entry] = workspace.drive.entries;
    const saved = simulate(entry.setup, driveReplayOptions(entry));
    assert.deepEqual(library.scripts[0].reps[index].replay.manProfiles, options.manProfiles);
    assert.equal(digest(saved), digest(film));
    const clip = captureInstallFilm(play, saved);
    assert.deepEqual(clip, captureInstallFilm(play, clean));
    assert.doesNotMatch(JSON.stringify(clip), /sim-01|manProfiles|athleteId/);
    if (index) {
      const bad = JSON.parse(backup);
      bad.workspace.drive.entries[0].manProfiles[0].resolvedDelay = 999;
      assert.equal(mergePlaybookBackup(bad, empty), null);
    }
    const [call] = readCallLibrary([{ kind: "matchup", id: "call", name: "Four verticals", play }]);
    assert.equal(simulate(call.play).coverageVersion, 18);
  }
  const groups = [];
  const handlers = { running: () => true, onProgress() {}, onGroup(i, reps) { groups[i] = reps; } };
  await executeAnalysis({ setups, replays, seeds: [27, 0, 27] }, handlers);
  for (const [i, [a, b, c]] of groups.entries()) {
    assert.deepEqual(a, c);
    assert.deepEqual(a.result, results[i]);
    assert.deepEqual(b.result, simulate(setups[i], { ...replays[i], seed: 0 }).result);
  }
  await assert.rejects(executeAnalysis({ setups, replays: [], seeds: [27] }, handlers), /requires a replay/);
});

test("26 · a worker comparison must use the profile even when it changes the QB window", async () => {
  const play = setup("right");
  const normal = simulate(play, { seed: 27 });
  const fast = run(play, 27, { speedFactor: 1.15 }).film;
  assert.notEqual(normal.pass.start, fast.pass.start);
  const summaries = [];
  await executeAnalysis({ setups: [play, play], replays: [normal.replay, fast.replay], seeds: [27] }, {
    running: () => true, onProgress() {}, onGroup(i, [summary]) { summaries[i] = summary; }
  });
  for (const [i, film] of [normal, fast].entries()) {
    assert.equal(summaries[i].pass.start, film.pass.start);
    assert.deepEqual(summaries[i].result, film.result);
  }
});
