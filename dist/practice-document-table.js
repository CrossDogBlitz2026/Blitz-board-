import { csvKey } from "./csv.js?rev=29";
import { PRACTICE_IMPORT_FIELDS, practiceImportColumns, practiceImportTable } from "./practice-import.js?rev=66";

const knownHeadings = new Set(PRACTICE_IMPORT_FIELDS.flatMap(([, name, aliases]) =>
  [csvKey(name), ...aliases.split(" ").filter(Boolean)]));

function gap(before, after) {
  return after.x - before.end;
}

function lineText(parts) {
  return parts.map((part, index) => {
    const before = parts[index - 1];
    const space = before && (before.trailingSpace || part.leadingSpace || gap(before, part) > part.size * .12);
    return (space ? " " : "") + part.text;
  }).join("");
}

export function positionedLines(parts, scanned = false) {
  const lines = [];
  for (const part of parts.sort((a, b) => a.y - b.y || a.x - b.x)) {
    const line = lines.at(-1);
    const first = line?.[0];
    const size = Math.min(part.size, first?.size ?? part.size);
    const tolerance = scanned ? Math.max(4, size * .56) : Math.min(2.5, size * .3);
    if (!first || part.y - first.y > tolerance) lines.push([part]);
    else line.push(part);
  }
  return lines.map(line => line.sort((a, b) => a.x - b.x));
}

function headerColumns(line, scanned) {
  const columns = [];
  for (const part of line) {
    const last = columns.at(-1);
    const before = last?.at(-1);
    if (!before) {
      columns.push([part]);
      continue;
    }
    const spacing = gap(before, part);
    const adjacent = spacing <= Math.min(before.size, part.size) * .65;
    // A full known label ends the cell unless the next word completes a longer known label.
    const complete = scanned && knownHeadings.has(csvKey(lineText(last)));
    const extendsLabel = scanned && spacing <= Math.max(before.size, part.size)
      && knownHeadings.has(csvKey(lineText([...last, part])));
    if (extendsLabel || adjacent && !complete) last.push(part);
    else columns.push([part]);
  }
  return columns.map(parts => ({ x: parts[0].x, size: parts[0].size, name: lineText(parts) }));
}

function findHeader(page, expected) {
  for (const [index, line] of page.lines.entries()) {
    const columns = headerColumns(line, page.scanned);
    const fields = columns.map(column => column.name);
    const keys = fields.map(csvKey);
    const match = expected
      ? keys.length === expected.length && keys.every((key, at) => key === expected[at])
      : practiceImportColumns(fields).title !== "";
    if (match) return { index, columns, fields, keys };
  }
  return null;
}

function rowFields(line, columns, scanned) {
  const cells = columns.map(() => []);
  for (const part of line) {
    const index = columns.findLastIndex(column => part.x >= column.x - (scanned ? column.size * .32 : 2));
    cells[Math.max(0, index)].push(part);
  }
  return cells.map(lineText);
}

export function pageNumberLine(line) {
  return /^page\s+\d+(?:\s*(?:of|\/)\s*\d+)?$/i.test(lineText(line));
}

export function practiceDocumentTable(pages) {
  const scanned = pages.some(page => page.scanned);
  if (!pages.some(page => page.lines.length)) {
    throw new Error(scanned ? "No printed text was detected. Try a clear, upright image of the practice table."
      : "This PDF has no selectable text. Use the original spreadsheet or a PDF exported with text.");
  }
  let header = null;
  if (scanned) {
    // Selectable text gives scanned pages a reliable header to match when both appear in one PDF.
    for (const page of pages.filter(page => !page.scanned)) {
      header = findHeader(page);
      if (header) break;
    }
  }
  const rows = [];
  const skippedPages = [];
  const scanPreviews = new Map();
  for (const page of pages) {
    const localHeader = findHeader(page, header?.keys);
    if (!localHeader) {
      skippedPages.push(page.number);
      continue;
    }
    header ??= localHeader;
    if (page.preview) scanPreviews.set(page.number, page.preview);
    const calls = page.lines.slice(localHeader.index + 1).filter((line, index, lines) =>
      !((line[0].y > page.height * .9 || page.scanned && index === lines.length - 1) && pageNumberLine(line)));
    for (const [index, line] of calls.entries()) {
      const fields = rowFields(line, localHeader.columns, page.scanned);
      const row = { page: page.number, line: index + 1, fields };
      if (page.scanned) {
        row.scanned = true;
        row.needsCheck = line.some(part => part.confidence < 75);
      }
      rows.push(row);
    }
  }
  if (!header) {
    throw new Error(scanned ? "Use a clear image of a practice table with a Call or Play column."
      : "Use a practice PDF with a Call or Play column in the table header.");
  }
  return { ...practiceImportTable(header, rows), skippedPages, ...(scanPreviews.size ? { scanPreviews } : {}) };
}
