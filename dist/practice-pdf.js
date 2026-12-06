import { GlobalWorkerOptions, PasswordException, Util, VerbosityLevel, getDocument } from "./pdfjs-6.5.438.js";
import { csvKey } from "./csv.js?rev=29";
import { practiceImportColumns, practiceImportTable } from "./practice-import.js?rev=33";

const PAGE_LIMIT = 24;
const PAGE_ITEM_LIMIT = 10_000;
GlobalWorkerOptions.workerSrc = new URL("./pdfjs-worker-6.5.438.js", import.meta.url).href;

class PracticePDFError extends Error {}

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

function textPart(item, viewport) {
  const text = item.str?.trim();
  if (!text) return null;
  const [a, b, c, d, x, y] = Util.transform(viewport.transform, item.transform);
  const size = Math.hypot(c, d);
  if (a <= 0 || Math.abs(b) > a * .1 || !size) return null;
  return { text, x, y, size, end: x + item.width * viewport.userUnit,
    leadingSpace: /^\s/.test(item.str), trailingSpace: /\s$/.test(item.str) };
}

async function readPage(page, signal) {
  const viewport = page.getViewport({ scale: 1 });
  const reader = page.streamTextContent().getReader();
  const parts = [];
  let itemCount = 0;
  try {
    while (true) {
      signal?.throwIfAborted();
      const { done, value } = await reader.read();
      if (done) break;
      itemCount += value.items.length;
      if (itemCount > PAGE_ITEM_LIMIT) throw new PracticePDFError(`Page ${page.pageNumber} has too much text. Export just the practice table and try again.`);
      for (const item of value.items) {
        const part = textPart(item, viewport);
        if (part) parts.push(part);
      }
    }
  } finally {
    reader.releaseLock();
  }

  const lines = [];
  for (const part of parts.sort((a, b) => a.y - b.y || a.x - b.x)) {
    // PDF text can arrive in column order. Rebuild lines from visual baselines.
    const line = lines.at(-1);
    const first = line?.[0];
    if (!first || part.y - first.y > Math.min(2.5, part.size * .3, first.size * .3)) lines.push([part]);
    else line.push(part);
  }
  return { number: page.pageNumber, height: viewport.height, lines: lines.map(line => line.sort((a, b) => a.x - b.x)) };
}

function headerColumns(line) {
  const columns = [];
  for (const part of line) {
    const last = columns.at(-1);
    const before = last?.at(-1);
    if (!before || gap(before, part) > Math.min(before.size, part.size) * .65) columns.push([part]);
    else last.push(part);
  }
  return columns.map(parts => ({ x: parts[0].x, name: lineText(parts) }));
}

function findHeader(lines, expected) {
  for (const [index, line] of lines.entries()) {
    const columns = headerColumns(line);
    const fields = columns.map(column => column.name);
    const keys = fields.map(csvKey);
    const match = expected
      ? keys.length === expected.length && keys.every((key, at) => key === expected[at])
      : practiceImportColumns(fields).title !== "";
    if (match) return { index, columns, fields, keys };
  }
  return null;
}

function rowFields(line, columns) {
  const cells = columns.map(() => []);
  for (const part of line) {
    const index = columns.findLastIndex(column => part.x >= column.x - 2);
    cells[Math.max(0, index)].push(part);
  }
  return cells.map(lineText);
}

function footer(line, height) {
  return line[0].y > height * .9 && /^page\s+\d+(?:\s*(?:of|\/)\s*\d+)?$/i.test(lineText(line));
}

async function readPages(bytes, signal) {
  signal?.throwIfAborted();
  const load = getDocument({ data: bytes, disableFontFace: true, disableWorkerRendering: true,
    stopAtErrors: true, useWasm: false, verbosity: VerbosityLevel.ERRORS });
  let cleanup;
  const destroy = () => { cleanup ??= load.destroy().catch(() => {}); };
  signal?.addEventListener("abort", destroy, { once: true });
  try {
    const pdf = await load.promise;
    if (pdf.numPages > PAGE_LIMIT) throw new PracticePDFError(`Choose a practice PDF with up to ${PAGE_LIMIT} pages.`);
    const pages = [];
    for (let number = 1; number <= pdf.numPages; number++) {
      signal?.throwIfAborted();
      const page = await pdf.getPage(number);
      pages.push(await readPage(page, signal));
      page.cleanup();
    }
    return pages;
  } catch (error) {
    signal?.throwIfAborted();
    if (error instanceof PracticePDFError) throw error;
    if (error instanceof PasswordException) throw new Error("Choose an unlocked copy of this password-protected PDF.");
    throw new Error("This PDF could not be read. Export it again and retry.");
  } finally {
    signal?.removeEventListener("abort", destroy);
    destroy();
    await cleanup;
  }
}

export async function readPracticePDF(data, signal) {
  const bytes = new Uint8Array(data);
  if (!new TextDecoder().decode(bytes.subarray(0, 1024)).includes("%PDF-")) throw new Error("Choose a PDF practice script.");
  const pages = await readPages(bytes, signal);
  if (!pages.some(page => page.lines.length)) {
    throw new Error("This PDF has no selectable text. Use the original spreadsheet or a PDF exported with text.");
  }
  let header = null;
  const rows = [];
  const skippedPages = [];
  for (const page of pages) {
    const localHeader = findHeader(page.lines, header?.keys);
    if (!localHeader) {
      skippedPages.push(page.number);
      continue;
    }
    header ??= localHeader;
    const calls = page.lines.slice(localHeader.index + 1).filter(line => !footer(line, page.height));
    for (const [index, line] of calls.entries()) {
      rows.push({ page: page.number, line: index + 1, fields: rowFields(line, localHeader.columns) });
    }
  }
  if (!header) throw new Error("Use a practice PDF with a Call or Play column in the table header.");
  return { ...practiceImportTable(header, rows), skippedPages };
}
