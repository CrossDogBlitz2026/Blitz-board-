import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import test from "node:test";
import { mergePlaybookBackup, serializePlaybookBackup } from "../dist/playbook-backup.js";
import { planPracticeDefense, practiceCopyPeriods } from "../dist/practice-copy.js";
import {
  duplicatePracticeScript, importPractice, makePracticeRep, makeScript, practiceReplay, serializePractice, setupPracticeRep
} from "../dist/practice.js";
import { createPlay, DEFENSIVE_CALLS, simulate } from "../dist/simulation.js";
import { applyHash } from "../dist/situation.js";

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

test("a weekly copy can change one practice period on both hashes without changing the offense", () => {
  const source = makeScript("Week 6");
  for (const [hash, offense, period] of [["left", "tripsRVerts", "Team pass"], ["right", "tripsLVerts", "team  pass"]]) {
    const play = createPlay(offense, "cover3");
    applyHash(play, hash, "hs");
    const slot = play.offense.find(player => player.id === "H");
    slot.path = [[slot.x, 10], [slot.x + 2, 18]];
    Object.assign(play, { customOffense: true, protection: "left", qbProgression: ["Y", "H"], ballOn: 45, down: 3, toGo: 7 });
    const rep = makePracticeRep(play, "Four verticals", "Show the seam.", hash === "left" ? practiceReplay(27) : null);
    source.reps.push({ ...rep, details: { period, repetitions: 2, wristband: "07", opponent: "Week 6 shell" } });
  }
  source.reps.push(weeklyScript().reps[0], { ...printable, details: { ...printable.details, period: "Team pass" } });
  const before = structuredClone(source);
  assert.deepEqual(practiceCopyPeriods(source), [["team pass", "Team pass"], ["team", "Team"]]);

  const choice = { id: "under34SamFire" };
  const plan = planPracticeDefense(source, choice, "team pass");
  assert.equal(plan.changes, 2);
  assert.equal(plan.releasedPins, 1);
  const copy = duplicatePracticeScript({ ...source, reps: plan.reps }, "Week 7");
  for (const [index, rep] of copy.reps.slice(0, 2).entries()) {
    const original = source.reps[index];
    const old = setupPracticeRep(source, original);
    const updated = setupPracticeRep(copy, rep);
    assert.equal(updated.defenseCall, choice.id);
    assert.equal(updated.defensePackage, "odd34");
    assert.equal(updated.runFront, "oddUnder");
    assert.deepEqual(updated.offense, old.offense);
    assert.deepEqual([updated.hash, updated.ballOn, updated.down, updated.toGo], [old.hash, 45, 3, 7]);
    assert.equal(updated.protection, old.protection);
    assert.deepEqual(updated.qbProgression, old.qbProgression);
    assert.deepEqual(rep.details, { ...original.details, opponent: DEFENSIVE_CALLS[choice.id].name });
    assert.equal(rep.cue, original.cue);
    assert.equal(rep.replay, undefined);
  }
  assert.deepEqual(copy.reps[2].replay, source.reps[2].replay);
  assert.deepEqual(copy.reps[2].play, source.reps[2].play);
  assert.equal(copy.reps[3].play, null);
  assert.deepEqual(copy.reps[3].details, source.reps[3].details);
  assert.deepEqual(source, before);
  assert.ok(importPractice(JSON.parse(serializePractice(copy))));
});

test("an identical stock defense keeps its replay pin even when player properties are reordered", () => {
  const script = makeScript("Reuse Cover 3");
  const play = createPlay("mesh", "cover3");
  applyHash(play, "right", "hs");
  play.defense = play.defense.map(player => Object.fromEntries(Object.entries(player).reverse()));
  const rep = makePracticeRep(play, "Mesh", "", practiceReplay(5));
  script.reps.push(rep);
  const plan = planPracticeDefense(script, { id: "cover3" });
  assert.deepEqual(plan, { reps: [rep], changes: 0, releasedPins: 0 });
});

test("a saved scout defense brings its drawn assignments into every linked rep", () => {
  const source = weeklyScript();
  const saved = createPlay("duo", "cover1");
  const safety = saved.defense.find(defender => defender.id === "FS");
  safety.path = [[8, 19]];
  safety.fixedAlignment = true;
  saved.customDefense = true;
  const choice = { entry: { id: "scout-front", name: "Friday press", kind: "defense", play: saved } };
  const plan = planPracticeDefense(source, choice);
  assert.equal(plan.changes, 2);
  assert.equal(plan.releasedPins, 1);
  assert.equal(plan.reps[1], source.reps[1]);
  for (const rep of plan.reps.filter(rep => rep.play)) {
    assert.equal(rep.play.defenseLabel.name, "Friday press");
    assert.equal(rep.play.defenseCall, "cover1");
    assert.ok(rep.play.defense.find(defender => defender.id === "FS").fixedAlignment);
    assert.equal(rep.play.defense.find(defender => defender.id === "FS").path[0][1], 19);
  }
  assert.deepEqual(safety.path, [[8, 19]]);
});
