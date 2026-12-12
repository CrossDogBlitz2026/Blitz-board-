import {
  CHART_LIMIT, DOWN_DISTANCE, LOOK_LIMIT, LOOK_REPS, SCOUT_SCOPES, TEST_LIMIT,
  filmCounts, gamePlan, parseScoutChart, planChoices, practicePriority, prepareGamePlan, readGamePlans,
  replaceScoutCall, sampleGamePlan, scopeLooks, scoutLook, sortedLooks, unavailableScoutCalls, weightedEvidence
} from "./game-plan.js?rev=88";
import { analyzePlan } from "./analysis.js?rev=88";
import { HASHES, downAndDistance, fieldPosition, fieldSpotChoices, gameSituation } from "./situation.js?rev=88";

const $ = id => document.getElementById(id);
const countText = (count, noun) => count.toLocaleString() + " " + noun + (count === 1 ? "" : "s");
const share = (amount, total) => total ? (100 * amount / total).toFixed(1).replace(/\.0$/, "") + "%" : "—";
const lookingAt = look => fieldPosition(look.ballOn) + " · " + downAndDistance(gameSituation(look)) + " · " + HASHES[look.hash].name;
const stats = [
  ["Situational stop rate", "stop", "reps", "rate", 1],
  ["Explosives allowed", "explosive", "reps", "rate", -1],
  ["Yards allowed per snap", "yards", "reps", "yards", -1],
  ["QB pressure", "pressure", "dropback", "rate", 1],
  ["Quick pressure", "quick", "dropback", "rate", 1],
  ["3rd/4th-down stop rate", "moneyStop", "money", "rate", 1],
  ["Unblocked pressure", "free", "dropback", "rate", 1],
  ["Sack rate", "sack", "dropback", "rate", 1],
  ["Run stuff rate", "stuff", "run", "rate", 1],
  ["Interception rate", "interception", "dropback", "rate", 1]
];

function node(tag, text, className) {
  const element = document.createElement(tag);
  if (text) element.textContent = text;
  if (className) element.className = className;
  return element;
}

function button(text, style, click) {
  const element = node("button", text, "button " + style);
  element.type = "button";
  element.addEventListener("click", click);
  return element;
}

function options(select, items, current) {
  const groups = new Map();
  const children = [];
  for (const { key, name, group } of items) {
    const option = new Option(name, key, false, key === current);
    if (!group) { children.push(option); continue; }
    if (!groups.has(group)) {
      const section = document.createElement("optgroup");
      section.label = group;
      groups.set(group, section);
      children.push(section);
    }
    groups.get(group).append(option);
  }
  if (current && !items.some(item => item.key === current)) {
    const stale = new Option("Saved call unavailable", current, false, true);
    stale.disabled = true;
    children.unshift(stale);
  }
  select.replaceChildren(...children);
}

function rateValue(sum, stat) {
  const [, number, base, unit] = stat;
  return sum[base] ? sum[number] / sum[base] * (unit === "rate" ? 100 : 1) : null;
}

function statText(value, unit) {
  if (value === null) return "—";
  return value.toFixed(unit === "rate" ? 1 : 2) + (unit === "rate" ? "%" : "");
}

function metricRows(target, rows, totals) {
  $(target).replaceChildren(...rows.map(stat => {
    const [name, , , unit, preferred] = stat;
    const a = rateValue(totals.a, stat), b = rateValue(totals.b, stat);
    const delta = a === null || b === null ? null : Number((b - a).toFixed(unit === "rate" ? 1 : 2));
    const change = delta === null ? "—" : (delta > 0 ? "+" : delta < 0 ? "−" : "") + Math.abs(delta).toFixed(unit === "rate" ? 1 : 2)
      + (unit === "rate" ? " pp" : " yd");
    const row = document.createElement("tr");
    const label = node("th", name);
    label.scope = "row";
    const cell = (name, text) => {
      const value = document.createElement("td");
      const caption = node("span", name, "plan-compact-label");
      caption.setAttribute("aria-hidden", "true");
      value.append(caption, document.createTextNode(text));
      return value;
    };
    const deltaCell = cell("Change", change);
    deltaCell.dataset.change = delta && delta * preferred > 0 ? "improved" : delta && delta * preferred < 0 ? "worse" : "flat";
    row.append(label, cell("Baseline", statText(a, unit)), cell("Alternate", statText(b, unit)), deltaCell);
    return row;
  }));
}

function csvCell(value) {
  if (value === null || value === undefined) return "";
  let text = String(value);
  if (typeof value === "string" && /^[\s]*[=+@\-]/.test(text)) text = "'" + text;
  return '"' + text.replaceAll('"', '""') + '"';
}

function downloadCSV(name, rows) {
  const blob = new Blob([rows.map(row => row.map(csvCell).join(",")).join("\r\n") + "\r\n"], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.download = name;
  link.href = url;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function mountGamePlan({ read, persist, board, book, show, watch, makePractice }) {
  const saved = read();
  let plans = readGamePlans(saved?.plans);
  let activeID = plans.some(plan => plan.id === saved?.activeID) ? saved.activeID : plans[0]?.id;
  let report = null;
  let editing = null;
  let undo = null;
  let expanded = false;
  let runID = 0;
  let runController;
  let running = false;
  let storageOK = true;
  const dialog = $("game-plan-dialog");
  const active = () => plans.find(plan => plan.id === activeID);
  const choices = () => planChoices(board(), book());

  function newPlan(name) {
    const plan = gamePlan(name);
    plan.alternate = board().defenseCall === "overload" ? "stock:quarters" : "stock:overload";
    return plan;
  }

  function announce(text = "", error = false) {
    const status = $("plan-status");
    const message = [text, storageOK ? "" : "Browser storage is full or unavailable. This plan is open for this session."].filter(Boolean).join(" ");
    status.hidden = !message;
    status.textContent = message;
    status.classList.toggle("plan-error", error || !storageOK);
    $("plan-undo").hidden = !undo;
  }

  function save() {
    storageOK = persist({ activeID, plans });
  }

  function clearReport() {
    report = null;
    $("plan-results").hidden = true;
    $("plan-result-looks").replaceChildren();
  }

  function update(next, notice = "", restore = null) {
    plans = plans.map(plan => plan.id === next.id ? next : plan);
    undo = restore;
    clearReport();
    save();
    render();
    announce(notice);
  }

  function activate(id, message = "", preserveUndo = false) {
    activeID = id;
    clearReport();
    expanded = false;
    if (!preserveUndo) undo = null;
    save();
    render();
    announce(message);
  }

  function append(plan, message) {
    plans = [...plans, plan];
    activate(plan.id, message);
  }

  function testView(plan, list) {
    const scoped = sortedLooks(scopeLooks(plan.looks, plan.scope));
    const tested = scoped.slice(0, TEST_LIMIT);
    const offense = new Map(list.offenses.map(choice => [choice.key, choice]));
    const blocked = tested.find(look => offense.get(look.offense)?.type !== look.type);
    const missingDefenses = ["baseline", "alternate"].filter(slot => !list.defenses.some(choice => choice.key === plan[slot]));
    const validDefenses = !missingDefenses.length && plan.baseline !== plan.alternate;
    return { scoped, tested, blocked, validDefenses, missingDefenses };
  }

  function fingerprint(plan, list, tested) {
    const refs = new Set([plan.baseline, plan.alternate, ...tested.map(look => look.offense)]);
    const selected = [...list.offenses, ...list.defenses].filter(choice => refs.has(choice.key));
    const current = board();
    const drawn = refs.has("board") ? [current.hash, current.hashProfile, current.defense, current.defensePackage, current.runFront, current.runEdge, current.edgeProfile, current.customDefense] : null;
    const stockPersonnel = [plan.baseline, plan.alternate].some(key => key.startsWith("stock:"))
      ? [current.defensePackage, current.defense.map(p => [p.id, p.defenderType])] : null;
    return JSON.stringify([plan.id, plan.hashProfile, plan.scope, plan.baseline, plan.alternate, plan.looks,
      selected.map(choice => [choice.key, choice.name, choice.entry?.play]), drawn, stockPersonnel]);
  }

  function renderChart(plan, list) {
    const ordered = sortedLooks(plan.looks);
    const counts = filmCounts(ordered);
    const money = filmCounts(scopeLooks(ordered, "money"));
    $("plan-chart-title").textContent = plan.source === "example" ? "Example chart" : "Scout chart";
    $("plan-chart-count").textContent = countText(counts.snaps, plan.source === "example" ? "example snap" : "charted snap")
      + " · " + countText(ordered.length, "look");
    $("plan-scout-metrics").hidden = !ordered.length;
    $("plan-run-share").textContent = share(counts.run, counts.snaps) + " · " + counts.run.toLocaleString();
    $("plan-pass-share").textContent = share(counts.pass, counts.snaps) + " · " + counts.pass.toLocaleString();
    $("plan-money-share").textContent = share(money.snaps, counts.snaps) + " · " + money.snaps.toLocaleString();
    $("plan-empty").hidden = Boolean(ordered.length);
    $("plan-chart-details").hidden = !ordered.length;
    $("plan-splits").hidden = !ordered.length;
    const repairs = unavailableScoutCalls(ordered, list.offenses);
    $("plan-repair-notice").hidden = !repairs.length;
    $("plan-repair-count").textContent = countText(repairs.length, "scout call") + (repairs.length === 1 ? " needs" : " need") + " a replacement.";
    $("plan-split-rows").replaceChildren(...DOWN_DISTANCE.map(([scope, name]) => {
      const split = filmCounts(scopeLooks(ordered, scope));
      const row = document.createElement("tr");
      const heading = node("th", name);
      heading.scope = "row";
      row.append(heading, node("td", String(split.snaps)),
        node("td", split.snaps ? share(split.run, split.snaps) + " (" + split.run + ")" : "—"),
        node("td", split.snaps ? share(split.pass, split.snaps) + " (" + split.pass + ")" : "—"));
      return row;
    }));
    $("plan-chart-list-title").textContent = "Edit chart · " + countText(ordered.length, "look");
    $("plan-add-look").disabled = ordered.length >= LOOK_LIMIT;
    const limit = expanded ? ordered.length : 10;
    const names = new Map(list.offenses.map(choice => [choice.key, choice]));
    $("plan-show-all").hidden = ordered.length <= 10;
    $("plan-show-all").textContent = expanded ? "Show first 10" : "Show all " + ordered.length + " looks";
    $("plan-look-list").replaceChildren(...ordered.slice(0, limit).map(look => {
      const current = names.get(look.offense);
      const row = node("li", "", "plan-mini-look");
      const body = document.createElement("div");
      const title = current?.name || look.name;
      const situation = lookingAt(look);
      const change = current?.type === look.type ? "" : " · Reassign this call";
      body.append(node("p", title), node("p", situation + change, "plan-mini-situation"));
      const edit = button("Edit", "plain", () => openLook(look));
      edit.setAttribute("aria-label", "Edit " + title + " · " + situation);
      row.append(body, node("span", countText(look.snaps, "snap"), "plan-snap-count"), edit);
      return row;
    }));
  }

  function render() {
    const plan = active();
    const list = choices();
    options($("plan-select"), plans.map(item => ({ key: item.id, name: item.name })), plan.id);
    $("plan-name").value = plan.name;
    $("plan-profile").value = plan.hashProfile;
    options($("plan-baseline"), list.defenses, plan.baseline);
    options($("plan-alternate"), list.defenses, plan.alternate);
    options($("plan-scope"), Object.entries(SCOUT_SCOPES).map(([key, name]) => ({ key, name })), plan.scope);
    renderChart(plan, list);
    const { scoped, tested, blocked, validDefenses, missingDefenses } = testView(plan, list);
    const defenseAction = missingDefenses.length === 2 ? "Choose available calls for both defenses."
      : missingDefenses.length ? "Choose an available " + missingDefenses[0] + " defense."
      : "Choose two different defensive calls.";
    for (const slot of ["baseline", "alternate"]) {
      $("plan-" + slot).setAttribute("aria-invalid", String(missingDefenses.includes(slot)));
    }
    const used = filmCounts(tested).snaps, available = filmCounts(scoped).snaps;
    const limit = tested.length < scoped.length ? " of " + scoped.length : "";
    $("plan-run").disabled = running || !tested.length || Boolean(blocked) || !validDefenses;
    $("plan-test-count").textContent = !tested.length ? "Add a look in this situation to compare the calls."
      : blocked ? "Replace " + blocked.name + " in the scout chart before running this comparison."
      : !validDefenses ? defenseAction
      : "Testing " + tested.length + limit + " looks · " + used.toLocaleString() + " of " + available.toLocaleString()
        + (plan.source === "example" ? " example snaps" : " charted snaps") + " in this view.";
    if (report && report.key !== fingerprint(plan, list, tested)) clearReport();
  }

  function open() {
    if (!active()) {
      const plan = newPlan();
      plans = [...plans, plan];
      activeID = plan.id;
    }
    render();
    if (!storageOK) announce();
    show("game-plan-dialog");
  }

  function selectedRepair(offenses) {
    const id = $("plan-repair-source").value;
    return unavailableScoutCalls(active().looks, offenses).find(item => item.id === id);
  }

  function renderReplacement() {
    const { offenses } = choices();
    const source = selectedRepair(offenses);
    if (!source) return;
    const kind = active().source === "example" ? "example snap" : "charted snap";
    $("plan-repair-impact").textContent = countText(source.count, "look") + " · " + countText(source.snaps, kind)
      + ". Choose a " + source.type + " call. Matching situations combine their snap counts.";
    options($("plan-repair-target"), [
      { key: "", name: "Choose a replacement call" }, ...offenses.filter(choice => choice.type === source.type)
    ], "");
    $("plan-repair-error").hidden = true;
  }

  function openRepair() {
    const { offenses } = choices();
    const sources = unavailableScoutCalls(active().looks, offenses);
    if (!sources.length) return;
    options($("plan-repair-source"), sources.map(source => ({
      key: source.id, name: source.name + " · " + (source.type === "run" ? "Run" : "Pass") + " · " + countText(source.count, "look")
    })), sources[0].id);
    renderReplacement();
    show("plan-repair-dialog");
  }

  function closeRepair() {
    open();
    if (!$("plan-repair-notice").hidden) $("plan-open-repair").focus();
  }

  function saveRepair(event) {
    event.preventDefault();
    const plan = active();
    const { offenses } = choices();
    const source = selectedRepair(offenses);
    if (!source) return closeRepair();
    const replacement = offenses.find(choice => choice.key === $("plan-repair-target").value);
    try {
      const { looks, combined } = replaceScoutCall(plan.looks, source, replacement);
      const notice = countText(source.count, "look") + " updated with " + replacement.name + "."
        + (combined ? " " + countText(combined, "matching look") + " combined." : "");
      update({ ...plan, looks }, notice, () => update(plan, "Previous chart restored."));
      closeRepair();
    } catch (error) {
      $("plan-repair-error").textContent = error.message;
      $("plan-repair-error").hidden = false;
    }
  }

  function openLook(look) {
    const plan = active();
    const list = choices();
    const spot = gameSituation(board());
    editing = look?.id || null;
    $("plan-look-title").textContent = editing ? "Edit scout look" : "Add scout look";
    options($("plan-look-offense"), [{ key: "", name: "Choose an offensive call" }, ...list.offenses], look?.offense || "");
    options($("plan-look-ball"), fieldSpotChoices(look?.ballOn ?? spot.ballOn).map(([key, name]) => ({ key: String(key), name })),
      String(look?.ballOn ?? spot.ballOn));
    $("plan-look-hash").value = look?.hash || spot.hash;
    $("plan-look-down").value = look?.down || spot.down;
    $("plan-look-distance").value = look?.toGo ?? spot.toGo;
    $("plan-look-count-label").textContent = plan.source === "example" ? "Example snaps" : "Snaps charted on film";
    $("plan-look-snaps").value = look?.snaps || 1;
    $("plan-look-remove").hidden = !editing;
    $("plan-look-error").hidden = true;
    $("plan-look-distance").max = String(100 - Number($("plan-look-ball").value));
    show("plan-look-dialog");
  }

  function saveLook(event) {
    event.preventDefault();
    const plan = active();
    const choice = choices().offenses.find(item => item.key === $("plan-look-offense").value);
    try {
      const added = scoutLook(choice, {
        ballOn: $("plan-look-ball").value, toGo: $("plan-look-distance").value, hash: $("plan-look-hash").value,
        down: $("plan-look-down").value, snaps: $("plan-look-snaps").value
      }, editing || undefined);
      const looks = plan.looks.filter(look => look.id !== editing);
      const match = looks.find(look => ["offense", "ballOn", "down", "toGo", "hash"].every(key => look[key] === added[key]));
      if (match) throw new Error("This look is already in the chart. Edit its snap count there.");
      if (looks.length >= LOOK_LIMIT) throw new Error("This plan already has 120 looks.");
      update({ ...plan, looks: [...looks, added] }, editing ? "Scout look updated." : "Scout look added.");
      $("plan-chart-details").open = true;
      open();
    } catch (error) {
      $("plan-look-error").textContent = error.message;
      $("plan-look-error").hidden = false;
    }
  }

  function importChart(text, name) {
    try {
      const plan = newPlan(name || "Imported scout plan");
      plan.hashProfile = active().hashProfile;
      plan.looks = parseScoutChart(text, choices().offenses);
      $("plan-import-details").open = false;
      $("plan-csv").value = "";
      append(plan, "Imported " + countText(filmCounts(plan.looks).snaps, "snap") + " into a new plan.");
    } catch (error) {
      announce(error.message, true);
      $("plan-status").scrollIntoView({ block: "nearest" });
    }
  }

  function setRunning(value) {
    running = value;
    $("plan-controls").disabled = value;
    $("plan-cancel").hidden = !value;
    $("plan-run").disabled = value;
  }

  function cancel() {
    if (!running) return;
    runID++;
    runController?.abort();
    runController = null;
    setRunning(false);
    render();
    announce("Comparison canceled.");
  }

  function resultLook(row) {
    const item = document.createElement("details");
    item.className = "plan-result-look";
    const heading = document.createElement("summary");
    const title = row.setup.a.offenseLabel?.name || row.look.name;
    heading.append(node("span", title), node("span", lookingAt(row.look)), node("span", countText(row.look.snaps, "snap")));
    const comparison = node("div", "", "plan-look-comparison");
    for (const [key, name] of [["a", "Baseline"], ["b", "Alternate"]]) {
      const stats = row[key];
      const segment = document.createElement("div");
      const watchRep = button("Watch " + name.toLowerCase(), "outline", () => watch(row.setup[key], row.replay.seed));
      watchRep.setAttribute("aria-label", "Watch " + name.toLowerCase() + " vs. " + title);
      segment.append(node("p", name, "plan-side-title"),
        node("p", stats.stop + "/" + stats.reps + " stops · " + countText(stats.explosive, "explosive")),
        node("p", row.replay[key], "plan-replay-title"), watchRep);
      comparison.append(segment);
    }
    item.append(heading, comparison);
    return item;
  }

  function showReport() {
    const plan = active();
    const { rows, names, scopedCount } = report;
    const totals = { a: weightedEvidence(rows, "a"), b: weightedEvidence(rows, "b") };
    const snaps = filmCounts(rows.map(row => row.look)).snaps;
    $("plan-results-count").textContent = countText(rows.length * LOOK_REPS, "matched pair") + " · "
      + snaps.toLocaleString() + " of " + scopedCount.toLocaleString() + (plan.source === "example" ? " example snaps covered" : " charted snaps covered");
    $("plan-label-a").textContent = "Baseline · " + names.a;
    $("plan-label-b").textContent = "Alternate · " + names.b;
    metricRows("plan-metrics", stats.slice(0, 5), totals);
    metricRows("plan-extra-metrics", stats.slice(5), totals);
    options($("plan-practice-defense"), [{ key: "a", name: names.a }, { key: "b", name: names.b }], "a");
    $("plan-result-looks").replaceChildren(...rows.map(resultLook));
    $("plan-results").hidden = false;
    $("plan-results-title").focus();
  }

  async function run() {
    const plan = active();
    const list = choices();
    const { scoped, tested, blocked, validDefenses } = testView(plan, list);
    if (running || !tested.length || blocked || !validDefenses) return;
    const currentRun = ++runID;
    runController = new AbortController();
    const key = fingerprint(plan, list, tested);
    clearReport();
    undo = null;
    setRunning(true);
    announce("Testing " + countText(tested.length, "look") + "…");
    try {
      const matchups = prepareGamePlan(board(), plan, list, tested);
      const rows = await analyzePlan(matchups.rows, {
        signal: runController.signal,
        onProgress: ({ index, count }) => announce("Testing look " + (index + 1) + " of " + tested.length + " · pair " + count + " of " + LOOK_REPS + ".")
      });
      if (!rows || currentRun !== runID || !dialog.open) return;
      report = { key, rows, names: matchups.names, scopedCount: filmCounts(scoped).snaps };
      announce("Comparison complete.");
      showReport();
    } catch (error) {
      if (currentRun === runID) announce(error.message || "The comparison could not finish.", true);
    } finally {
      if (currentRun === runID) {
        runController = null;
        setRunning(false);
        render();
      }
    }
  }

  function buildPractice() {
    if (!report) return;
    const side = $("plan-practice-defense").value;
    const plan = active();
    const title = plan.name + " · " + report.names[side];
    const planned = [...report.rows].sort((a, b) => practicePriority(b, side) - practicePriority(a, side)).map(row => ({
      setup: row.setup[side], title: row.setup[side].offenseLabel?.name || row.look.name, seed: row.replay.seed,
      cue: countText(row.look.snaps, plan.source === "example" ? "example snap" : "charted snap") + " · " + lookingAt(row.look)
    }));
    makePractice(title, plan.hashProfile, planned);
  }

  function exportReport() {
    if (!report) return;
    const plan = active();
    const rows = [["plan", "chart_source", "scope", "offense", "down", "to_go", "ball_on", "hash", "hash_spacing", "chart_snaps", "available_chart_snaps",
      "defense_slot", "defense", "sim_reps", "yards_allowed", "stops", "explosives", "late_down_reps", "late_down_stops", "dropbacks",
      "pressures", "quick_pressures", "unblocked_pressures", "sacks", "designed_runs", "run_stuffs", "interceptions"]];
    for (const row of report.rows) {
      const { look } = row;
      for (const [key, name] of [["a", "Baseline"], ["b", "Alternate"]]) {
        const v = row[key];
        rows.push([plan.name, plan.source, plan.scope, row.setup[key].offenseLabel?.name || look.name,
          look.down, look.toGo, look.ballOn, look.hash, plan.hashProfile, look.snaps, report.scopedCount,
          name, report.names[key], v.reps, Number(v.yards.toFixed(2)),
          v.stop, v.explosive, v.money, v.moneyStop, v.dropback, v.pressure, v.quick, v.free, v.sack, v.run, v.stuff, v.interception]);
      }
    }
    downloadCSV("blitz-board-game-plan.csv", rows);
  }

  $("plan-select").addEventListener("change", event => activate(event.target.value));
  $("plan-new").addEventListener("click", () => {
    append(newPlan(), "New game plan created.");
    $("plan-settings").open = true;
    $("plan-name").focus();
    $("plan-name").select();
  });
  $("plan-name").addEventListener("change", event => {
    const plan = active();
    update({ ...plan, name: event.target.value.trim() || plan.name });
  });
  for (const [id, key] of [["plan-profile", "hashProfile"], ["plan-baseline", "baseline"], ["plan-alternate", "alternate"], ["plan-scope", "scope"]]) {
    $(id).addEventListener("change", event => update({ ...active(), [key]: event.target.value }));
  }
  $("plan-remove").addEventListener("click", () => {
    const removed = active();
    plans = plans.filter(plan => plan.id !== removed.id);
    if (!plans.length) plans = [newPlan()];
    undo = () => append(removed, "Game plan restored.");
    activate(plans[0].id, removed.name + " removed.", true);
  });
  $("plan-undo").addEventListener("click", () => undo?.());
  $("plan-open-repair").addEventListener("click", openRepair);
  $("plan-repair-source").addEventListener("change", renderReplacement);
  $("plan-repair-target").addEventListener("change", () => { $("plan-repair-error").hidden = true; });
  $("plan-repair-close").addEventListener("click", closeRepair);
  $("plan-repair-dialog").addEventListener("cancel", event => { event.preventDefault(); closeRepair(); });
  $("plan-repair-form").addEventListener("submit", saveRepair);
  $("plan-add-look").addEventListener("click", () => openLook());
  $("plan-example").addEventListener("click", () => {
    const sample = sampleGamePlan(choices().offenses);
    sample.alternate = newPlan().alternate;
    append(sample, "Example chart loaded.");
  });
  $("plan-show-all").addEventListener("click", () => {
    expanded = !expanded;
    renderChart(active(), choices());
  });
  $("plan-look-close").addEventListener("click", open);
  $("plan-look-dialog").addEventListener("cancel", event => { event.preventDefault(); open(); });
  $("plan-look-form").addEventListener("submit", saveLook);
  $("plan-look-ball").addEventListener("change", event => {
    const distance = $("plan-look-distance");
    distance.max = String(Number((100 - Number(event.target.value)).toFixed(2)));
    if (Number(distance.value) > Number(distance.max)) distance.value = distance.max;
  });
  $("plan-look-remove").addEventListener("click", () => {
    const plan = active();
    const removed = plan.looks.find(look => look.id === editing);
    if (!removed) return;
    update({ ...plan, looks: plan.looks.filter(look => look.id !== editing) }, removed.name + " removed.",
      () => update({ ...active(), looks: [...active().looks, removed] }, "Scout look restored."));
    open();
  });
  $("plan-template").addEventListener("click", () => downloadCSV("blitz-board-scout-template.csv", [["offense", "down", "to_go", "ball_on", "hash", "snaps"]]));
  $("plan-import-paste").addEventListener("click", () => importChart($("plan-csv").value, ""));
  $("plan-import-file").addEventListener("click", () => $("plan-file").click());
  $("plan-file").addEventListener("change", async event => {
    const file = event.target.files[0];
    event.target.value = "";
    if (!file) return;
    if (file.size > CHART_LIMIT) { announce("Choose a CSV of scout looks up to 240 KB.", true); return; }
    try {
      const text = await file.text();
      if (dialog.open) importChart(text, file.name.replace(/\.csv$/i, "").trim().slice(0, 70));
    } catch {
      if (dialog.open) announce("This file could not be read. Save it as CSV and try again.", true);
    }
  });
  $("plan-run").addEventListener("click", run);
  $("plan-cancel").addEventListener("click", cancel);
  $("plan-results-csv").addEventListener("click", exportReport);
  $("plan-practice").addEventListener("click", buildPractice);
  dialog.addEventListener("close", () => { if (!dialog.open) cancel(); });
  return { open };
}
