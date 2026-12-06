import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { practiceImportChoices, practiceImportFields, readPracticeCSV, reviewPracticeRep } from "../dist/practice-import.js";
import { importPractice, makeScript, serializePractice } from "../dist/practice.js";
import { readPracticeWorkbook } from "../dist/practice-xlsx.js";
import { createPlay } from "../dist/simulation.js";

const fixture = readFileSync(new URL("fixtures/practice-script.xlsx", import.meta.url));
const choices = practiceImportChoices(createPlay(), []);

test("worksheets can be selected even when the first sheet is a cover page", () => {
  const workbook = readPracticeWorkbook(fixture);
  assert.deepEqual(workbook.names, ["Overview", "Team reps", "Walk-through", "Over limit"]);
  assert.throws(() => workbook.readSheet("Overview"), /header row and at least one practice rep/);
  assert.throws(() => workbook.readSheet("Over limit"), /holds 64 reps/);
  assert.throws(() => workbook.readSheet("Missing"), /Choose a worksheet/);
  const walkthrough = workbook.readSheet("Walk-through");
  assert.deepEqual(walkthrough.rows.map(row => row.line), [2, 3]);
  assert.deepEqual(walkthrough.rows.map(row => row.fields[0]), ["Check motion", "Check motion"]);
});

test("Excel uses the physical worksheet row and the displayed numeric and text codes", () => {
  const { rows, columns } = readPracticeWorkbook(fixture).readSheet("Team reps");
  assert.deepEqual(rows.map(row => row.line), [7, 9]);
  const [linked, printable] = rows.map(row => reviewPracticeRep(practiceImportFields(row, columns), {}, choices).rep);
  assert.equal(linked.play.offenseCall, "tripsRVerts");
  assert.equal(linked.play.defenseCall, "poach");
  assert.equal(linked.details.wristband, "07");
  assert.equal(linked.ballOn, 35);
  assert.equal(linked.cue, "Read the safety,\nthen reset.");
  assert.equal(printable.play, null);
  assert.equal(printable.details.wristband, "008");
  assert.equal(printable.ballOn, 65);

  const script = makeScript("Friday practice");
  script.reps = [{ ...linked, id: "linked" }, { ...printable, id: "printable" }];
  const imported = importPractice(JSON.parse(serializePractice(script)));
  assert.deepEqual(imported.reps.map(rep => rep.details.wristband), ["07", "008"]);
});

test("equivalent Excel and CSV rows enter the same review with the same fields", () => {
  const workbook = readPracticeWorkbook(fixture);
  const excel = workbook.readSheet("Team reps");
  const csv = readPracticeCSV(excel.headers.join(",") + "\n"
    + 'Trips Four Verticals,Team,Gun Trips Right,stock:poach,1,10,Own 35,Left,2,07,"Read the safety,\nthen reset."\n'
    + 'Cobra check,Walk-through,,Odd front,,,Opp 35,,1,008,Confirm the front.\n');
  const fields = table => table.rows.map(row => practiceImportFields(row, table.columns));
  assert.deepEqual(fields(excel), fields(csv));
});

test("unreadable workbook files report a format error instead of opening practice review", () => {
  assert.throws(() => readPracticeWorkbook(Buffer.from("Call\nCobra\n")), /Excel \.xlsx workbook/);
  assert.throws(() => readPracticeWorkbook(Uint8Array.of(0x50, 0x4b, 0x03, 0x04)), /could not be read/);
});
