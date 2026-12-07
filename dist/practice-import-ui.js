import { matchupName } from "./call-library.js?rev=56";
import { makeScript } from "./practice.js?rev=56";
import {
  PRACTICE_IMPORT_FIELDS, PRACTICE_CSV_TEMPLATE, practiceImportChoices, practiceImportFields, practiceImportMatchKey,
  readPracticeCSV, reviewPracticeRep
} from "./practice-import.js?rev=56";
import { downloadText } from "./download.js?rev=25";
import { FORMATIONS } from "./simulation.js?rev=56";
import { fieldPosition } from "./situation.js?rev=56";

const $ = id => document.getElementById(id);
const REVIEW_TITLES = { CSV: "Review practice CSV", Excel: "Review Excel practice script",
  PDF: "Review PDF practice script", Photo: "Review practice photo" };

function labelField(parent, label, control) {
  const wrapper = document.createElement("label");
  wrapper.className = "input-label";
  const caption = document.createElement("span");
  caption.textContent = label;
  wrapper.append(caption, control);
  parent.append(wrapper);
  return control;
}

function selectField(parent, label, pairs, value) {
  const select = document.createElement("select");
  select.append(...pairs.map(([key, name]) => new Option(name, key)));
  select.value = value;
  return labelField(parent, label, select);
}

const controlValues = controls => Object.fromEntries(Object.entries(controls).map(([field, control]) => [field, control.value]));
const choicePairs = choices => choices.map(({ key, name, group }) => [key, group ? `${name} · ${group}` : name]);

function reviewTable({ headers, rows, columns, scanPreviews }) {
  return { headers, columns, scanPreviews, defaultDefense: "", items: rows.map(row => ({
    row, included: true, selection: { matchup: "", offense: "", defense: "" }, edits: {}
  })) };
}

function reviewedCall(rep) {
  const matchup = rep.play ? [FORMATIONS[rep.play.formation]?.name, matchupName(rep.play)] : ["Printable call"];
  const spot = rep.ballOn === null ? "" : fieldPosition(rep.ballOn);
  return [...matchup, spot, rep.details?.wristband && `QB ${rep.details.wristband}`].filter(Boolean).join(" · ");
}

export function mountPracticeImport({ board, book, show, back, complete }) {
  let draft = null;
  let editing = null;
  let inputs = {};
  let links = {};
  const defaultDefense = $("practice-import-defense");
  const batch = $("practice-import-row-batch");

  function setImportDisabled(disabled) {
    $("practice-import-save").disabled = $("practice-import-preview").disabled = disabled;
  }

  function fieldsFor(item) {
    return { ...practiceImportFields(item.row, draft.table.columns), ...item.edits };
  }

  function status(id, message, error = false) {
    const output = $(id);
    output.textContent = message;
    output.dataset.error = String(error);
  }

  function updateStatus() {
    if (!draft?.table) return;
    const selected = draft.table.items.filter(item => item.included);
    const invalid = selected.filter(item => item.result.errors.length).length;
    const linked = selected.filter(item => item.result.rep?.play).length;
    const name = $("practice-import-name").value.trim();
    setImportDisabled(!selected.length || !!invalid || !name);
    const summary = `${selected.length} selected · ${linked} with matchups · ${selected.length - linked - invalid} printable calls`;
    status("practice-import-status", invalid ? `${summary}. Correct or deselect ${invalid} ${invalid === 1 ? "row" : "rows"}.` : summary, !!invalid);
  }

  function sourceRow(row) {
    if (draft.format === "Photo") return `row ${row.line}`;
    if (row.page) return `page ${row.page}, row ${row.line}`;
    return `${draft.workbook ? "row" : "line"} ${row.line}`;
  }

  function renderRows() {
    const list = $("practice-import-rows");
    list.replaceChildren(...draft.table.items.map(item => {
      const source = sourceRow(item.row);
      const fields = fieldsFor(item);
      const result = reviewPracticeRep(fields, item.selection, draft.choices, draft.table.defaultDefense);
      item.result = result;
      const row = document.createElement("li");
      row.className = "practice-row practice-import-row";
      const include = document.createElement("label");
      include.className = "practice-import-include";
      const check = document.createElement("input");
      check.type = "checkbox";
      check.checked = item.included;
      check.setAttribute("aria-label", `Include ${source}`);
      check.addEventListener("change", () => { item.included = check.checked; updateStatus(); });
      include.append(check);
      const summary = document.createElement("div");
      const title = document.createElement("p");
      title.className = "practice-row-title";
      title.textContent = fields.title.trim() || "Call name needed";
      const note = document.createElement("p");
      note.textContent = `${source[0].toUpperCase() + source.slice(1)} · ${result.errors.length ? result.errors.join(" ") : reviewedCall(result.rep)}`;
      if (item.row.needsCheck) note.textContent += " · Check scanned text";
      summary.append(title, note);
      const actions = document.createElement("div");
      actions.className = "practice-row-actions";
      const edit = document.createElement("button");
      edit.type = "button";
      edit.className = "button outline";
      edit.textContent = "Edit row";
      edit.setAttribute("aria-label", `Edit ${source}`);
      edit.addEventListener("click", () => openRow(item));
      actions.append(edit);
      row.append(include, summary, actions);
      return row;
    }));
    updateStatus();
  }

  function matchingRows(link) {
    const key = practiceImportMatchKey(fieldsFor(editing));
    return draft.table.items.filter(item => {
      if (item === editing || !item.included || item.result.rep?.play !== null) return false;
      if (Object.values(item.selection).some(Boolean)) return false;
      const fields = fieldsFor(item);
      return practiceImportMatchKey(fields) === key && reviewPracticeRep(fields, link, draft.choices).rep?.play;
    });
  }

  function updateRowStatus() {
    const fields = controlValues(inputs);
    const selection = controlValues(links);
    links.offense.disabled = links.defense.disabled = Boolean(selection.matchup);
    const result = reviewPracticeRep(fields, selection, draft.choices, draft.table.defaultDefense);
    const description = result.rep?.play ? reviewedCall(result.rep) : "Printable call. Choose a matchup to run this rep.";
    status("practice-import-row-status", result.errors.join(" ") || description, !!result.errors.length);
    const matches = result.link ? matchingRows(result.link) : [];
    batch.hidden = !matches.length;
    batch.textContent = `Apply to ${matches.length + 1} matching rows`;
    return { result, matches };
  }

  function clearScanPreview() {
    const section = $("practice-import-scan");
    const image = $("practice-import-scan-image");
    if (image.hasAttribute("src")) URL.revokeObjectURL(image.src);
    image.removeAttribute("src");
    section.open = false;
    section.hidden = true;
  }

  function openRow(item) {
    editing = item;
    const fields = fieldsFor(item);
    const sheet = draft.workbook ? $("practice-import-sheet").value + " " : "";
    $("practice-import-row-title").textContent = `${fields.title.trim() || "Call name needed"} · ${sheet}${sourceRow(item.row)}`;
    $("practice-import-row-details").open = item.row.needsCheck || !item.result.rep || Boolean(item.result.rep.play);
    clearScanPreview();
    const preview = draft.table.scanPreviews?.get(item.row.page);
    if (preview) {
      const image = $("practice-import-scan-image");
      image.alt = draft.format === "Photo" ? "Original practice photo" : `Original scanned page ${item.row.page}`;
      image.src = URL.createObjectURL(preview);
      $("practice-import-scan").hidden = false;
    }
    const fieldGroup = $("practice-import-fields");
    fieldGroup.replaceChildren();
    inputs = Object.fromEntries(PRACTICE_IMPORT_FIELDS.map(([field, label]) => {
      const input = document.createElement(field === "cue" ? "textarea" : "input");
      input.value = fields[field];
      return [field, labelField(fieldGroup, label, input)];
    }));
    const linkGroup = $("practice-import-links");
    linkGroup.replaceChildren();
    const { selection } = item;
    const { matchups, offenses, defenses } = draft.choices;
    links = {
      matchup: selectField(linkGroup, "Matchup", [["", "Match offense and defense"], ["text", "Printable call only"], ...choicePairs(matchups)], selection.matchup),
      offense: selectField(linkGroup, "Link offensive call", [["", "Match Call and Formation"], ...choicePairs(offenses)], selection.offense),
      defense: selectField(linkGroup, "Link defensive call", [["", "Match Opponent look"], ...choicePairs(defenses)], selection.defense)
    };
    updateRowStatus();
    show("practice-import-row-dialog");
  }

  function showTable(table) {
    draft.table = table;
    defaultDefense.value = table.defaultDefense;
    $("practice-import-defense-field").hidden = false;
    const { headers, columns } = table;
    const group = $("practice-import-columns");
    group.replaceChildren();
    const pairs = [["", "No column"], ...headers.map((header, index) => [String(index), header])];
    for (const [field, label] of PRACTICE_IMPORT_FIELDS) {
      const select = selectField(group, label, pairs, columns[field]);
      select.addEventListener("change", () => { columns[field] = select.value; renderRows(); });
    }
    $("practice-import-mapping").hidden = false;
    $("practice-import-mapping").open = !columns.title;
    renderRows();
  }

  function selectWorksheet() {
    const name = $("practice-import-sheet").value;
    if (draft.worksheets.has(name)) {
      showTable(draft.worksheets.get(name));
      return;
    }
    try {
      const table = reviewTable(draft.workbook.readSheet(name));
      draft.worksheets.set(name, table);
      showTable(table);
    } catch (error) {
      draft.table = null;
      $("practice-import-mapping").hidden = true;
      $("practice-import-defense-field").hidden = true;
      $("practice-import-rows").replaceChildren();
      setImportDisabled(true);
      status("practice-import-status", error.message, true);
    }
  }

  function beginReview(name, format, table, workbook = null) {
    draft = { choices: practiceImportChoices(board(), book()), table: null, format, workbook, worksheets: new Map() };
    defaultDefense.replaceChildren(new Option("Choose per row", ""),
      ...choicePairs(draft.choices.defenses).map(([key, label]) => new Option(label, key)));
    $("practice-import-name").value = name.trim().slice(0, 70) || "Imported practice script";
    $("practice-import-title").textContent = REVIEW_TITLES[format];
    const skipped = table?.skippedPages ?? [];
    const note = $("practice-import-source-note");
    const notices = [];
    if (table?.rows.some(row => row.scanned)) notices.push("Check scanned calls against the original, especially QB codes and distances.");
    if (skipped.length) notices.push(`Skipped ${skipped.length === 1 ? "page" : "pages"} ${skipped.join(", ")}. Use matching headers on each practice page.`);
    note.hidden = !notices.length;
    note.textContent = notices.join(" ");
    $("practice-import-sheet-field").hidden = !workbook;
    const sheet = $("practice-import-sheet");
    sheet.replaceChildren(...(workbook?.names ?? []).map(name => new Option(name, name)));
    if (workbook) selectWorksheet();
    else showTable(reviewTable(table));
    show("practice-import-dialog");
  }

  function cancel() {
    draft = null;
    editing = null;
    clearScanPreview();
    back();
  }

  function backToReview() {
    editing = null;
    clearScanPreview();
    show("practice-import-dialog");
  }

  $("practice-csv-template").addEventListener("click", () =>
    downloadText("blitz-board-practice-template.csv", PRACTICE_CSV_TEMPLATE, "text/csv;charset=utf-8"));
  $("practice-import-back").addEventListener("click", cancel);
  $("practice-import-dialog").addEventListener("cancel", event => { event.preventDefault(); cancel(); });
  $("practice-import-name").addEventListener("input", updateStatus);
  $("practice-import-sheet").addEventListener("change", selectWorksheet);
  defaultDefense.addEventListener("change", event => {
    if (!draft?.table) return;
    draft.table.defaultDefense = event.target.value;
    renderRows();
  });
  $("practice-import-row-back").addEventListener("click", backToReview);
  $("practice-import-row-dialog").addEventListener("cancel", event => { event.preventDefault(); backToReview(); });
  $("practice-import-row-form").addEventListener("input", updateRowStatus);
  $("practice-import-row-form").addEventListener("submit", event => {
    event.preventDefault();
    if (!editing) return;
    const { result, matches } = updateRowStatus();
    if (result.errors.length) return;
    const fields = controlValues(inputs);
    const source = practiceImportFields(editing.row, draft.table.columns);
    editing.edits = Object.fromEntries(Object.entries(fields).filter(([field, value]) => source[field] !== value));
    editing.selection = controlValues(links);
    if (event.submitter === batch && matches.length) {
      editing.selection = result.link;
      for (const item of matches) item.selection = result.link;
    }
    renderRows();
    backToReview();
  });
  $("practice-import-form").addEventListener("submit", event => {
    event.preventDefault();
    if (!draft?.table || $("practice-import-save").disabled) return;
    const script = makeScript($("practice-import-name").value);
    script.reps = draft.table.items.filter(item => item.included).map(item => ({ ...item.result.rep, id: crypto.randomUUID() }));
    draft = null;
    complete(script, { previewCards: event.submitter === $("practice-import-preview") });
  });

  return {
    openCSV: (source, name) => beginReview(name, "CSV", readPracticeCSV(source)),
    openWorkbook: (workbook, name) => beginReview(name, "Excel", null, workbook),
    openDocument: (table, name, format) => beginReview(name, format, table)
  };
}
