import { read, utils } from "./sheetjs-0.20.3.js?rev=30";
import { practiceImportTable } from "./practice-import.js?rev=60";

export function readPracticeWorkbook(data) {
  const bytes = new Uint8Array(data);
  if (bytes[0] !== 0x50 || bytes[1] !== 0x4b || bytes[2] !== 0x03 || bytes[3] !== 0x04) {
    throw new Error("Choose an Excel .xlsx workbook.");
  }

  let names;
  try {
    names = read(bytes, { type: "array", bookSheets: true }).SheetNames;
  } catch {
    throw new Error("This Excel workbook could not be read.");
  }
  if (!names?.length) throw new Error("This workbook has no worksheets.");

  function readSheet(name) {
    if (!names.includes(name)) throw new Error("Choose a worksheet from this workbook.");
    let sheet;
    try {
      const workbook = read(bytes, { type: "array", sheets: name, cellFormula: false, cellHTML: false });
      if (Object.hasOwn(workbook.Sheets, name)) sheet = workbook.Sheets[name];
    } catch {
      throw new Error("This worksheet could not be read.");
    }
    const [header, ...rows] = sheetRows(sheet);
    return practiceImportTable(header, rows);
  }

  return { names, readSheet };
}

function sheetRows(sheet) {
  const rows = new Map();
  const columns = new Set();
  // The stored used range can extend far beyond the cells that contain practice data.
  for (const [address, cell] of Object.entries(sheet ?? {})) {
    if (address.startsWith("!")) continue;
    const value = utils.format_cell(cell).trim();
    if (!value) continue;
    const { r, c } = utils.decode_cell(address);
    if (!rows.has(r)) rows.set(r, new Map());
    rows.get(r).set(c, value);
    columns.add(c);
  }
  const orderedColumns = [...columns].sort((a, b) => a - b);
  return [...rows.entries()].sort(([a], [b]) => a - b).map(([row, cells], index) => ({
    line: row + 1,
    fields: orderedColumns.map(column => cells.get(column) ?? (index === 0 ? `Column ${utils.encode_col(column)}` : ""))
  }));
}
