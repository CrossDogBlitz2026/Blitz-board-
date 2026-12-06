export function csvRows(text) {
  const raw = text.replace(/^\uFEFF/, "");
  const rows = [];
  let fields = [], field = "", quoted = false, endedQuote = false, line = 1, rowLine = 1;
  for (let i = 0; i <= raw.length; i++) {
    const char = raw[i];
    if (quoted) {
      if (char === undefined) throw new Error("Line " + rowLine + " has an unfinished quoted field.");
      if (char === '"' && raw[i + 1] === '"') { field += '"'; i++; }
      else if (char === '"') { quoted = false; endedQuote = true; }
      else {
        field += char;
        if (char === "\n" || char === "\r" && raw[i + 1] !== "\n") line++;
      }
    } else if (char === undefined || char === "\n" || char === "\r" || char === ",") {
      fields.push(field.trim());
      field = "";
      endedQuote = false;
      if (char === ",") continue;
      if (fields.some(Boolean)) rows.push({ line: rowLine, fields });
      fields = [];
      if (char === "\r" && raw[i + 1] === "\n") i++;
      rowLine = ++line;
    } else if (char === '"' && !field.trim() && !endedQuote) {
      field = "";
      quoted = true;
    } else if (endedQuote && char.trim()) {
      throw new Error("Line " + rowLine + " needs a comma after the quoted field.");
    } else {
      field += char;
    }
  }
  return rows;
}

export const csvKey = raw => raw.toLowerCase().replace(/[^a-z0-9]/g, "");
export const csvHash = raw => ({
  l: "left", left: "left", lefthash: "left", m: "middle", mid: "middle", middle: "middle",
  center: "middle", middlehash: "middle", r: "right", right: "right", righthash: "right"
})[csvKey(raw)];

export function csvSpot(raw) {
  const side = /^(own|opp)\s+(\d+(?:\.\d+)?)$/i.exec(raw);
  if (!side) return Number(raw);
  const yards = Number(side[2]);
  return yards >= .05 && yards <= 50 ? (side[1].toLowerCase() === "opp" ? 100 - yards : yards) : NaN;
}
