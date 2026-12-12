import { positionedLines } from "./practice-document-table.js?rev=79";

export function scannedPracticePage(tsv, number, height) {
  const parts = [];
  for (const line of tsv.split(/\r?\n/)) {
    const [level, , , , , , left, top, width, wordHeight, certainty, value] = line.split("\t");
    if (level !== "5" || !value?.trim()) continue;
    const [x, y, length, size, confidence] = [left, top, width, wordHeight, certainty].map(Number);
    if (![x, y, length, size, confidence].every(Number.isFinite) || length <= 0 || size <= 0) continue;
    parts.push({ text: value.trim(), x, y: y + size / 2, end: x + length, size, confidence, leadingSpace: true });
  }
  return { number, height, scanned: true, lines: positionedLines(parts, true) };
}
