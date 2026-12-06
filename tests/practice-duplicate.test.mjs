import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import test from "node:test";
import { mergePlaybookBackup, serializePlaybookBackup } from "../dist/playbook-backup.js";
import {
  duplicatePracticeScript, importPractice, makePracticeRep, makeScript, serializePractice, setupPracticeRep
} from "../dist/practice.js";
import { createPlay, simulate } from "../dist/simulation.js";

const legacy = JSON.parse(readFileSync(new URL("fixtures/v26-replays.json", import.meta.url), "utf8")).cases[0];
const printable = {
  id: "print-only", title: "Shell calls", cue: "Review the check.", play: null,
  ballOn: null, down: null, toGo: null, hash: null, details: { period: "Walkthrough", wristband: "07" }
};

function weeklyScript() {
  const pinned = makePracticeRep(legacy.setup, "Fourth-down check", "Show the hot read.", legacy.replay);
  pinned.details = { wristband: "19", period: "Team", repetitions: 4 };
  return { ...makeScript("Week 6 Install"), hashProfile: "nfl",
    reps: [pinned, printable, makePracticeRep(createPlay(), "Mesh refresher")] };
}

test("a practice script copy has independent rep IDs and retains exact historical film", () => {
  const source = weeklyScript();
  const copy = duplicatePracticeScript(source, "  Week 7 Install  ");
  assert.notEqual(copy.id, source.id);
  assert.equal(copy.name, "Week 7 Install");
  assert.equal(copy.hashProfile, source.hashProfile);
  const copyIDs = new Set(copy.reps.map(rep => rep.id));
  assert.equal(copyIDs.size, source.reps.length);
  assert.ok(source.reps.every(rep => !copyIDs.has(rep.id)));
  assert.deepEqual(copy.reps.map((rep, index) => ({ ...rep, id: source.reps[index].id })), source.reps);

  const pinned = copy.reps[0];
  const { frames, events, result, duration } = simulate(setupPracticeRep(copy, pinned), pinned.replay);
  assert.equal(createHash("sha256").update(JSON.stringify({ frames, events, result, duration })).digest("hex"), legacy.digest);

  pinned.details.wristband = "99";
  pinned.play.offense[0].path = [];
  pinned.replay.seed = 17;
  copy.reps[1].details.period = "Individual";
  assert.equal(source.reps[0].details.wristband, "19");
  assert.deepEqual(source.reps[0].play, legacy.setup);
  assert.equal(source.reps[0].replay.seed, legacy.replay.seed);
  assert.equal(source.reps[1].details.period, "Walkthrough");
});

test("original and copied installs survive backup restore as separate practice scripts", () => {
  const source = weeklyScript();
  const copy = duplicatePracticeScript(source, "Week 7 Install");
  const current = { calls: [], plans: [], scripts: [source] };
  const raw = JSON.parse(serializePlaybookBackup({ ...current, scripts: [source, copy] }));
  const restored = mergePlaybookBackup(raw, current);
  assert.equal(restored.additions.scripts, 1);
  assert.deepEqual(restored.library.scripts.map(script => script.id), [source.id, copy.id]);
  assert.deepEqual(restored.library.scripts[1].reps.map(rep => rep.id), copy.reps.map(rep => rep.id));

  const exported = JSON.parse(serializePractice(copy));
  assert.equal(exported.version, 2);
  const imported = importPractice(exported);
  assert.equal(imported.name, copy.name);
  assert.deepEqual(imported.reps[1].details, printable.details);
  assert.equal(imported.reps[1].play, null);
  assert.equal(imported.reps[0].replay.seed, legacy.replay.seed);
  assert.equal(imported.reps[0].replay.playVersion, legacy.replay.playVersion);
});
