import { HASHES, HASH_PROFILES, fieldPosition, fieldSpotChoices, downAndDistance, gameSituation, formationIssue } from "./situation.js?rev=13";
import { FORMATIONS } from "./simulation.js?rev=16";
import {
  PRACTICE_FILE_LIMIT, PRACTICE_LIMIT, exampleScript, importPractice, makePracticeRep, makeScript,
  matchupName, readPracticeLibrary, serializePractice, setupPracticeRep
} from "./practice.js?rev=16";
import { drawScoutCard } from "./scout-card.js?rev=19";
import { CALL_KINDS, bookMatchup } from "./call-library.js?rev=16";

const $ = id => document.getElementById(id);

function options(select, pairs, current) {
  select.replaceChildren(...pairs.map(([key, title]) => new Option(title, key, false, String(key) === String(current))));
}

function labelPairs(dictionary) {
  return Object.entries(dictionary).map(([id, item]) => [id, item.name]);
}

function element(tag, content, classes) {
  const node = document.createElement(tag);
  if (content) node.textContent = content;
  if (classes) node.className = classes;
  return node;
}

function button(title, classes, action) {
  const control = element("button", title, "button " + classes);
  control.type = "button";
  control.addEventListener("click", action);
  return control;
}

function situationLine(rep) {
  return fieldPosition(rep.ballOn) + " · " + downAndDistance(gameSituation(rep)) + " · " + HASHES[rep.hash].name;
}

export function mountPractice({ read, save, board, book, show, watch, loadDrawing }) {
  const saved = read();
  let scripts = readPracticeLibrary(saved?.scripts);
  if (!scripts.length) scripts = [makeScript()];
  let activeID = scripts.some(script => script.id === saved?.activeID) ? saved.activeID : scripts[0].id;
  let editing = null;
  let savedLocally = true;

  const current = () => scripts.find(script => script.id === activeID);
  const editRep = () => current().reps.find(rep => rep.id === editing);
  const status = $("practice-status");

  function banner(message = "", error = false, undo = null) {
    const local = "Browser storage is full or unavailable. Download the script to keep a copy.";
    status.replaceChildren(document.createTextNode([message, savedLocally ? "" : local].filter(Boolean).join(" ")));
    if (undo) status.append(button("Undo", "outline", undo));
    status.dataset.error = String(error || !savedLocally);
    status.hidden = !message && savedLocally;
  }

  function store(next, selected = activeID) {
    scripts = next;
    activeID = selected;
    savedLocally = save({ activeID, scripts });
  }

  function updateScript(script) {
    store(scripts.map(item => item.id === script.id ? script : item));
  }

  function appendScript(script) {
    store([...scripts, script], script.id);
  }

  function createFromLooks(name, hashProfile, looks) {
    if (!looks.length || looks.length > PRACTICE_LIMIT) return;
    const script = { ...makeScript(name), hashProfile,
      reps: looks.map(({ setup, title, cue }) => makePracticeRep(setup, title, cue)) };
    appendScript(script);
    banner("Game plan added as a practice script.");
    open();
  }

  function render() {
    const script = current();
    const count = script.reps.length;
    const full = count >= PRACTICE_LIMIT;
    options($("practice-scripts"), scripts.map(item => [item.id, item.name]), script.id);
    $("practice-name").value = script.name;
    $("practice-profile").value = script.hashProfile;
    $("practice-summary").textContent = count + (count === 1 ? " rep" : " reps") + " · " + HASH_PROFILES[script.hashProfile].name + " hashes";
    $("practice-run").disabled = $("practice-print-open").disabled = !count;
    $("practice-add").disabled = full;
    $("practice-empty").hidden = count > 0;
    if (full) banner("This script has 64 reps. Start another script for the next period.");

    const savedPlay = $("practice-saved-play");
    const entries = book();
    options(savedPlay, entries.length ? entries.map(entry => [entry.id, entry.name + " · " + CALL_KINDS[entry.kind]]) : [["", "No saved plays yet"]], savedPlay.value);
    savedPlay.disabled = !entries.length || full;
    $("practice-add-saved").disabled = savedPlay.disabled;

    const list = $("practice-reps");
    list.replaceChildren();
    script.reps.forEach((rep, index) => {
      const row = element("li", "", "practice-row");
      const summary = element("div");
      summary.append(
        element("p", rep.title, "practice-row-title"),
        element("p", situationLine(rep)),
        element("p", matchupName(rep.play))
      );
      if (rep.cue) summary.append(element("p", rep.cue, "practice-note"));
      const actions = element("div", "", "practice-row-actions");
      const view = button("Watch", "outline", () => watchRep(script, index));
      const edit = button("Edit", "plain", () => openRep(rep));
      view.setAttribute("aria-label", "Watch rep " + (index + 1) + " " + rep.title);
      edit.setAttribute("aria-label", "Edit rep " + (index + 1) + " " + rep.title);
      actions.append(view, edit);
      row.append(element("span", String(index + 1), "practice-index"), summary, actions);
      list.append(row);
    });
  }

  function open(scriptID) {
    if (scripts.some(script => script.id === scriptID) && scriptID !== activeID) store(scripts, scriptID);
    render();
    if (!savedLocally && status.hidden) banner();
    show("practice-dialog");
  }

  function watchRep(script, index) {
    const rep = script.reps[index];
    if (!rep) return;
    watch(setupPracticeRep(script, rep), { scriptID: script.id, name: script.name, repID: rep.id,
      title: rep.title, index, count: script.reps.length, cue: rep.cue });
  }

  function step(context, amount) {
    const script = scripts.find(item => item.id === context?.scriptID);
    const index = script?.reps.findIndex(rep => rep.id === context.repID) ?? -1;
    if (index >= 0) watchRep(script, index + amount);
  }

  function add(play, title) {
    const script = current();
    if (script.reps.length >= PRACTICE_LIMIT) return;
    const rep = makePracticeRep(play, title);
    updateScript({ ...script, reps: [...script.reps, rep] });
    $("practice-saved").open = false;
    banner(rep.title + " added to the script.");
    openRep(rep);
  }

  function toGoLimit() {
    const yards = $("practice-rep-yards");
    const goal = Number((100 - Number($("practice-rep-spot").value)).toFixed(2));
    yards.max = String(goal);
    if (Number(yards.value) > goal) yards.value = String(goal);
  }

  function openRep(rep) {
    editing = rep.id;
    const script = current();
    const index = script.reps.indexOf(rep);
    const editForm = $("practice-rep-form");
    editForm.reset();
    $("practice-rep-name").value = rep.title;
    $("practice-rep-cue").value = rep.cue;
    options($("practice-rep-spot"), fieldSpotChoices(rep.ballOn), rep.ballOn);
    options($("practice-rep-hash"), labelPairs(HASHES), rep.hash);
    $("practice-rep-down").value = String(rep.down);
    $("practice-rep-yards").value = String(Number(rep.toGo.toFixed(2)));
    toGoLimit();
    const issue = formationIssue(setupPracticeRep(script, rep).offense);
    $("practice-rep-matchup").textContent = matchupName(rep.play) + (issue ? " · " + issue : "");
    $("practice-rep-earlier").disabled = index <= 0;
    $("practice-rep-later").disabled = index < 0 || index >= script.reps.length - 1;
    $("practice-rep-copy").disabled = script.reps.length >= PRACTICE_LIMIT;
    $("practice-rep-more").open = false;
    show("practice-rep-dialog");
  }

  function edited() {
    const rep = editRep();
    const form = $("practice-rep-form");
    const title = $("practice-rep-name");
    title.setCustomValidity(title.value.trim() ? "" : "Enter a call name.");
    if (!rep || !form.reportValidity()) return null;
    return { ...rep, title: title.value.trim(), cue: $("practice-rep-cue").value.trim(),
      ballOn: Number($("practice-rep-spot").value), hash: $("practice-rep-hash").value,
      down: Number($("practice-rep-down").value), toGo: Number($("practice-rep-yards").value) };
  }

  function saveRep(rep) {
    const script = current();
    updateScript({ ...script, reps: script.reps.map(item => item.id === rep.id ? rep : item) });
  }

  function replaceDrawing(context, play) {
    const script = scripts.find(item => item.id === context.scriptID);
    if (!script) return false;
    const rep = script.reps.find(item => item.id === context.repID);
    if (!rep) return false;
    updateScript({ ...script, reps: script.reps.map(item => item === rep ? { ...item, play: structuredClone(play) } : item) });
    banner("Drawing saved to " + rep.title + ".");
    open(script.id);
    return true;
  }

  function moveRep(delta) {
    const rep = edited();
    if (!rep) return;
    const script = current();
    const reps = [...script.reps];
    const index = reps.findIndex(item => item.id === rep.id);
    const target = index + delta;
    if (target < 0 || target >= reps.length) return;
    reps.splice(index, 1);
    reps.splice(target, 0, rep);
    updateScript({ ...script, reps });
    banner(rep.title + " moved to rep " + (target + 1) + ".");
    open();
  }

  function removeRep() {
    const script = current();
    const index = script.reps.findIndex(rep => rep.id === editing);
    if (index === -1) return;
    const removed = script.reps[index];
    updateScript({ ...script, reps: script.reps.filter(rep => rep.id !== editing) });
    banner(removed.title + " removed.", false, () => {
      const now = scripts.find(item => item.id === script.id);
      if (!now || now.reps.length >= PRACTICE_LIMIT) return;
      const reps = [...now.reps];
      reps.splice(index, 0, removed);
      updateScript({ ...now, reps });
      banner(removed.title + " restored.");
      open(now.id);
    });
    open();
  }

  function printPreview() {
    const script = current();
    const focus = $("practice-print-focus").value;
    const paper = $("practice-paper");
    const header = element("header", "", "practice-paper-head");
    header.append(element("h3", script.name), element("p", script.reps.length + (script.reps.length === 1 ? " rep" : " reps")
      + " · " + HASH_PROFILES[script.hashProfile].name + " hashes"));
    paper.replaceChildren(header);
    if (focus === "list") {
      const wrap = element("div", "", "table-wrap");
      const table = element("table", "", "scout-sheet");
      const top = table.createTHead().insertRow();
      for (const title of ["Rep", "Situation", "Call", "Coaching cue"]) {
        const th = element("th", title);
        th.scope = "col";
        top.append(th);
      }
      const rows = table.createTBody();
      script.reps.forEach((rep, index) => {
        const row = rows.insertRow();
        row.insertCell().textContent = index + 1;
        row.insertCell().textContent = situationLine(rep);
        const call = row.insertCell();
        call.textContent = rep.title;
        call.append(element("small", matchupName(rep.play)));
        row.insertCell().textContent = rep.cue || "—";
      });
      wrap.append(table);
      paper.append(wrap);
      return;
    }
    const cards = element("div", "", "scout-cards");
    script.reps.forEach((rep, index) => {
      const setup = setupPracticeRep(script, rep);
      const card = element("article", "", "scout-card");
      const canvas = document.createElement("canvas");
      canvas.width = 980;
      canvas.height = 370;
      canvas.setAttribute("role", "img");
      canvas.setAttribute("aria-label", "Scout diagram for " + rep.title + " at " + situationLine(rep));
      drawScoutCard(canvas, setup, focus);
      const formation = FORMATIONS[setup.formation]?.name;
      card.append(element("h4", (index + 1) + " · " + rep.title), element("p", situationLine(rep)),
        element("p", (formation ? formation + " · " : "") + matchupName(setup)), canvas);
      if (rep.cue) card.append(element("p", rep.cue));
      cards.append(card);
    });
    paper.append(cards);
  }

  $("practice-scripts").addEventListener("change", event => {
    store(scripts, event.target.value);
    banner();
    open();
  });
  $("practice-new").addEventListener("click", () => {
    appendScript(makeScript());
    banner();
    open();
    $("practice-settings").open = true;
    $("practice-name").focus();
    $("practice-name").select();
  });
  $("practice-sample").addEventListener("click", () => {
    const script = exampleScript();
    if (!current().reps.length && current().name === "New practice script") {
      script.id = activeID;
      updateScript(script);
    } else appendScript(script);
    banner("Sample team period loaded.");
    open();
  });
  $("practice-name").addEventListener("change", event => {
    const script = current();
    const name = event.target.value.trim() || script.name;
    updateScript({ ...script, name });
    banner("Script name saved.");
    render();
  });
  $("practice-name").addEventListener("keydown", event => {
    if (event.key === "Enter") {
      event.preventDefault();
      event.target.blur();
    }
  });
  options($("practice-profile"), labelPairs(HASH_PROFILES), current().hashProfile);
  $("practice-profile").addEventListener("change", event => {
    const script = current();
    updateScript({ ...script, hashProfile: event.target.value });
    banner("Hash spacing saved.");
    render();
  });
  $("practice-remove-script").addEventListener("click", () => {
    const removed = current();
    const next = scripts.filter(script => script.id !== removed.id);
    if (!next.length) next.push(makeScript());
    store(next, next[0].id);
    banner(removed.name + " removed.", false, () => {
      appendScript(removed);
      banner(removed.name + " restored.");
      open();
    });
    open();
  });
  $("practice-add").addEventListener("click", () => add(board()));
  $("practice-add-saved").addEventListener("click", () => {
    const savedPlay = book().find(entry => entry.id === $("practice-saved-play").value);
    if (savedPlay) add(bookMatchup(board(), savedPlay), savedPlay.name);
  });
  $("practice-run").addEventListener("click", () => watchRep(current(), 0));
  $("practice-rep-back").addEventListener("click", () => open());
  $("practice-rep-form").addEventListener("submit", event => {
    event.preventDefault();
    const rep = edited();
    if (!rep) return;
    saveRep(rep);
    banner(rep.title + " saved.");
    open();
  });
  $("practice-rep-name").addEventListener("input", event => event.target.setCustomValidity(""));
  $("practice-rep-spot").addEventListener("change", toGoLimit);
  $("practice-rep-earlier").addEventListener("click", () => moveRep(-1));
  $("practice-rep-later").addEventListener("click", () => moveRep(1));
  $("practice-rep-remove").addEventListener("click", removeRep);
  $("practice-rep-copy").addEventListener("click", () => {
    const rep = edited();
    const script = current();
    if (!rep || script.reps.length >= PRACTICE_LIMIT) return;
    const duplicate = { ...rep, id: crypto.randomUUID() };
    const reps = [...script.reps];
    const index = reps.findIndex(item => item.id === rep.id);
    reps.splice(index, 1, rep, duplicate);
    updateScript({ ...script, reps });
    banner(rep.title + " duplicated.");
    open();
  });
  $("practice-rep-load").addEventListener("click", () => {
    const rep = edited();
    if (!rep) return;
    saveRep(rep);
    $("practice-rep-dialog").close();
    loadDrawing(setupPracticeRep(current(), rep), { scriptID: current().id, repID: rep.id, title: rep.title });
  });
  $("practice-rep-replace").addEventListener("click", () => {
    const rep = edited();
    if (!rep) return;
    saveRep({ ...rep, play: structuredClone(board()) });
    banner("Board drawing saved to " + rep.title + ".");
    open();
  });

  $("practice-print-open").addEventListener("click", () => {
    printPreview();
    show("practice-print-dialog");
  });
  $("practice-print-focus").addEventListener("change", printPreview);
  $("practice-print").addEventListener("click", () => window.print());
  $("practice-print-back").addEventListener("click", () => open());

  $("practice-download").addEventListener("click", () => {
    const script = current();
    const url = URL.createObjectURL(new Blob([serializePractice(script)], { type: "application/json" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = (script.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "practice") + ".blitzpractice.json";
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
  $("practice-import").addEventListener("click", () => $("practice-file").click());
  $("practice-file").addEventListener("change", async event => {
    const file = event.target.files[0];
    event.target.value = "";
    if (!file) return;
    try {
      const script = file.size <= PRACTICE_FILE_LIMIT ? importPractice(JSON.parse(await file.text())) : null;
      if (!script) {
        banner("Choose a Blitz Board practice file up to 6 MB.", true);
        return;
      }
      appendScript(script);
      banner(script.name + " imported as a new script.");
      open();
    } catch {
      banner("This file couldn’t be read as a Blitz Board practice script.", true);
    }
  });

  return { open, step, replaceDrawing, createFromLooks };
}
