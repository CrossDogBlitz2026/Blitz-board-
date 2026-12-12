import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import test from "node:test";
import { EDGE_EXAMPLES, EDGE_LIMIT, edgeLabel, readEdgeLibrary, readEdgeProfile, previewEdge, installEdge, manualEdge } from "../dist/edge-profile.js";
import { createPlay, simulate, stockDefense } from "../dist/simulation.js";
import { runFitPlan } from "../dist/run-fits.js";
import { runLabCases } from "../dist/run-lab.js";
import { bookMatchup, readCallLibrary } from "../dist/call-library.js";
import { importPractice, serializePractice, setupPracticeRep } from "../dist/practice.js";
import { applyDriveSnap, driveReplayOptions, newDrive } from "../dist/situation.js";
import { mergePlaybookBackup, serializePlaybookBackup } from "../dist/playbook-backup.js";
import { executeAnalysis } from "../dist/analysis-jobs.js";
import { captureInstallFilm, renderStaffInstall } from "../dist/staff-install.js";

const load = name => JSON.parse(readFileSync(new URL("../docs/examples/" + name + ".json", import.meta.url)));
const script = importPractice(load("run-edge-review"));
const [a, b, c, d, e, f] = script.reps;
const [box, spill, scrape] = EDGE_EXAMPLES;
const install = (play, profile) => installEdge(play, profile, { replace: true });
const before = rep => manualEdge(rep.play, rep.play.runEdge);
const empty = { calls: [], scripts: [], plans: [] };
const text = film => film.runFit.notes.map(event => event.text).join("\n");
const call = (play, kind = "defense") => ({ kind, play, name: "Scout", id: "test" });
const digest = film => createHash("sha256").update(JSON.stringify(film)).digest("hex");

test("01–04, 34 · profile-free seed 27 films from 82696c0 and six installed pins agree in full", () => {
  const expected = [
    "e8981ace37ad4fd4b88b8bebcbb78eb0ad884a90b27439e0d8df301ff721d7fb",
    "ee9d98a251a2bbe1fb5aeeeff44e8d850b123f895067e11554bbfafcde72d2e9",
    "5eec53332de85a6f3ce3ced231a120385b0b659bd4323dacf4c01db83af8d202",
    "86d8326655ad529a4ef8f3c8b20e2186ae51cb4b0a52042d2e748da1a4c616cf",
    "3de61d5d5d4a77301b24aea29fba0d1fc2fb63230387475ff57ed80ec157ae4e"
  ];
  expected.push(expected[0]);
  assert.equal(script.reps.length, 6);
  for (const [i, rep] of script.reps.entries()) {
    const manual = before(rep);
    const film = simulate(manual, rep.replay);
    assert.equal(digest(film), expected[i]);
    assert.deepEqual(simulate(setupPracticeRep(script, rep), rep.replay), film);
  }
});

for (const [side, offset] of [["left", 0], ["right", 1]]) {
  test("02–04, 14, 31 · manual and installed rules, read give and keep on the " + side + " HS hash", () => {
    const counter = load("counter-spill-coach-review").script.reps[offset * 2].play;
    const [keep, give] = load("read-option-scrape-coach-review").script.reps.slice(offset * 3).map(rep => rep.play);
    for (const [setup, profile] of [[counter, box], [counter, spill], [keep, scrape], [give, scrape]]) {
      const play = install(setup, profile);
      const manual = { ...setup, runEdge: profile.policy };
      assert.deepEqual([play.hashProfile, play.hash], ["hs", side]);
      const plan = runFitPlan(play, { readID: setup === counter ? undefined : "RE" });
      if (profile === scrape) {
        assert.equal(plan.jobs.get("RE").role, "dive");
        assert.equal(plan.jobs.get("MIKE").exchange, "RE");
        assert.match(text(simulate(play, { seed: 27 })), setup === give ? /Handoff to RB.*Mike holds/ : /QB kept it.*Mike scrapes/);
      }
      for (const seed of [0, 27]) assert.deepEqual(simulate(play, { seed }), simulate(manual, { seed }));
    }
  });
}

test("05–08, 16 · discard preview, require replacement even for implicit Box, detach on manual change", () => {
  const pin = structuredClone(a);
  const play = before(pin);
  delete play.runEdge;
  const original = structuredClone(play);
  const diff = previewEdge(play, spill);
  assert.deepEqual([diff.current, diff.proposed], ["box", "spill"]);
  assert.ok(diff.changes.includes("RE · Right force → Spill puller"));
  assert.throws(() => installEdge(play, spill), /Confirm/);
  assert.throws(() => installEdge(pin.play, box), /Confirm/);
  assert.deepEqual(pin, a);
  assert.deepEqual(play, original);
  const next = install(play, spill);
  assert.deepEqual(next, { ...original, runEdge: "spill", edgeProfile: spill });
  assert.deepEqual(manualEdge(next, "box"), { ...original, runEdge: "box" });
  assert.ok(previewEdge(play, scrape).warnings.some(w => w.includes("No exchange")));
});

test("09–11, 15 · keep fixed/drawn rush, gap, force, man, green dog and deliberately vacant gaps", () => {
  const setup = createPlay("verts", "cover1");
  Object.assign(setup.defense[0], { fixedAlignment: true, rushGapOverride: true, gap: "bLeft", path: [[3, 1]], runRole: "gap", runGap: "aLeft" });
  setup.defense.find(p => p.id === "WILL").greenDog = true;
  const prior = structuredClone(setup);
  const play = install(setup, spill);
  const report = previewEdge(setup, spill).preserved.join(" ");
  assert.match(report, /fixed, rush gap bLeft, path/);
  assert.match(report, /WILL man on RB, green dog/);
  assert.deepEqual(play, { ...prior, runEdge: "spill", edgeProfile: spill });
  assert.equal(runFitPlan(play).jobs.get("LE").gap, "aLeft");
  assert.equal(runFitPlan(play).jobs.get("WILL").role, "back");
  assert.deepEqual(simulate(play), simulate({ ...prior, runEdge: "spill" }));
  const open = structuredClone(before(a));
  for (const p of open.defense) p.runRole = "deep";
  assert.match(previewEdge(open, spill).warnings.join(" "), /Unassigned gaps.*No force/);
  assert.equal(runFitPlan(install(open, spill)).uncovered.length, 6);
});

test("09, 12–14, 35 · policy changes actual leverage, mesh and replacement, explicit force still boxes", () => {
  const film = rep => simulate(rep.play, rep.replay);
  const roles = runFitPlan(b.play).jobs;
  assert.deepEqual(["RE", "RCB", "SS"].map(id => roles.get(id).role), ["spill", "force", "alley"]);
  assert.equal(runFitPlan(e.play).jobs.get("RE").role, "force");
  assert.deepEqual(install(before(a), spill), b.play);
  assert.match(text(film(a)), /Right end boxes the kick-out/);
  assert.match(text(film(b)), /Right end wrong-arms the kick-out/);
  assert.match(text(film(b)), /SS replaces on force/);
  assert.notEqual(digest(film(b).frames), digest(film(a).frames));
  assert.match(text(film(c)), /RB has the ball.*held width/);
  assert.match(text(film(d)), /QB kept it.*Mike scrapes/);
  assert.match(text(film(e)), /Right end boxes the kick-out/);
});

test("17–20, 30 · stable identity, detached revisions and equal mechanics after rename, reorder or deletion", () => {
  const first = { ...f.play.edgeProfile };
  const second = { ...first, id: "edge-other" };
  const library = readEdgeLibrary([second, first]);
  const play = install(before(a), first);
  const rep = structuredClone({ ...f, play });
  const saved = readCallLibrary([call(play)])[0];
  const film = simulate(play, f.replay);
  assert.ok(Object.isFrozen(play.edgeProfile));
  assert.notEqual(library[0].id, library[1].id);
  Object.assign(first, e.play.edgeProfile);
  assert.notDeepEqual(first, play.edgeProfile);
  for (const profile of [...library.reverse(), { ...second, revision: "3", name: "Rename & repeat" }]) {
    assert.deepEqual(simulate(install(before(a), profile), f.replay), film);
  }
  library.length = 0;
  assert.deepEqual(saved.play.edgeProfile, f.play.edgeProfile);
  assert.deepEqual(simulate(rep.play, rep.replay), film);
});

test("21–23 · provenance follows the defensive side only, never a Run Lab alternate", () => {
  const editor = createPlay("mesh", "cover1");
  const next = bookMatchup(editor, call(b.play));
  assert.deepEqual(next.edgeProfile, spill);
  assert.equal(next.offenseCall, "mesh");
  const offense = bookMatchup(next, call(d.play, "offense"));
  assert.deepEqual(offense.edgeProfile, spill);
  assert.equal(offense.runEdge, "spill");
  assert.equal(offense.offenseCall, "read");
  for (const other of [bookMatchup(next, call(editor)), stockDefense(next, "quarters"),
    runLabCases(b.play, "current", "overBox")[0].alternative]) assert.ok(!Object.hasOwn(other, "edgeProfile"));
});

test("24–25, 32–33 · practice, drive, backup, staff film, headless, diagnostics and worker summaries agree", async () => {
  const alias = readEdgeProfile({ ...spill, id: "edge-staff", name: 'Sam & "Will"' });
  const html = renderStaffInstall(script, [{ title: "Spill", assignments: [], matchup: edgeLabel(alias), meta: "" }]);
  assert.match(html, /Sam &amp; &quot;Will&quot; · rev 1 · Spill/);
  const imported = importPractice(JSON.parse(serializePractice(script)));
  const setups = [], expected = [];
  for (const rep of imported.reps) {
    const play = setupPracticeRep(imported, rep);
    const film = simulate(play, rep.replay);
    const { drive } = applyDriveSnap(newDrive(play), play, film.result, film.replay);
    const library = { calls: [call(play)], scripts: [imported], plans: [], edgeProfiles: [e.play.edgeProfile] };
    const raw = JSON.parse(serializePlaybookBackup(library, { draft: play, drive, grid: .5 }));
    const restored = mergePlaybookBackup(raw, empty);
    assert.deepEqual(restored.library.edgeProfiles, library.edgeProfiles);
    assert.deepEqual(restored.library.calls[0].play.edgeProfile, play.edgeProfile);
    assert.deepEqual(restored.workspace.draft.edgeProfile, play.edgeProfile);
    const [entry] = restored.workspace.drive.entries;
    assert.deepEqual(entry.setup.edgeProfile, play.edgeProfile);
    assert.deepEqual(simulate(entry.setup, driveReplayOptions(entry)), film);
    const headless = simulate(play, { ...rep.replay, recordFrames: false });
    assert.deepEqual(headless.result, film.result);
    assert.deepEqual(headless.runFit, film.runFit);
    assert.deepEqual(captureInstallFilm(play, film), captureInstallFilm(before(rep), simulate(before(rep), rep.replay)));
    const options = { ...rep.replay, runFitVersion: 12 };
    let samples = 0;
    const observed = simulate(play, { ...options, onPursuit() { samples++; } });
    assert.deepEqual(observed, simulate(play, options));
    assert.deepEqual(observed, simulate(before(rep), options));
    if (rep.title === b.title) assert.ok(samples > 0);
    setups.push(play);
    expected.push(film.result);
  }
  const groups = [];
  await executeAnalysis({ setups, seeds: [27], replays: imported.reps.map(r => r.replay) }, {
    running: () => true, onProgress() {}, onGroup(i, reps) { groups[i] = reps[0].result; }
  });
  assert.deepEqual(groups, expected);
});

test("26–29 · malformed profiles and conflicting pins fail closed before simulation, save or restore", () => {
  for (const change of [{ schema: 2 }, { policy: "constructor" }, { policy: "auto" }, { side: "offense" },
    { scope: "coverage" }, { revision: 0 }, { id: "__proto__" }, { name: " " }, { note: "x".repeat(161) },
    { name: "<script>" }, { note: "<img onerror=alert(1)>" }, { name: "a\nb" }, { constructor: {} },
    { action: "run()" }, JSON.parse('{"__proto__":{}}')]) {
    const invalid = { ...box, ...change };
    assert.equal(readEdgeProfile(invalid), null);
    assert.throws(() => install(a.play, invalid), /Invalid/);
  }
  assert.equal(readEdgeProfile(Object.create(box)), null);
  assert.equal(readEdgeProfile(Object.defineProperty({ ...box }, "name", { get() { throw Error(); } })), null);
  for (const bad of [null, { ...box, schema: 9 }, spill]) {
    const raw = load("run-edge-review");
    const play = raw.script.reps[0].play;
    play.edgeProfile = bad;
    assert.equal(importPractice(raw), null);
    assert.deepEqual(readCallLibrary([call(play)]), []);
    assert.throws(() => simulate(play), /Invalid/);
    assert.equal(mergePlaybookBackup(JSON.parse(serializePlaybookBackup({ ...empty, calls: [call(play)] })), empty), null);
  }
});

test("36 · library caps, reserved IDs, deduplication and collision-safe restore", () => {
  const profiles = Array.from({ length: EDGE_LIMIT }, (_, i) =>
    ({ ...box, id: "edge-local-" + i, note: "a".repeat(160), name: "b".repeat(40) }));
  assert.equal(readEdgeLibrary(profiles).length, 32);
  assert.ok(Buffer.byteLength(JSON.stringify(profiles)) < 12000);
  for (const raw of [[box], [...profiles, f.play.edgeProfile], [profiles[0], profiles[0]]]) assert.equal(readEdgeLibrary(raw), null);
  const backup = JSON.parse(serializePlaybookBackup({ ...empty, edgeProfiles: profiles }));
  assert.equal(mergePlaybookBackup(backup, { ...empty, edgeProfiles: [f.play.edgeProfile] }), null);
  assert.equal(mergePlaybookBackup(backup, { ...empty, edgeProfiles: profiles }).added, 0);
});

test("31 · reflected HS positions and mirrored rush lanes reverse edge leverage without changing jobs", () => {
  const left = before(a);
  const right = structuredClone(left);
  right.hash = "right";
  for (const player of [...right.offense, ...right.defense]) {
    player.x *= -1;
    // Line geometry uses the tactical left/right slots, even on a reflected formation.
    player.id = ({ LT: "RT", RT: "LT", LG: "RG", RG: "LG" })[player.id] ?? player.id;
    for (const point of player.path) point[0] *= -1;
    if (player.gap) player.gap = player.gap.replace(/Left|Right/, side => side === "Left" ? "Right" : "Left");
  }
  for (const profile of [box, spill]) {
    const [original, reflected] = [left, right].map(setup => runFitPlan(install(setup, profile), { prepared: true }));
    for (const id of ["LE", "RE"]) {
      const edge = original.jobs.get(id);
      const mirrored = reflected.jobs.get(id);
      assert.equal(edge.role, profile === box ? "force" : "spill");
      assert.equal(mirrored.role, edge.role);
      assert.equal(mirrored.side, -edge.side);
    }
  }
});

test("34 · preserve older and experimental coverage, pursuit and strict QB pins with equivalent edge metadata", () => {
  for (const name of ["man-observation-review", "man-profile-review", "strict-qb-review", "pursuit-motion-review", "rip-hook-review"]) {
    const raw = load(name);
    const control = importPractice(raw);
    for (const rep of raw.script.reps) {
      const policy = rep.play.runEdge ?? "box";
      rep.play = install(rep.play, EDGE_EXAMPLES.find(p => p.policy === policy));
    }
    const imported = importPractice(raw);
    for (const [i, rep] of imported.reps.entries()) {
      const prior = control.reps[i];
      assert.deepEqual(rep.replay, prior.replay);
      assert.deepEqual(simulate(rep.play, rep.replay), simulate(prior.play, prior.replay));
    }
  }
});
