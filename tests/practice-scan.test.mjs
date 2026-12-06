import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { practiceDocumentTable } from "../dist/practice-document-table.js";
import { practiceImportChoices, practiceImportFields, reviewPracticeRep } from "../dist/practice-import.js";
import { readPracticePDF } from "../dist/practice-pdf.js";
import { scannedPracticePage } from "../dist/practice-scan-text.js";
import { createPlay } from "../dist/simulation.js";

const word = (text, x, y, width, height = 24, confidence = 95) =>
  [5, 1, 1, 1, 1, 1, x, y, width, height, confidence, text].join("\t");

const headers = [
  word("Call", 64, 270, 58), word("Formation", 415, 270, 157), word("Look", 721, 270, 76),
  word("Down", 938, 270, 86), word("Distance", 1053, 270, 134), word("Ball", 1212, 270, 56),
  word("spot", 1281, 271, 68, 28), word("Hash", 1399, 270, 77), word("QB", 1513, 271, 47, 29),
  word("code", 1572, 270, 74), word("Coaching", 1664, 270, 140, 31), word("cue", 1823, 278, 51, 18)
];

const calls = [
  word("Check", 163, 345, 88), word("Cobra", 65, 345, 85), word("2", 936, 346, 18),
  word("4", 1052, 347, 18), word("Opp", 1213, 346, 56, 29), word("12", 1280, 346, 31),
  word("008", 1512, 345, 44), word("Read", 1667, 345, 72), word("edge.", 1750, 345, 68, 30, 62)
];
const pageNumber = [word("Page", 1610, 482, 70), word("2", 1690, 482, 18),
  word("of", 1720, 482, 29), word("3", 1760, 482, 18)];
const scan = (number = 1) => scannedPracticePage([...calls, ...pageNumber, ...headers].join("\n"), number, 600);

test("scan geometry keeps leading zeros and separates tight multiword headings", () => {
  const table = practiceDocumentTable([scan()]);
  assert.deepEqual(table.headers, ["Call", "Formation", "Look", "Down", "Distance", "Ball spot", "Hash", "QB code", "Coaching cue"]);
  assert.equal(table.rows.length, 1);
  const [row] = table.rows;
  assert.deepEqual([row.page, row.line, row.needsCheck], [1, 1, true]);
  const fields = practiceImportFields(row, table.columns);
  assert.equal(fields.title, "Cobra Check");
  assert.equal(fields.formation, "");
  assert.equal(fields.hash, "");
  assert.equal(fields.wristband, "008");
  assert.equal(fields.cue, "Read edge.");
  const { rep, errors } = reviewPracticeRep(fields, {}, practiceImportChoices(createPlay(), []));
  assert.deepEqual(errors, []);
  assert.equal(rep.ballOn, 88);
  assert.equal(rep.details.wristband, "008");
});

test("a mixed PDF scans the image page and preserves subsequent selectable calls", async () => {
  const data = await readFile(new URL("fixtures/practice-scanned.pdf", import.meta.url));
  const pages = [];
  const table = await readPracticePDF(data, undefined, async (page, count) => {
    pages.push([page.pageNumber, count]);
    return scan(page.pageNumber);
  });
  assert.deepEqual(pages, [[2, 3]]);
  assert.deepEqual(table.skippedPages, [1]);
  assert.deepEqual(table.rows.map(row => [row.page, row.fields[0], Boolean(row.scanned), row.fields[7]]),
    [[2, "Cobra Check", true, "008"], [3, "Sweep", false, "03"]]);
});

test("an empty scan gives a recovery message and produces no practice rows", () => {
  assert.throws(() => practiceDocumentTable([scannedPracticePage("", 1, 600)]), /No printed text was detected/);
});
