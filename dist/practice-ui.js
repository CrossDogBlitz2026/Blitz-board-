import { validEdgeSetup, edgeLabel } from "./edge-profile.js?rev=84";
import { HASHES, HASH_PROFILES, fieldPosition, fieldSpotChoices, downAndDistance, gameSituation, formationIssue } from "./situation.js?rev=84";
import { FORMATIONS, simulate } from "./simulation.js?rev=84";
import {
  PRACTICE_FILE_LIMIT, PRACTICE_LIMIT, changePracticeRep, demoInstall, duplicatePracticeRep, duplicatePracticeScript,
  importPractice, makePracticeRep, makeScript,
  linkPracticeRep, matchupName, practiceReplay, readPracticeLibrary, serializePractice, setupPracticeRep
} from "./practice.js?rev=84";
import { mountPracticeImport } from "./practice-import-ui.js?rev=84";
import { practiceImportChoices } from "./practice-import.js?rev=84";
import { planPracticeDefense, practiceCopyPeriods } from "./practice-copy.js?rev=84";
import { drawScoutCard, scoutAssignments } from "./scout-card.js?rev=84";
import { CALL_KINDS, bookMatchup } from "./call-library.js?rev=84";
import { captureInstallFilm, renderCallSheetInstall, renderCallSheetSections, renderStaffInstall } from "./staff-install.js?rev=84";
import { downloadText, exportStem } from "./download.js?rev=25";
import { renderWristbandInserts, wristbandCalls } from "./qb-wristbands.js?rev=84";
import { groupCallSheet, groupCallSheetRows } from "./call-sheet.js?rev=84";
import { mountFieldCards } from "./field-cards.js?rev=45";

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
  const spot = rep.ballOn === null ? "" : fieldPosition(rep.ballOn);
  const down = ["", "1st", "2nd", "3rd", "4th"][rep.down] || "";
  let distance = rep.toGo === null ? "" : `${rep.toGo} yd to go`;
  if (down && rep.toGo !== null) distance = spot ? downAndDistance(gameSituation(rep)) : `${down} & ${rep.toGo}`;
  else if (down) distance = `${down} down`;
  return [spot, distance, HASHES[rep.hash]?.name].filter(Boolean).join(" · ");
}

function practiceDetails(rep, { includeCode = true, includePeriod = true } = {}) {
  const { period, formation, opponent, repetitions, wristband } = rep.details || {};
  return [includePeriod && period, formation, opponent && `Look ${opponent}`, repetitions && `${repetitions} planned ${repetitions === 1 ? "rep" : "reps"}`,
    includeCode && wristband && `QB ${wristband}`].filter(Boolean).join(" · ");
}

function repMatchup(rep) {
  if (!rep.play) return "Printable call";
  return matchupName(rep.play) + (rep.play.edgeProfile ? " · " + edgeLabel(rep.play.edgeProfile) : "");
}

function nextPlayableRep(script, index, direction) {
  return direction < 0 ? script.reps.findLastIndex((rep, at) => at < index && rep.play)
    : script.reps.findIndex((rep, at) => at > index && rep.play);
}

export function mountPractice({ read, save, board, book, show, openOnField, loadDrawing }) {
  const resetFieldCards = mountFieldCards($("practice-print-dialog"));
  const saved = read();
  let scripts = readPracticeLibrary(saved?.scripts);
  if (!scripts.length) scripts = [makeScript()];
  let activeID = scripts.some(script => script.id === saved?.activeID) ? saved.activeID : scripts[0].id;
  let editing = null;
  let savedLocally = true;
  let pendingPin = null;
  let pendingImport = null;
  let installPeriods = [];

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

  function updateScript(script, selected = activeID) {
    store(scripts.map(item => item.id === script.id ? script : item), selected);
  }

  function appendScript(script) {
    store([...scripts, script], script.id);
  }

  function createFromLooks(name, hashProfile, looks) {
    if (!looks.length || looks.length > PRACTICE_LIMIT) return;
    const script = { ...makeScript(name), hashProfile,
      reps: looks.map(({ setup, title, cue, seed }) => makePracticeRep(setup, title, cue, practiceReplay(seed))) };
    appendScript(script);
    banner("Practice script saved with the Game Plan replays pinned.");
    open();
  }

  function pinFilm(play, film) {
    pendingPin = makePracticeRep(play, undefined, "", film.replay);
    $("practice-pin-form").reset();
    $("practice-pin-matchup").textContent = [matchupName(play), situationLine(pendingPin)].join(" · ");
    const destination = $("practice-pin-script");
    const choices = scripts.map(script => {
      const full = script.reps.length >= PRACTICE_LIMIT;
      const option = new Option(script.name + (full ? " (full)" : ""), script.id);
      option.disabled = full;
      return option;
    });
    destination.replaceChildren(...choices, new Option("New script…", ""));
    destination.value = current().reps.length < PRACTICE_LIMIT ? activeID : "";
    pinDestinationChanged();
    show("practice-pin-dialog");
  }

  function pinDestinationChanged() {
    const newScript = !$("practice-pin-script").value;
    $("practice-pin-name-field").hidden = !newScript;
    const name = $("practice-pin-name");
    name.required = newScript;
    name.setCustomValidity("");
  }

  function savePin(event) {
    event.preventDefault();
    if (!pendingPin) return;
    const id = $("practice-pin-script").value;
    const name = $("practice-pin-name");
    name.setCustomValidity(!id && !name.value.trim() ? "Enter a script name." : "");
    if (!event.currentTarget.reportValidity()) return;
    const rep = { ...pendingPin, cue: $("practice-pin-cue").value.trim() };
    if (id) {
      const script = scripts.find(item => item.id === id);
      if (!script || script.reps.length >= PRACTICE_LIMIT) return;
      updateScript({ ...script, reps: [...script.reps, rep] }, id);
    } else {
      appendScript({ ...makeScript(name.value), hashProfile: gameSituation(rep.play).hashProfile, reps: [rep] });
    }
    pendingPin = null;
    banner("Pinned this replay to " + current().name + ".");
    if (event.submitter === $("practice-pin-install")) openCards();
    else open();
  }

  function returnToFilm() {
    show("film-dialog");
    $("pin-practice-rep").focus({ preventScroll: true });
  }

  function render() {
    const script = current();
    const count = script.reps.length;
    const full = count >= PRACTICE_LIMIT;
    options($("practice-scripts"), scripts.map(item => [item.id, item.name]), script.id);
    $("practice-name").value = script.name;
    $("practice-profile").value = script.hashProfile;
    const pinned = script.reps.filter(rep => rep.replay).length;
    $("practice-summary").textContent = count + (count === 1 ? " rep" : " reps") + " · " + HASH_PROFILES[script.hashProfile].name + " hashes"
      + (pinned ? " · " + pinned + " pinned " + (pinned === 1 ? "replay" : "replays") : "");
    $("practice-run").disabled = !script.reps.some(rep => rep.play);
    $("practice-print-open").disabled = !count;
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
      summary.append(element("p", rep.title, "practice-row-title"));
      const meta = [situationLine(rep), practiceDetails(rep)].filter(Boolean).join(" · ");
      if (meta) summary.append(element("p", meta));
      summary.append(element("p", repMatchup(rep) + (rep.replay ? " · Pinned replay" : "")));
      if (rep.cue) summary.append(element("p", rep.cue, "practice-note"));
      const actions = element("div", "", "practice-row-actions");
      const view = button("Watch", "outline", () => showRep(script, index, true));
      const edit = button("Edit", "plain", () => openRep(rep));
      view.setAttribute("aria-label", "Watch rep " + (index + 1) + " " + rep.title);
      edit.setAttribute("aria-label", "Edit rep " + (index + 1) + " " + rep.title);
      if (rep.play) actions.append(view);
      actions.append(edit);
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

  function showRep(script, index, autoplay = false) {
    const rep = script.reps[index];
    if (!rep?.play) return;
    openOnField(setupPracticeRep(script, rep), { scriptID: script.id, name: script.name, repID: rep.id,
      title: rep.title, index, count: script.reps.length, cue: rep.cue, replay: rep.replay,
      hasPrevious: nextPlayableRep(script, index, -1) >= 0, hasNext: nextPlayableRep(script, index, 1) >= 0 }, autoplay);
  }

  function step(context, amount) {
    const script = scripts.find(item => item.id === context?.scriptID);
    const index = script?.reps.findIndex(rep => rep.id === context.repID) ?? -1;
    if (index >= 0) showRep(script, nextPlayableRep(script, index, amount));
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
    const spot = $("practice-rep-spot").value;
    const goal = spot ? 100 - Number(spot) : 99.95;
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
    $("practice-rep-period").value = rep.details?.period || "";
    $("practice-rep-wristband").value = rep.details?.wristband || "";
    $("practice-rep-cue").value = rep.cue;
    const unspecified = rep.play ? [] : [["", "Unspecified"]];
    options($("practice-rep-spot"), [...unspecified, ...fieldSpotChoices(rep.ballOn ?? 30)], rep.ballOn ?? "");
    options($("practice-rep-hash"), [...unspecified, ...labelPairs(HASHES)], rep.hash ?? "");
    const downs = [[1, "1st down"], [2, "2nd down"], [3, "3rd down"], [4, "4th down"]];
    options($("practice-rep-down"), [...unspecified, ...downs], rep.down ?? "");
    $("practice-rep-yards").value = rep.toGo ?? "";
    $("practice-rep-yards").required = Boolean(rep.play);
    toGoLimit();
    const setup = setupPracticeRep(script, rep);
    const issue = setup ? formationIssue(setup.offense) : "Link a board matchup to run this rep.";
    $("practice-rep-matchup").textContent = [repMatchup(rep), practiceDetails(rep), rep.replay ? "Pinned film. Editing the situation or drawing releases the pin." : "", issue].filter(Boolean).join(" · ");
    $("practice-rep-load").hidden = !setup;
    $("practice-rep-replace").textContent = setup ? "Use current board drawing" : "Link current board matchup";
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
    const numeric = id => $(id).value ? Number($(id).value) : null;
    const period = $("practice-rep-period").value.trim();
    const wristband = $("practice-rep-wristband").value.trim();
    const details = { ...rep.details };
    if (period) details.period = period;
    else delete details.period;
    if (wristband) details.wristband = wristband;
    else delete details.wristband;
    return changePracticeRep(rep, { title: title.value.trim(), cue: $("practice-rep-cue").value.trim(),
      ballOn: numeric("practice-rep-spot"), hash: $("practice-rep-hash").value || null,
      down: numeric("practice-rep-down"), toGo: numeric("practice-rep-yards"),
      details: Object.keys(details).length ? details : undefined });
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
    updateScript({ ...script, reps: script.reps.map(item => item === rep ? changePracticeRep(item, { play: structuredClone(play) }) : item) });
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

  function installCard(script, rep, focus) {
    const setup = setupPracticeRep(script, rep);
    const meta = [situationLine(rep), practiceDetails(rep), setup && HASH_PROFILES[gameSituation(setup).hashProfile].name].filter(Boolean).join(" · ");
    const matchup = [FORMATIONS[setup?.formation]?.name, repMatchup(rep)].filter(Boolean).join(" · ");
    const assignments = [];
    if (!setup) return { setup, title: rep.title, meta, matchup, cue: rep.cue, assignments };
    const plan = scoutAssignments(setup, rep.replay);
    if (focus !== "defense" && plan.blocks.length) assignments.push(["Offensive line and reads", plan.blocks]);
    if (focus !== "offense") assignments.push(["Defensive assignments", plan.jobs]);
    const canvas = document.createElement("canvas");
    canvas.width = 980;
    canvas.height = 410;
    canvas.setAttribute("role", "img");
    canvas.setAttribute("aria-label", "Scout diagram for " + rep.title + " at " + situationLine(rep));
    drawScoutCard(canvas, setup, focus, plan);
    return { setup, title: rep.title, meta, matchup, cue: rep.cue, canvas, assignments };
  }

  function wristbandPreview(script, rows, paper) {
    const notice = $("practice-wristband-status");
    const print = $("practice-print");
    const width = $("practice-wristband-width");
    const height = $("practice-wristband-height");
    const { calls, conflicts, uncoded } = wristbandCalls(rows.map(row => row.rep), rows.map(row => row.number));
    const header = element("header", "", "practice-paper-head");
    header.append(element("h3", script.name));
    paper.replaceChildren(header);
    let message;
    let ready = false;
    if (conflicts.length) {
      message = conflicts.map(({ code, reps }) => `Code ${code} has different calls on reps ${reps.join(", ")}.`).join(" ");
    } else if (!calls.length) {
      message = "Add a wristband code in Edit practice rep for each call you want on an insert.";
    } else if (!width.validity.valid || !height.validity.valid) {
      message = `Use a width from ${Number(width.min)} to ${width.max} in and a height from ${Number(height.min)} to ${height.max} in.`;
    } else {
      const { count, overflow } = renderWristbandInserts(paper, calls, { width: width.valueAsNumber, height: height.valueAsNumber });
      ready = overflow === null;
      message = ready ? `${count} ${count === 1 ? "insert" : "inserts"} · ${calls.length} ${calls.length === 1 ? "call" : "calls"}`
        : `Increase the insert size or shorten the call for code ${overflow}.`;
      if (ready && uncoded) message += `. ${uncoded} ${uncoded === 1 ? "rep needs" : "reps need"} a wristband code.`;
    }
    print.disabled = !ready;
    notice.textContent = message;
    notice.dataset.error = String(!ready);
    notice.hidden = false;
  }

  function callSheetSections(installRows) {
    const mode = $("practice-call-sheet-group").value;
    return groupCallSheetRows(installRows, mode).map(({ title, rows }) => ({
      title,
      rows: rows.map(({ rep, number }) => ({
        number, code: rep.details?.wristband, situation: situationLine(rep), name: rep.title, cue: rep.cue,
        detail: [rep.play && repMatchup(rep), practiceDetails(rep, { includeCode: false, includePeriod: mode !== "period" })]
          .filter(Boolean).join(" · ")
      }))
    }));
  }

  function selectedInstall() {
    const script = current();
    const period = installPeriods[$("practice-install-period").value];
    if (period) return { script: { ...script, name: script.name + " · " + period.title }, rows: period.rows };
    return { script, rows: groupCallSheet(script.reps)[0].rows };
  }

  function printPreview() {
    resetFieldCards();
    const { script, rows } = selectedInstall();
    const focus = $("practice-print-focus").value;
    const paper = $("practice-paper");
    $("install-export-status").textContent = "";
    $("practice-print-storage").hidden = savedLocally;
    const wristband = focus === "wristband";
    const callSheet = focus === "list";
    $("practice-wristband-size").hidden = $("practice-wristband-help").hidden = !wristband;
    $("practice-call-sheet-group-field").hidden = !callSheet;
    $("practice-export-install").hidden = $("install-export-status").hidden = wristband;
    $("practice-field-cards").hidden = wristband || callSheet || !rows.length;
    $("practice-install-help").hidden = wristband || callSheet;
    $("practice-export-install").textContent = callSheet ? "Download call sheet" : "Download staff file";
    if (wristband) {
      wristbandPreview(script, rows, paper);
      return;
    }
    $("practice-wristband-status").hidden = true;
    $("practice-print").disabled = false;
    const pinned = rows.filter(({ rep }) => rep.replay).length;
    const header = element("header", "", "practice-paper-head");
    header.append(element("h3", script.name), element("p", rows.length + (rows.length === 1 ? " rep" : " reps")
      + " · " + HASH_PROFILES[script.hashProfile].name + " hashes" + (!callSheet && pinned ? " · " + pinned + " pinned in the staff file" : "")));
    paper.replaceChildren(header);
    if (callSheet) {
      paper.insertAdjacentHTML("beforeend", renderCallSheetSections(callSheetSections(rows)));
      return;
    }
    const cards = element("div", "", "scout-cards");
    rows.forEach(({ rep, number }) => {
      const model = installCard(script, rep, focus);
      const card = element("article", "", "scout-card");
      card.setAttribute("data-scout-card", "");
      const title = element("h4", number + " · " + rep.title);
      title.setAttribute("data-card-title", "");
      card.append(title);
      if (model.meta) card.append(element("p", model.meta));
      card.append(element("p", model.matchup));
      if (model.canvas) card.append(model.canvas);
      if (rep.cue) card.append(element("p", rep.cue, "install-cue"));
      const groups = element("div", "", "install-assignments");
      for (const [title, jobs] of model.assignments) {
        const group = element("section");
        const list = element("dl");
        for (const [player, assignment] of jobs) {
          const job = element("div");
          job.append(element("dt", player), element("dd", assignment));
          list.append(job);
        }
        group.append(element("h5", title), list);
        groups.append(group);
      }
      if (model.assignments.length) card.append(groups);
      cards.append(card);
    });
    paper.append(cards);
  }

  function openPrint() {
    installPeriods = groupCallSheet(current().reps, "period");
    $("practice-install-period-field").hidden = installPeriods.length <= 1;
    options($("practice-install-period"), [["", "All periods"], ...installPeriods.map(({ title }, index) => [index, title])], "");
    show("practice-print-dialog");
    printPreview();
  }

  function openCards() {
    const focus = $("practice-print-focus");
    if (focus.value === "list" || focus.value === "wristband") focus.value = "both";
    openPrint();
  }

  $("practice-pin-script").addEventListener("change", pinDestinationChanged);
  $("practice-pin-name").addEventListener("input", event => event.target.setCustomValidity(""));
  $("practice-pin-form").addEventListener("submit", savePin);
  $("practice-pin-back").addEventListener("click", returnToFilm);
  const pinDialog = $("practice-pin-dialog");
  pinDialog.addEventListener("cancel", event => {
    event.preventDefault();
    returnToFilm();
  });
  pinDialog.addEventListener("close", () => {
    if (!pinDialog.open) pendingPin = null;
  });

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
  const copyName = $("practice-copy-name");
  const copyDefense = $("practice-copy-defense");
  const copyPeriod = $("practice-copy-period");
  let copyDefenses = [];

  function copyPlan() {
    const choice = copyDefenses.find(item => item.key === copyDefense.value);
    return planPracticeDefense(current(), choice, copyPeriod.value);
  }

  function updateCopyLook() {
    $("practice-copy-period-field").hidden = !copyDefense.value || copyPeriod.options.length <= 1;
    const impact = $("practice-copy-impact");
    impact.hidden = !copyDefense.value;
    if (impact.hidden) return;
    const { changes, releasedPins } = copyPlan();
    const changeNote = changes ? `${changes} ${changes === 1 ? "rep will" : "reps will"} use this defense.`
      : "The selected matchups already use this defense.";
    const pinNote = releasedPins ? ` The copy will clear ${releasedPins} ${releasedPins === 1 ? "replay pin" : "replay pins"}.` : "";
    impact.textContent = changeNote + pinNote;
  }

  $("practice-copy").addEventListener("click", () => {
    const source = current();
    const count = source.reps.length;
    const suffix = " copy";
    const prefix = source.name.slice(0, copyName.maxLength - suffix.length).replace(/[\uD800-\uDBFF]$/, "").trimEnd();
    copyName.value = prefix + suffix;
    copyName.setCustomValidity("");
    $("practice-copy-source").textContent = source.name + " · " + count + (count === 1 ? " rep" : " reps");
    const hasMatchups = source.reps.some(rep => rep.play);
    $("practice-copy-look").hidden = !hasMatchups;
    $("practice-copy-cards").hidden = !count;
    copyDefenses = hasMatchups ? practiceImportChoices(board(), book()).defenses : [];
    options(copyDefense, [["", "Keep existing defenses"], ...copyDefenses.map(({ key, name, group }) => [key, name + " · " + group])], "");
    options(copyPeriod, [["", "All linked reps"], ...practiceCopyPeriods(source)], "");
    updateCopyLook();
    show("practice-copy-dialog");
    copyName.select();
  });
  function closeCopy() {
    open();
    $("practice-copy").focus({ preventScroll: true });
  }
  $("practice-copy-close").addEventListener("click", closeCopy);
  $("practice-copy-dialog").addEventListener("cancel", event => {
    event.preventDefault();
    closeCopy();
  });
  copyName.addEventListener("input", () => copyName.setCustomValidity(""));
  copyDefense.addEventListener("change", updateCopyLook);
  copyPeriod.addEventListener("change", updateCopyLook);
  $("practice-copy-form").addEventListener("submit", event => {
    event.preventDefault();
    const name = copyName.value.trim();
    copyName.setCustomValidity(name ? "" : "Enter a name for the copy.");
    if (!copyName.reportValidity()) return;
    const source = current();
    const { reps, changes } = copyPlan();
    const duplicate = duplicatePracticeScript({ ...source, reps }, name);
    appendScript(duplicate);
    const message = "Created " + duplicate.name + "." + (changes ? ` Updated the defense on ${changes} ${changes === 1 ? "rep" : "reps"}.` : "");
    if (event.submitter === $("practice-copy-cards")) {
      banner(message);
      openCards();
      return;
    }
    open();
    banner(message);
    if (savedLocally) $("practice-scripts").focus({ preventScroll: true });
    else status.scrollIntoView({ block: "nearest" });
  });
  $("practice-sample").addEventListener("click", () => {
    const script = demoInstall();
    if (!current().reps.length && current().name === "New practice script") {
      script.id = activeID;
      updateScript(script);
    } else appendScript(script);
    banner("Demo install loaded. Open Staff install to preview the practice cards.");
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
  $("practice-run").addEventListener("click", () => showRep(current(), nextPlayableRep(current(), -1, 1)));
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
    const duplicate = duplicatePracticeRep(rep);
    const reps = [...script.reps];
    const index = reps.findIndex(item => item.id === rep.id);
    reps.splice(index, 1, rep, duplicate);
    updateScript({ ...script, reps });
    banner(rep.title + " duplicated.");
    open();
  });
  $("practice-rep-load").addEventListener("click", () => {
    const rep = edited();
    if (!rep?.play) return;
    saveRep(rep);
    $("practice-rep-dialog").close();
    loadDrawing(setupPracticeRep(current(), rep), { scriptID: current().id, repID: rep.id, title: rep.title });
  });
  $("practice-rep-replace").addEventListener("click", () => {
    const rep = edited();
    if (!rep) return;
    const linked = linkPracticeRep(rep, board());
    if (!linked) {
      $("practice-rep-matchup").textContent = "Choose a ball spot and distance that fit the board matchup.";
      return;
    }
    saveRep(linked);
    banner("Board drawing saved to " + rep.title + ".");
    open();
  });

  $("practice-print-open").addEventListener("click", openPrint);
  $("practice-print-focus").addEventListener("change", printPreview);
  $("practice-install-period").addEventListener("change", printPreview);
  $("practice-call-sheet-group").addEventListener("change", printPreview);
  $("practice-wristband-size").addEventListener("input", printPreview);
  $("practice-print").addEventListener("click", () => window.print());
  $("practice-print-back").addEventListener("click", () => open());

  $("practice-export-install").addEventListener("click", () => {
    const { script, rows } = selectedInstall();
    const focus = $("practice-print-focus").value;
    if (focus === "wristband") return;
    const notice = $("install-export-status");
    try {
      if (focus === "list") {
        downloadText(exportStem(script.name + " call sheet", "call-sheet") + ".html", renderCallSheetInstall(script, callSheetSections(rows)), "text/html;charset=utf-8");
        notice.textContent = "Call sheet ready. Open the downloaded HTML to print it.";
        return;
      }
      const cards = rows.map(({ rep, number }) => {
        const { setup, canvas, ...card } = installCard(script, rep, focus);
        return { ...card, number, diagram: canvas?.toDataURL("image/png"),
          clip: rep.replay ? captureInstallFilm(setup, simulate(setup, rep.replay)) : null };
      });
      downloadText(exportStem(script.name, "staff-install") + ".html", renderStaffInstall(script, cards), "text/html;charset=utf-8");
      notice.textContent = "Staff file ready. Open the downloaded HTML in a browser to step through the cards or play pinned film.";
    } catch {
      notice.textContent = "The staff file couldn’t be created. Try a smaller script or use Print or save PDF.";
    }
  });

  $("practice-download").addEventListener("click", () => {
    const script = current();
    downloadText(exportStem(script.name, "practice") + ".blitzpractice.json", serializePractice(script), "application/json");
  });
  function finishImport(script, { previewCards = false } = {}) {
    appendScript(script);
    banner(script.name + " imported as a new script.");
    if (previewCards) openCards();
    else open();
  }
  const practiceImport = mountPracticeImport({ board, book, show, back: open, complete: finishImport });
  const practiceDialog = $("practice-dialog");
  const cancelImport = $("practice-import-cancel");
  cancelImport.addEventListener("click", () => {
    pendingImport?.abort();
    cancelImport.hidden = true;
    banner("Import canceled.");
  });
  practiceDialog.addEventListener("close", () => {
    if (pendingImport) {
      pendingImport.abort();
      cancelImport.hidden = true;
      banner();
    }
  });
  $("practice-import").addEventListener("click", () => $("practice-file").click());
  $("practice-file").addEventListener("change", async event => {
    const file = event.target.files[0];
    event.target.value = "";
    if (!file) return;
    pendingImport?.abort();
    const request = new AbortController();
    pendingImport = request;
    const canReview = () => !request.signal.aborted && practiceDialog.open;
    const isCSV = /\.csv$/i.test(file.name) || file.type === "text/csv";
    const isWorkbook = /\.xlsx$/i.test(file.name) || file.type === "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
    const isPDF = /\.pdf$/i.test(file.name) || file.type === "application/pdf";
    const isPhoto = /\.(?:jpe?g|png|webp|hei[cf])$/i.test(file.name) || /^image\/(?:jpeg|png|webp|hei[cf])$/i.test(file.type);
    const documentType = isPDF ? "PDF" : isPhoto ? "Photo" : "";
    try {
      if (file.size > PRACTICE_FILE_LIMIT) {
        banner("Choose a practice file up to 6 MB.", true);
        return;
      }
      cancelImport.hidden = !documentType;
      if (documentType) {
        banner(isPDF ? "Reading practice PDF…" : "Opening practice photo…");
        const { readPracticeDocument } = await import("./practice-ocr.js?rev=84");
        if (!canReview()) return;
        const table = await readPracticeDocument(file, documentType, {
          signal: request.signal,
          progress: message => { if (canReview()) banner(message); }
        });
        if (!canReview()) return;
        banner();
        practiceImport.openDocument(table, file.name.replace(/\.[^.]+$/, ""), documentType);
        return;
      }
      const data = isWorkbook ? await file.arrayBuffer() : await file.text();
      if (!canReview()) return;
      if (isWorkbook) {
        const { readPracticeWorkbook } = await import("./practice-xlsx.js?rev=84");
        if (!canReview()) return;
        practiceImport.openWorkbook(readPracticeWorkbook(data), file.name.replace(/\.xlsx$/i, ""));
        return;
      }
      if (isCSV) {
        practiceImport.openCSV(data, file.name.replace(/\.csv$/i, ""));
        return;
      }
      const raw = JSON.parse(data);
      if (Array.isArray(raw?.script?.reps) && raw.script.reps.some(rep => rep?.play && !validEdgeSetup(rep.play))) {
        banner("Invalid run-edge profile or conflicting edge setting. Check the practice file.", true);
        return;
      }
      const script = importPractice(raw);
      if (!script) {
        banner("Choose a Blitz Board practice file.", true);
        return;
      }
      finishImport(script);
    } catch (error) {
      if (!canReview()) return;
      banner(isCSV || isWorkbook || documentType ? error.message : "This file couldn’t be read as a Blitz Board practice script.", true);
    } finally {
      if (pendingImport === request) {
        pendingImport = null;
        cancelImport.hidden = true;
      }
    }
  });

  return { open, step, replaceDrawing, createFromLooks, pinFilm };
}
