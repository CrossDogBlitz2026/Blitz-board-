import { matchupName } from "./call-library.js?rev=27";
import { makeScript } from "./practice.js?rev=29";
import { PRACTICE_CSV_FIELDS, PRACTICE_CSV_TEMPLATE, csvPracticeChoices, csvPracticeFields, readPracticeCSV, reviewCSVRep } from "./practice-csv.js?rev=29";
import { downloadText } from "./download.js?rev=25";
import { FORMATIONS } from "./simulation.js?rev=27";
import { fieldPosition } from "./situation.js?rev=27";

const $ = id => document.getElementById(id);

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

function reviewedCall(rep) {
  const matchup = rep.play ? [FORMATIONS[rep.play.formation]?.name, matchupName(rep.play)] : ["Printable call"];
  const spot = rep.ballOn === null ? "" : fieldPosition(rep.ballOn);
  return [...matchup, spot, rep.details?.wristband && `QB ${rep.details.wristband}`].filter(Boolean).join(" · ");
}

export function mountPracticeCSV({ board, book, show, back, complete }) {
  let draft = null;
  let editing = null;
  let inputs = {};
  let links = {};

  function fieldsFor(item) {
    return { ...csvPracticeFields(item.row, draft.columns), ...item.edits };
  }

  function status(id, message, error = false) {
    const output = $(id);
    output.textContent = message;
    output.dataset.error = String(error);
  }

  function updateStatus() {
    const selected = draft.items.filter(item => item.included);
    const invalid = selected.filter(item => item.result.errors.length).length;
    const linked = selected.filter(item => item.result.rep?.play).length;
    const name = $("practice-csv-name").value.trim();
    $("practice-csv-save").disabled = !selected.length || !!invalid || !name;
    const summary = `${selected.length} selected · ${linked} with matchups · ${selected.length - linked - invalid} printable calls`;
    status("practice-csv-status", invalid ? `${summary}. Correct or deselect ${invalid} ${invalid === 1 ? "row" : "rows"}.` : summary, !!invalid);
  }

  function renderRows() {
    const list = $("practice-csv-rows");
    list.replaceChildren(...draft.items.map(item => {
      const fields = fieldsFor(item);
      const result = reviewCSVRep(fields, item.selection, draft.choices);
      item.result = result;
      const row = document.createElement("li");
      row.className = "practice-row practice-csv-row";
      const include = document.createElement("label");
      include.className = "practice-csv-include";
      const check = document.createElement("input");
      check.type = "checkbox";
      check.checked = item.included;
      check.setAttribute("aria-label", `Include line ${item.row.line}`);
      check.addEventListener("change", () => { item.included = check.checked; updateStatus(); });
      include.append(check);
      const summary = document.createElement("div");
      const title = document.createElement("p");
      title.className = "practice-row-title";
      title.textContent = fields.title.trim() || "Call name needed";
      const note = document.createElement("p");
      note.textContent = `Line ${item.row.line} · ${result.errors.length ? result.errors.join(" ") : reviewedCall(result.rep)}`;
      summary.append(title, note);
      const actions = document.createElement("div");
      actions.className = "practice-row-actions";
      const edit = document.createElement("button");
      edit.type = "button";
      edit.className = "button outline";
      edit.textContent = "Edit row";
      edit.setAttribute("aria-label", `Edit line ${item.row.line}`);
      edit.addEventListener("click", () => openRow(item));
      actions.append(edit);
      row.append(include, summary, actions);
      return row;
    }));
    updateStatus();
  }

  function updateRowStatus() {
    const fields = controlValues(inputs);
    const selection = controlValues(links);
    links.offense.disabled = links.defense.disabled = Boolean(selection.matchup);
    const result = reviewCSVRep(fields, selection, draft.choices);
    const description = result.rep?.play ? reviewedCall(result.rep) : "Printable call. Choose a matchup to run this rep.";
    status("practice-csv-row-status", result.errors.join(" ") || description, !!result.errors.length);
    return result;
  }

  function openRow(item) {
    editing = item;
    $("practice-csv-row-title").textContent = `Edit CSV line ${item.row.line}`;
    const fields = fieldsFor(item);
    const fieldGroup = $("practice-csv-fields");
    fieldGroup.replaceChildren();
    inputs = Object.fromEntries(PRACTICE_CSV_FIELDS.map(([field, label]) => {
      const input = document.createElement(field === "cue" ? "textarea" : "input");
      input.value = fields[field];
      return [field, labelField(fieldGroup, label, input)];
    }));
    const linkGroup = $("practice-csv-links");
    linkGroup.replaceChildren();
    const { selection } = item;
    const { matchups, offenses, defenses } = draft.choices;
    links = {
      matchup: selectField(linkGroup, "Matchup", [["", "Match offense and defense"], ["text", "Printable call only"], ...choicePairs(matchups)], selection.matchup),
      offense: selectField(linkGroup, "Link offensive call", [["", "Match Call and Formation"], ...choicePairs(offenses)], selection.offense),
      defense: selectField(linkGroup, "Link defensive call", [["", "Match Opponent look"], ...choicePairs(defenses)], selection.defense)
    };
    updateRowStatus();
    show("practice-csv-row-dialog");
  }

  function open(text, name) {
    const { headers, rows, columns } = readPracticeCSV(text);
    draft = { columns, choices: csvPracticeChoices(board(), book()), items: rows.map(row => ({
      row, included: true, selection: { matchup: "", offense: "", defense: "" }, edits: {}
    })) };
    $("practice-csv-name").value = name.trim().slice(0, 70) || "Imported practice script";
    const group = $("practice-csv-columns");
    group.replaceChildren();
    const pairs = [["", "No column"], ...headers.map((header, index) => [String(index), header])];
    for (const [field, label] of PRACTICE_CSV_FIELDS) {
      const select = selectField(group, label, pairs, columns[field]);
      select.addEventListener("change", () => { draft.columns[field] = select.value; renderRows(); });
    }
    $("practice-csv-mapping").open = !columns.title;
    renderRows();
    show("practice-csv-dialog");
  }

  function cancel() {
    draft = null;
    editing = null;
    back();
  }

  function backToReview() {
    editing = null;
    show("practice-csv-dialog");
  }

  $("practice-csv-template").addEventListener("click", () =>
    downloadText("blitz-board-practice-template.csv", PRACTICE_CSV_TEMPLATE, "text/csv;charset=utf-8"));
  $("practice-csv-back").addEventListener("click", cancel);
  $("practice-csv-dialog").addEventListener("cancel", event => { event.preventDefault(); cancel(); });
  $("practice-csv-name").addEventListener("input", updateStatus);
  $("practice-csv-row-back").addEventListener("click", backToReview);
  $("practice-csv-row-dialog").addEventListener("cancel", event => { event.preventDefault(); backToReview(); });
  $("practice-csv-row-form").addEventListener("input", updateRowStatus);
  $("practice-csv-row-form").addEventListener("submit", event => {
    event.preventDefault();
    if (!editing || updateRowStatus().errors.length) return;
    const fields = controlValues(inputs);
    const source = csvPracticeFields(editing.row, draft.columns);
    editing.edits = Object.fromEntries(Object.entries(fields).filter(([field, value]) => source[field] !== value));
    editing.selection = controlValues(links);
    renderRows();
    backToReview();
  });
  $("practice-csv-form").addEventListener("submit", event => {
    event.preventDefault();
    if (!draft || $("practice-csv-save").disabled) return;
    const script = makeScript($("practice-csv-name").value);
    script.reps = draft.items.filter(item => item.included).map(item => ({ ...item.result.rep, id: crypto.randomUUID() }));
    draft = null;
    complete(script);
  });

  return { open };
}
