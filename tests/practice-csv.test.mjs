import assert from "node:assert/strict";
import test from "node:test";
import { parseScoutChart, planChoices } from "../dist/game-plan.js";
import { mergePlaybookBackup, serializePlaybookBackup } from "../dist/playbook-backup.js";
import { PRACTICE_LIMIT, importPractice, linkPracticeRep, makePracticeRep, makeScript, serializePractice, setupPracticeRep } from "../dist/practice.js";
import {
  PRACTICE_CSV_TEMPLATE, practiceImportChoices, practiceImportFields, practiceImportMatchKey, readPracticeCSV, reviewPracticeRep
} from "../dist/practice-import.js";
import { createPlay, simulate } from "../dist/simulation.js";

const choices = practiceImportChoices(createPlay(), []);
const fromCSV = (source, selection = {}) => {
  const { rows, columns } = readPracticeCSV(source);
  return rows.map(row => reviewPracticeRep(practiceImportFields(row, columns), selection, choices));
};

test("CSV import keeps physical line numbers, multiline cues, leading zeros and deliberate repeats", () => {
  const { rows, columns } = readPracticeCSV('\uFEFFPlay,Ball on,Notes,QB code\r\n'
    + 'Cobra,Own 35,"Read the Mike,\r\nthen call ""swap"".",07\r\nCobra,Opp 35,,07\r\n');
  assert.deepEqual(rows.map(row => row.line), [2, 4]);
  const [first, second] = rows.map(row => reviewPracticeRep(practiceImportFields(row, columns), {}, choices).rep);
  assert.equal(first.title, second.title);
  assert.equal(first.ballOn, 35);
  assert.equal(second.ballOn, 65);
  assert.equal(first.cue, 'Read the Mike,\r\nthen call "swap".');
  assert.equal(first.details.wristband, "07");
  assert.equal(second.play, null);
  assert.equal(fromCSV("Call\nCheck motion,,,\n")[0].rep.title, "Check motion");
});

test("nonstandard and duplicate columns require a coach's mapping", () => {
  const { rows, columns } = readPracticeCSV("Team period,Call,Play\nRed zone,Wrong header,Coach label\n");
  assert.equal(columns.title, "");
  assert.match(reviewPracticeRep(practiceImportFields(rows[0], columns), {}, choices).errors.join(" "), /call name/);
  const { rep, errors } = reviewPracticeRep(practiceImportFields(rows[0], { ...columns, title: "2", period: "0" }), {}, choices);
  assert.deepEqual(errors, []);
  assert.equal(rep.title, "Coach label");
  assert.equal(rep.details.period, "Red zone");
  assert.equal(rep.down, null);
});

test("the CSV template links a named matchup and preserves an unlinked call for printing", () => {
  const [{ rep: linked }, { rep: printable }] = fromCSV(PRACTICE_CSV_TEMPLATE);
  assert.equal(linked.play.offenseCall, "tripsRVerts");
  assert.equal(linked.play.defenseCall, "poach");
  assert.equal(linked.details.repetitions, 2);
  assert.equal(printable.play, null);
  assert.equal(printable.toGo, null);
  const script = makeScript("Team period");
  const setup = setupPracticeRep(script, linked);
  assert.equal(setup.hash, "left");
  assert.equal(setup.ballOn, 35);
  assert.ok(simulate(setup, { seed: 27 }).frames.length > 1);
  assert.equal(setupPracticeRep(script, printable), null);
});

test("ambiguous calls stay printable and a saved matchup can supply the missing situation", () => {
  const savedPlay = createPlay("tripsLVerts", "poach");
  Object.assign(savedPlay, { ballOn: 78, down: 3, toGo: 8 });
  const catalog = practiceImportChoices(createPlay(), [{ id: "cobra", kind: "matchup", name: "Cobra", play: savedPlay }]);
  const ambiguous = reviewPracticeRep({ title: "Trips Four Verticals", opponent: "Trips Poach · Solo" }, {}, catalog);
  assert.equal(ambiguous.rep.play, null);
  const linked = reviewPracticeRep({ title: "Cobra revisit", wristband: "01", hash: "right" }, { matchup: "book:cobra" }, catalog).rep;
  assert.equal(linked.title, "Cobra revisit");
  assert.equal(linked.play.offenseCall, "tripsLVerts");
  assert.equal(linked.ballOn, 78);
  assert.equal(linked.down, 3);
  assert.equal(linked.hash, "right");
  assert.equal(reviewPracticeRep({ title: "Cobra" }, { matchup: "text" }, catalog).rep.play, null);
});

test("a default defense fills blank looks while keeping explicit defenses and unresolved names", () => {
  const call = { title: "Trips Four Verticals", formation: "Gun Trips Right", hash: "left", ballOn: "Own 35" };
  const review = (fields, selection = {}) => reviewPracticeRep(fields, selection, choices, "stock:cover3");
  const automatic = review(call);
  assert.equal(automatic.rep.play.defenseCall, "cover3");
  assert.equal(automatic.rep.play.offenseCall, "tripsRVerts");
  assert.equal(automatic.rep.hash, "left");
  assert.deepEqual(automatic.link, { matchup: "", offense: "stock:tripsRVerts", defense: "stock:cover3" });
  assert.equal(review({ ...call, opponent: "stock:poach" }).rep.play.defenseCall, "poach");
  assert.equal(review(call, { defense: "stock:cover2" }).rep.play.defenseCall, "cover2");
  assert.equal(review({ ...call, opponent: "Staff-only look" }).rep.play, null);
  assert.equal(review({ title: call.title }).rep.play, null);
  assert.equal(review(call, { matchup: "text" }).rep.play, null);
});

test("saved defaults carry drawn jobs and a named saved matchup still takes priority", () => {
  const savedDefense = createPlay("mesh", "cover1");
  savedDefense.customDefense = true;
  savedDefense.defense.find(player => player.id === "FS").path = [[1, 16]];
  const savedMatchup = createPlay("duo", "quarters");
  const catalog = practiceImportChoices(createPlay(), [
    { id: "tuesday-front", kind: "defense", name: "Tuesday front", play: savedDefense },
    { id: "pair", kind: "matchup", name: "Duo review", play: savedMatchup }
  ]);
  const first = reviewPracticeRep({ title: "Mesh" }, {}, catalog, "book:tuesday-front");
  assert.deepEqual(first.rep.play.defense.find(player => player.id === "FS").path, [[1, 16]]);
  assert.equal(first.link.defense, "book:tuesday-front");
  const second = reviewPracticeRep({ title: "Duo review" }, {}, catalog, "book:tuesday-front");
  assert.deepEqual(second.rep.play, savedMatchup);
  assert.equal(second.link.matchup, "book:pair");
});

test("repeated source calls can share the chosen link and keep their own situations, cues and codes", () => {
  const first = { title: "90 Cross", formation: "Gun Doubles", ballOn: "Own 36", wristband: "07" };
  const second = { title: " 90  cross ", formation: " gun doubles ", ballOn: "Opp 34", down: "3", toGo: "5",
    hash: "right", wristband: "08", repetitions: "2", cue: "Work the crosser." };
  assert.equal(practiceImportMatchKey(first), practiceImportMatchKey(second));
  assert.notEqual(practiceImportMatchKey(first), practiceImportMatchKey({ ...first, formation: "Gun Trips Right" }));
  assert.notEqual(practiceImportMatchKey(first), practiceImportMatchKey({ ...first, opponent: "Cover 2" }));
  const chosen = reviewPracticeRep(first, { offense: "stock:mesh" }, choices, "stock:cover3");
  const { rep } = reviewPracticeRep(second, chosen.link, choices, "stock:quarters");
  assert.equal(rep.play.offenseCall, "mesh");
  assert.equal(rep.play.defenseCall, "cover3");
  assert.equal(rep.title, "90  cross");
  assert.deepEqual([rep.ballOn, rep.down, rep.toGo, rep.hash], [66, 3, 5, "right"]);
  assert.equal(rep.details.wristband, "08");
  assert.equal(rep.details.repetitions, 2);
  assert.equal(rep.cue, "Work the crosser.");
});

test("bad fields and structural errors have actionable diagnostics", () => {
  const [{ errors }] = fromCSV("Call,Down,Distance,Ball spot,Hash,Rep count\nCobra,5,10,Opp 3,Turf,1.5\n");
  assert.match(errors.join(" "), /down from 1 through 4.*before the goal line.*for the hash.*whole rep count/);
  assert.throws(() => readPracticeCSV('Call,Cue\nCobra,"unclosed'), /Line 2.*quoted field/);
  assert.throws(() => readPracticeCSV("Call\nCobra,too many cells\n"), /Line 2.*more cells/);
  assert.throws(() => readPracticeCSV("Call\n" + "Cobra\n".repeat(PRACTICE_LIMIT + 1)), /holds 64 reps/);
});

test("reviewed printable rows survive practice exports and backup, and can link later", () => {
  const [{ rep }] = fromCSV("Call,Period,Wristband code,Ball spot\nCobra,Red zone,01,Opp 3\n");
  const script = makeScript("Friday");
  script.reps.push({ ...rep, id: "row-1" });
  const pack = JSON.parse(serializePractice(script));
  assert.equal(pack.version, 2);
  const imported = importPractice(pack).reps[0];
  assert.equal(imported.play, null);
  assert.equal(imported.details.wristband, "01");
  assert.equal(imported.ballOn, 97);
  const linked = linkPracticeRep(imported, createPlay("duo", "cover3"));
  assert.equal(linked.toGo, 3);
  assert.equal(linked.details.period, "Red zone");
  const backup = JSON.parse(serializePlaybookBackup({ calls: [], scripts: [script], plans: [] }));
  assert.deepEqual(mergePlaybookBackup(backup, { calls: [], scripts: [], plans: [] }).library.scripts, [script]);

  const legacy = makeScript("Legacy setup");
  legacy.reps.push(makePracticeRep(createPlay("duo", "cover3")));
  const original = JSON.parse(serializePractice(legacy));
  assert.equal(original.version, 1);
  assert.deepEqual(importPractice(original).reps[0].play, legacy.reps[0].play);
});

test("Game Plan still combines identical scouting CSV looks", () => {
  const catalog = planChoices(createPlay(), []);
  const [look] = parseScoutChart("Offense,Down,To go,Ball on,Hash,Snaps\r\nstock:mesh,3,5,Opp 35,r,2\r\nmesh,3,5,65,Right,4\r\n", catalog.offenses);
  assert.equal(look.offense, "stock:mesh");
  assert.equal(look.ballOn, 65);
  assert.equal(look.snaps, 6);
});
