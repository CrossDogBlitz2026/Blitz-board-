import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { practiceImportChoices, practiceImportFields, readPracticeCSV, reviewPracticeRep } from "../dist/practice-import.js";
import { readPracticePDF } from "../dist/practice-pdf.js";
import { createPlay } from "../dist/simulation.js";

const fixture = await readFile(new URL("fixtures/practice-script.pdf", import.meta.url));

test("PDF practice tables keep page order, repeated calls, empty cells, and displayed codes", async () => {
  const table = await readPracticePDF(fixture);
  assert.deepEqual(table.skippedPages, [1]);
  assert.deepEqual(table.rows.map(({ page, line }) => [page, line]), [[2, 1], [2, 2], [2, 3], [3, 1], [3, 2]]);
  const fields = table.rows.map(row => practiceImportFields(row, table.columns));
  assert.deepEqual(fields.map(rep => rep.title), ["Trips Four Verticals", "Cobra check", "Wrong distance", "Cobra check", "Wing Flood"]);
  assert.deepEqual(fields.map(rep => rep.wristband), ["07", "008", "09", "008", "12"]);
  assert.equal(fields[1].formation, "");
  assert.equal(fields[1].opponent, "Odd front");
  assert.equal(fields[1].down, "");
  assert.equal(fields[1].hash, "");
  assert.equal(fields[3].hash, "Right");
});

test("PDF and CSV table rows go through the same matchup and situation review", async () => {
  const { headers, rows, columns } = await readPracticePDF(fixture);
  const csv = readPracticeCSV(headers.join(",") + "\n"
    + 'Trips Four Verticals,Team,Gun Trips Right,stock:poach,1,10,Own 35,Left,2,07,"Read the safety, then reset."\n');
  const fields = practiceImportFields(rows[0], columns);
  assert.deepEqual(fields, practiceImportFields(csv.rows[0], csv.columns));
  const choices = practiceImportChoices(createPlay(), []);
  const linked = reviewPracticeRep(fields, {}, choices).rep;
  assert.equal(linked.play.offenseCall, "tripsRVerts");
  assert.equal(linked.play.defenseCall, "poach");
  assert.equal(linked.details.wristband, "07");
  assert.equal(reviewPracticeRep(practiceImportFields(rows[1], columns), {}, choices).rep.play, null);
  assert.deepEqual(reviewPracticeRep(practiceImportFields(rows[2], columns), {}, choices).errors,
    ["Use a distance that fits before the goal line."]);
});

test("image-only and unreadable PDFs give distinct recovery messages", async () => {
  const scan = await readFile(new URL("fixtures/practice-scan.pdf", import.meta.url));
  await assert.rejects(readPracticePDF(scan), /no selectable text/);
  await assert.rejects(readPracticePDF(Buffer.from("Call,Down\nFlood,1\n")), /Choose a PDF practice script/);
  await assert.rejects(readPracticePDF(Buffer.from("%PDF-1.7\n")), /could not be read/);
});

test("a canceled PDF read stops before returning an import", async () => {
  const controller = new AbortController();
  const parsing = readPracticePDF(fixture, controller.signal);
  controller.abort();
  await assert.rejects(parsing, { name: "AbortError" });
});
