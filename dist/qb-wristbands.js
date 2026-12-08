import { FORMATIONS } from "./simulation.js?rev=69";
import { callNameKey } from "./call-library.js?rev=69";

export function wristbandCalls(reps, repNumbers = []) {
  const byCode = new Map();
  let uncoded = 0;
  for (const [index, rep] of reps.entries()) {
    const code = rep.details?.wristband?.trim();
    if (!code) {
      uncoded++;
      continue;
    }
    const formation = rep.details?.formation || FORMATIONS[rep.play?.formation]?.name || "";
    if (!byCode.has(code)) byCode.set(code, []);
    byCode.get(code).push({ title: rep.title, formation, offenseCall: rep.play?.offenseCall, rep: repNumbers[index] ?? index + 1 });
  }

  const calls = [];
  const conflicts = [];
  for (const [code, entries] of byCode) {
    const call = entries.find(entry => entry.formation) || entries[0];
    const linkedCalls = new Set(entries.map(entry => entry.offenseCall).filter(Boolean));
    const title = callNameKey(call.title);
    const formation = callNameKey(call.formation);
    if (linkedCalls.size > 1 || entries.some(entry => callNameKey(entry.title) !== title
      || entry.formation && callNameKey(entry.formation) !== formation)) {
      conflicts.push({ code, reps: entries.map(entry => entry.rep) });
    } else calls.push({ code, title: call.title, formation: call.formation });
  }
  return { calls, conflicts, uncoded };
}

function callRow(document, call) {
  const row = document.createElement("div");
  const code = document.createElement("dt");
  code.textContent = call.code;
  const label = document.createElement("dd");
  label.textContent = call.title;
  if (call.formation) {
    const formation = document.createElement("small");
    formation.textContent = call.formation;
    label.append(formation);
  }
  row.append(code, label);
  return row;
}

export function renderWristbandInserts(paper, calls, { width, height }) {
  const document = paper.ownerDocument;
  const preview = document.createElement("div");
  preview.className = "wristband-preview";
  const inserts = document.createElement("div");
  inserts.className = "wristband-inserts";
  inserts.style.setProperty("--insert-width", width + "in");
  inserts.style.setProperty("--insert-height", height + "in");
  preview.append(inserts);
  paper.append(preview);

  function addInsert() {
    const card = document.createElement("section");
    card.className = "wristband-insert";
    card.setAttribute("aria-label", `QB wristband insert ${inserts.childElementCount + 1}`);
    const rows = document.createElement("dl");
    card.append(rows);
    inserts.append(card);
    return { card, rows };
  }

  // Measure the actual wrapped rows in the same physical dimensions used for printing.
  const fits = card => card.scrollHeight <= card.clientHeight;
  let insert;
  for (const call of calls) {
    insert ||= addInsert();
    const row = callRow(document, call);
    insert.rows.append(row);
    if (fits(insert.card)) continue;
    if (insert.rows.childElementCount > 1) {
      insert = addInsert();
      insert.rows.append(row);
      if (fits(insert.card)) continue;
    }
    preview.remove();
    return { count: 0, overflow: call.code };
  }
  return { count: inserts.childElementCount, overflow: null };
}
