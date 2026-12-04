import {
  FIELD, STEP, GAPS, ZONES, ELIGIBLE, OFFENSIVE_CALLS, DEFENSIVE_CALLS,
  PROTECTIONS, QB_RESPONSES, STUNTS, RUSH_MOVES, PERSONNEL, FORMATIONS,
  createPlay, makeOffense, makeDefense, changePersonnel, pickFormation, callFitsPersonnel,
  clamp, clampPoint, defaultGap, defaultMan, defaultZone, zonePoint, defensePath, routeTemplate, simulate,
  protectionJob, canUseProtection, protectionFront, applyStunt, blockingPoint, blockingPath
} from "./simulation.js?rev=3";
import { NFL_RATES, summarizeReps } from "./rep-stats.js";

const $ = id => document.getElementById(id);
const canvas = $("field");
const ctx = canvas.getContext("2d");
const colors = {
  offense: "#ffcd77", defense: "#81f2c5", zone: "#aabefb", spy: "#eab5fb",
  offenseFill: "#533e21", defenseFill: "#184536", offenseStroke: "#d9ad66", defenseStroke: "#76d8b4"
};
const draftKey = "blitz-board-draft-v1";
const bookKey = "blitz-board-playbook-v1";
let storageAvailable = true;
const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const playerOrigin = player => [player.x, player.y];
const copy = value => JSON.parse(JSON.stringify(value));
const formatTime = time => time.toFixed(2) + " s";
const optionPairs = object => Object.entries(object).map(([value, option]) => [value, option.name]);
const REP_COUNT = 32;
const repSeeds = Array.from({ length: REP_COUNT }, (_, index) => Math.imul(index + 1, 0x9e3779b1) >>> 0);
const percent = ratio => (ratio * 100).toFixed(1) + "%";
const rate = (count, total) => total ? percent(count / total) : "—";
const avg = (sum, count, units = "") => count ? (sum / count).toFixed(2) + units : "—";
const quickRoutes = [["", "Choose a route"], ["streak", "Streak"], ["slant", "Slant"], ["out", "Out"], ["in", "Dig"], ["post", "Post"], ["corner", "Corner"], ["flat", "Flat"], ["curl", "Curl"], ["cross", "Crosser"]];

function readStorage(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}

function writeStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    storageAvailable = false;
    return false;
  }
}

function validPlay(candidate) {
  return Boolean(candidate && OFFENSIVE_CALLS[candidate.offenseCall] && DEFENSIVE_CALLS[candidate.defenseCall]
    && Array.isArray(candidate.offense) && candidate.offense.length === 11
    && Array.isArray(candidate.defense) && candidate.defense.length === 11);
}

const savedDraft = readStorage(draftKey, null);
const savedBook = readStorage(bookKey, []);
let play = validPlay(savedDraft) ? savedDraft : createPlay("mesh", "doubleA");
let playbook = Array.isArray(savedBook) ? savedBook.filter(entry => entry.id && typeof entry.name === "string" && validPlay(entry.play)) : [];
let side = "defense";
let selected = { offense: "X", defense: "MIKE" };
let mode = "draw";
let gesture = null;
let history = [];
let preview = null;
let time = 0;
let playing = false;
let frameHandle = 0;
let lastFrame = null;
let view = { width: 0, height: 0, insetX: 15, insetY: 11, scaleX: 1, scaleY: 1 };
let resultKey = "";
let reviewedPreview = null;
let noticeTimer = 0;

function makeOptions(select, pairs, value) {
  select.replaceChildren(...pairs.map(([key, label]) => new Option(label, key, false, String(key) === String(value))));
}

function addSelect(text, options, value, onChange) {
  const label = document.createElement("label");
  label.className = "input-label";
  const title = document.createElement("span");
  title.textContent = text;
  const select = document.createElement("select");
  makeOptions(select, options, value);
  select.addEventListener("change", () => onChange(select.value));
  label.append(title, select);
  return label;
}

function makeButton(label, classes, callback) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = classes;
  button.textContent = label;
  button.addEventListener("click", callback);
  return button;
}

function notify(message) {
  const banner = $("notification");
  banner.textContent = message;
  banner.hidden = false;
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => { banner.hidden = true; }, 3100);
}

function selectedPlayer() {
  return play[side].find(player => player.id === selected[side]);
}

function choosePlayer(nextSide, id) {
  side = nextSide;
  if (id) selected[side] = id;
  updateEditor();
  drawField();
}

function saveDraft() {
  writeStorage(draftKey, play);
}

function stopPlayback() {
  playing = false;
  lastFrame = null;
  if (frameHandle) cancelAnimationFrame(frameHandle);
  frameHandle = 0;
}

function invalidatePlayback() {
  stopPlayback();
  preview = null;
  reviewedPreview = null;
  $("play-breakdown").hidden = true;
  $("replay-rep").hidden = true;
  time = 0;
  resultKey = "";
}

function canTarget(id, matchup = play) {
  const player = matchup.offense.find(player => player.id === id);
  return player && player.kind === "route" && player.path.length && protectionJob(matchup, id) !== "block";
}

function changed(action, editedSide) {
  history.push(copy(play));
  if (history.length > 50) history.shift();
  action();
  if (editedSide === "offense") play.customOffense = true;
  if (editedSide === "defense") play.customDefense = true;
  if (play.qbRead !== "auto" && !canTarget(play.qbRead)) play.qbRead = "auto";
  invalidatePlayback();
  saveDraft();
  refresh();
}

function undo() {
  if (!history.length) return;
  play = history.pop();
  invalidatePlayback();
  saveDraft();
  refresh();
}

function loadOffense(call) {
  play.offenseCall = call;
  play.offense = makeOffense(call, play.personnel, play.formation);
  play.customOffense = false;
  play.qbRead = "auto";
}

function loadDefense(call) {
  play.defenseCall = call;
  play.defense = makeDefense(call);
  play.customDefense = false;
}

function updateMatchup() {
  const personnel = play.personnel || "11";
  const offenseOptions = optionPairs(OFFENSIVE_CALLS).filter(([id]) => callFitsPersonnel(id, personnel)).map(([id, label]) => [
    id, label + (id === play.offenseCall && play.customOffense ? " (edited)" : "")
  ]);
  const defenseOptions = optionPairs(DEFENSIVE_CALLS).map(([id, label]) => [
    id, label + (id === play.defenseCall && play.customDefense ? " (edited)" : "")
  ]);
  makeOptions($("offense-call"), offenseOptions, play.offenseCall);
  makeOptions($("defense-call"), defenseOptions, play.defenseCall);
  const isRun = OFFENSIVE_CALLS[play.offenseCall].type === "run";
  makeOptions($("personnel"), optionPairs(PERSONNEL), personnel);
  makeOptions($("formation"), optionPairs(FORMATIONS).filter(([id]) => pickFormation(personnel, id) === id), pickFormation(personnel, play.formation));
  makeOptions($("protection"), optionPairs(PROTECTIONS).filter(([id]) => canUseProtection(play, id)), play.protection);
  makeOptions($("qb-response"), optionPairs(QB_RESPONSES), play.qbResponse || "balanced");
  makeOptions($("protection-point"), [["auto", "Auto-detect the front"], ...play.defense.map(p => [p.id, p.label + " · " + p.name])], play.protectionPoint || "auto");
  $("rep-mode").value = play.repMode || "varied";
  $("down").value = String(play.down || 1);
  $("to-go").value = String(play.toGo || 10);
  makeOptions($("stunt"), [["", "Choose a stunt"], ...optionPairs(STUNTS)], "");
  for (const id of ["protection", "qb-response", "protection-point", "compare-protections"]) $(id).disabled = isRun;
  $("protection-label").textContent = isRun ? "Pass protection (pass plays)" : "Pass protection";
  const callout = $("protection-callout");
  callout.hidden = isRun;
  if (!isRun) {
    const front = protectionFront(play);
    const cover = front.scheme.slide === "man" ? "5-0 man" : (front.scheme.slide === "full" ? "Full" : "Half") + " slide " + (front.direction > 0 ? "right" : "left");
    const count = play.offense.filter(p => p.id !== "QB" && (p.kind === "block" || protectionJob(play, p.id))).length;
    callout.textContent = cover + " · " + count + " in protection" + (front.point ? " · Point " + front.point.label : "");
  }
  $("saved-count").textContent = playbook.length ? String(playbook.length) : "";
}

function setDefenseKind(player, kind) {
  changed(() => {
    if (player.kind === "spy" || kind === "spy") player.path = [];
    player.kind = kind;
    if (kind === "blitz") {
      player.gap ||= defaultGap(player);
      player.delay ??= 0;
    } else if (kind === "man") {
      player.target ||= defaultMan(player);
    } else if (kind === "zone") {
      player.zone ||= defaultZone(player);
    }
  }, "defense");
}

function defenseAssignment(player, container) {
  const actions = document.createElement("div");
  actions.className = "segmented assignment-types";
  actions.setAttribute("role", "group");
  actions.setAttribute("aria-label", "Defense assignment type");
  for (const [kind, label] of [["blitz", "Blitz"], ["man", "Man"], ["zone", "Zone"], ["spy", "Spy"]]) {
    const button = makeButton(label, "", () => {
      if (player.kind !== kind) setDefenseKind(player, kind);
    });
    button.setAttribute("aria-pressed", String(player.kind === kind));
    actions.append(button);
  }
  container.append(actions);

  const options = document.createElement("div");
  options.className = "assignment-options";
  if (player.kind === "blitz") {
    const gaps = player.path.length ? [["custom", "Drawn rush path"], ...optionPairs(GAPS)] : optionPairs(GAPS);
    options.append(
      addSelect("Rush lane", gaps, player.path.length ? "custom" : player.gap, gap => {
        if (gap === "custom") return;
        changed(() => { player.gap = gap; player.path = []; }, "defense");
      }),
      addSelect("Blitz delay", [[0, "At snap"], [0.12, "0.12 s"], [0.15, "0.15 s"], [0.25, "0.25 s"], [0.35, "0.35 s"], [0.6, "0.60 s"], [0.9, "0.90 s"]], player.delay ?? 0, delay => {
        changed(() => { player.delay = Number(delay); }, "defense");
      }),
      addSelect("Rush move", optionPairs(RUSH_MOVES), player.rushMove || "balanced", move => {
        changed(() => { player.rushMove = move; }, "defense");
      }),
      addSelect("Rush finish", [["attack", "Attack QB"], ["contain", "Contain edge"]], player.finish || "attack", finish => {
        changed(() => { player.finish = finish; }, "defense");
      })
    );
  } else if (player.kind === "man") {
    options.append(addSelect("Cover receiver", eligibleOptions(), player.target, target => {
      changed(() => { player.target = target; }, "defense");
    }));
  } else if (player.kind === "zone") {
    const zones = player.path.length ? [["custom", "Drawn zone landmark"], ...optionPairs(ZONES)] : optionPairs(ZONES);
    options.append(addSelect("Zone landmark", zones, player.path.length ? "custom" : player.zone, zone => {
      if (zone === "custom") return;
      changed(() => { player.zone = zone; player.path = []; }, "defense");
    }));
    options.append(addSelect("Vertical match", [["", "No match"], ...eligibleOptions()], player.match || "", target => {
      changed(() => { player.match = target || undefined; }, "defense");
    }));
  }
  if (options.childElementCount) container.append(options);
  const help = {
    blitz: player.finish === "contain" ? "Keep outside leverage and close if the runner turns upfield." : "Choose a gap or draw the rush path.",
    man: "Draw an initial path or let the defender follow the receiver.",
    zone: player.match ? "Start in the zone and carry the assigned receiver if they release vertically." : "Draw to a spot or choose a zone landmark.",
    spy: "Mirror the quarterback and close as soon as he scrambles."
  };
  appendPathActions(container, player, help[player.kind]);
}

function eligibleOptions() {
  return ELIGIBLE.map(id => {
    const player = play.offense.find(player => player.id === id);
    return [id, player.label + " · " + player.name];
  });
}

function offenseAssignment(player, container) {
  const call = OFFENSIVE_CALLS[play.offenseCall];
  const isRun = call.type === "run";
  const options = document.createElement("div");
  options.className = "assignment-options";
  if (player.role === "qb") {
    if (!isRun) {
      options.append(addSelect("Primary read", [["auto", "Read the coverage"], ...eligibleOptions().filter(([id]) => canTarget(id))], play.qbRead, target => {
        changed(() => { play.qbRead = target; });
      }));
    }
    if (options.childElementCount) container.append(options);
    const qbHelp = call.run?.read ? "Draw the keeper path if the QB reads the edge defender crashing inside."
      : call.run?.carrier === "QB" ? "Draw the runner’s path after the quarterback shows pass."
      : isRun ? "Draw the quarterback’s path to the handoff." : "Draw a custom dropback or rollout.";
    appendPathActions(container, player, qbHelp);
    return;
  }

  if (player.role === "line") {
    appendPathActions(container, player, "Draw the lineman’s path to a block. Bend the path behind the line for a pull.");
    return;
  }

  if (player.id === "RB" && isRun && call.run.carrier !== "QB") {
    appendPathActions(container, player, "Draw the ball carrier’s run path.");
    return;
  }

  const passJob = protectionJob(play, player.id);
  if (passJob === "block") {
    const blockField = player.blockPath?.length || player.kind !== "block" ? "blockPath" : "path";
    appendPathActions(container, player, "This player stays in protection. Draw their path to the block.", blockField);
    return;
  }

  const actions = document.createElement("div");
  actions.className = "segmented assignment-types";
  actions.setAttribute("role", "group");
  actions.setAttribute("aria-label", "Offense assignment type");
  for (const [kind, label] of [["route", "Route"], ["block", "Block"]]) {
    const button = makeButton(label, "", () => {
      if (player.kind !== kind) changed(() => {
        player.kind = kind;
        player.path = [];
      }, "offense");
    });
    button.setAttribute("aria-pressed", String(player.kind === kind));
    actions.append(button);
  }
  container.append(actions);
  if (player.kind === "route") {
    options.append(addSelect("Route template", quickRoutes, "", route => {
      if (route) changed(() => { player.path = routeTemplate(player, route); }, "offense");
    }));
    container.append(options);
  }
  const routeHelp = passJob === "check" ? "Draw the RB release route. The back checks for pressure first."
    : "Draw a route from the player or pick a template.";
  appendPathActions(container, player, player.kind === "route" ? routeHelp : "Draw to set a blocking landmark.");
}

function appendPathActions(container, player, helpText, field = "path") {
  const bar = document.createElement("div");
  bar.className = "path-actions";
  const help = document.createElement("p");
  help.className = "assignment-help";
  help.textContent = helpText;
  bar.append(help);
  if (player[field]?.length) {
    const button = makeButton("Clear", "button outline", () => changed(() => { player[field] = []; }, side));
    button.setAttribute("aria-label", "Clear selected player’s path");
    bar.append(button);
  }
  container.append(bar);
}

function updateEditor() {
  for (const team of ["defense", "offense"]) $("edit-" + team).setAttribute("aria-pressed", String(team === side));
  for (const tool of ["draw", "move"]) $(tool + "-mode").setAttribute("aria-pressed", String(tool === mode));
  canvas.classList.toggle("is-moving", mode === "move");
  $("undo").disabled = !history.length;
  $("field-hint").textContent = mode === "move"
    ? "Drag a player to change where they line up."
    : "Drag from a player to draw their path. Use Move to adjust the formation.";
  makeOptions($("players"), play[side].map(player => [player.id, player.label + " · " + player.name]), selected[side]);

  const player = selectedPlayer();
  $("player-pill").className = "player-pill " + side;
  $("player-pill").textContent = player.label;
  const tools = $("assignment-tools");
  tools.replaceChildren();
  if (side === "defense") defenseAssignment(player, tools);
  else offenseAssignment(player, tools);
}

function resultAtTime() {
  const ended = preview && time >= preview.duration - .0001;
  if (ended && reviewedPreview !== preview) showPlayBreakdown();
  const keyPressure = formatPressure(preview?.pressure && time >= preview.pressure.time ? preview.pressure : null);
  const keyPass = preview?.pass && time >= preview.pass.start ? formatTime(preview.pass.start) : "—";
  const status = ended ? "Final" : playing ? "Live" : time > 0 ? "Paused" : "Ready";
  const key = [status, keyPressure, keyPass, preview?.result?.title, play.defense.filter(player => player.kind === "blitz").length].join("|");
  if (key === resultKey) return;
  resultKey = key;
  const state = $("result-state");
  state.textContent = status;
  state.dataset.kind = ended ? preview.result.kind : "";
  $("result-outcome").textContent = ended ? preview.result.title : time > 0 || playing ? "Play in progress" : "Run a play to see the outcome.";
  $("result-outcome").dataset.complete = String(Boolean(ended));
  $("result-note").hidden = !ended;
  $("result-note").textContent = ended ? preview.result.note : "";
  $("rushers-stat").textContent = play.defense.filter(player => player.kind === "blitz").length;
  $("pressure-stat").textContent = keyPressure;
  $("release-stat").textContent = keyPass;
}

function showPlayBreakdown() {
  reviewedPreview = preview;
  const list = $("play-events");
  list.replaceChildren();
  for (const event of preview.events) {
    const row = document.createElement("li");
    const clock = document.createElement("span");
    clock.className = "event-time";
    clock.textContent = formatTime(event.time);
    const button = makeButton("", "button plain", () => {
      seek(event.time);
      if (window.matchMedia("(max-width: 720px)").matches) $("pitch").scrollIntoView({ block: "center" });
    });
    button.append(clock, document.createTextNode(event.text));
    row.append(button);
    list.append(row);
  }
  $("play-breakdown").hidden = false;
  $("replay-rep").hidden = false;
}

function formatPressure(pressure) {
  return pressure ? formatTime(pressure.time) : "—";
}

function updateTransport() {
  const hasPlayback = Boolean(preview);
  const ended = preview && time >= preview.duration - .0001;
  const status = playing ? "running" : ended ? "final" : time > 0 ? "paused" : "pre-snap";
  $("pitch").dataset.status = status;
  $("pitch").dataset.outcome = ended ? preview.result.kind : "";
  const scrambling = playing && preview?.scramble && time >= preview.scramble.start;
  $("field-status").textContent = ended ? preview.result.title : scrambling ? "QB scrambling" : { "pre-snap": "Pre-snap", running: "Live", paused: "Paused" }[status];
  $("play-symbol").classList.toggle("is-paused-icon", playing);
  const repeatable = play.repMode === "repeatable";
  $("play-label").textContent = playing ? "Pause" : ended ? repeatable ? "Replay" : "New rep" : time > 0 ? "Resume" : "Run play";
  $("rewind").disabled = !hasPlayback || (!playing && time === 0);
  const slider = $("time-slider");
  const duration = hasPlayback ? preview.duration : 1;
  slider.disabled = !hasPlayback;
  slider.max = String(duration);
  slider.value = String(time);
  slider.setAttribute("aria-valuetext", formatTime(time) + " of " + formatTime(duration));
  $("clock").textContent = formatTime(time);
  resultAtTime();
}

function refresh() {
  updateMatchup();
  updateEditor();
  updateTransport();
  drawField();
}

function advance(timestamp) {
  if (!playing) return;
  if (lastFrame !== null) time = Math.min(preview.duration, time + (timestamp - lastFrame) / 1000 * Number($("speed").value));
  lastFrame = timestamp;
  if (time >= preview.duration) stopPlayback();
  updateTransport();
  drawField();
  if (playing) frameHandle = requestAnimationFrame(advance);
}

function startPlayback() {
  stopPlayback();
  playing = true;
  updateTransport();
  frameHandle = requestAnimationFrame(advance);
}

function togglePlayback() {
  if (gesture) return;
  if (playing) {
    stopPlayback();
    updateTransport();
    return;
  }
  const ended = preview && time >= preview.duration - .0001;
  if (!preview || (ended && play.repMode !== "repeatable")) {
    const seed = play.repMode === "repeatable" ? 0 : Math.floor(Math.random() * 0xffffffff) + 1;
    preview = simulate(play, { seed });
    time = 0;
  } else if (ended) {
    time = 0;
  }
  startPlayback();
}

function replayRep() {
  if (!preview || gesture) return;
  time = 0;
  startPlayback();
}

function seek(seconds) {
  if (!preview) return;
  stopPlayback();
  time = clamp(seconds, 0, preview.duration);
  if (preview.duration - time <= .011) time = preview.duration;
  updateTransport();
  drawField();
}

function pointOnScreen([x, y]) {
  return [
    view.insetX + (x - FIELD.left) * view.scaleX,
    view.insetY + (FIELD.front - y) * view.scaleY
  ];
}

function pointOnField([x, y]) {
  return clampPoint([
    (x - view.insetX) / view.scaleX + FIELD.left,
    FIELD.front - (y - view.insetY) / view.scaleY
  ]);
}

function line(from, to, color, width = 1.1, dash = []) {
  ctx.setLineDash(dash);
  ctx.beginPath();
  ctx.moveTo(...from);
  ctx.lineTo(...to);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
  ctx.setLineDash([]);
}

function background() {
  const { width, height, insetX, insetY } = view;
  const grass = ctx.createLinearGradient(0, 0, 0, height);
  grass.addColorStop(0, "#173f33");
  grass.addColorStop(.85, "#153a31");
  grass.addColorStop(1, "#10352c");
  ctx.fillStyle = grass;
  ctx.fillRect(0, 0, width, height);
  const left = insetX;
  const right = width - insetX;
  const top = insetY;
  const bottom = height - insetY;

  for (let yard = -15; yard <= 30; yard += 5) {
    const lower = pointOnScreen([0, Math.max(yard, FIELD.back)])[1];
    const upper = pointOnScreen([0, yard + 5])[1];
    if (yard % 10 === 0) {
      ctx.fillStyle = "#9acc9739";
      ctx.globalAlpha = .17;
      ctx.fillRect(left, Math.max(top, upper), right - left, lower - Math.max(top, upper));
      ctx.globalAlpha = 1;
    }
  }
  for (let yard = -12; yard <= 30; yard++) {
    const [x, y] = pointOnScreen([0, yard]);
    if (yard % 5 === 0) {
      line([left, y], [right, y], yard % 10 === 0 ? "#bcdebf58" : "#a0c7b636", yard % 10 === 0 ? 1.05 : .8);
    } else {
      const size = view.width < 500 ? 3 : 5;
      const leftHash = x - 3.08 * view.scaleX;
      const rightHash = x + 3.08 * view.scaleX;
      for (const hash of [leftHash, rightHash, left + 3, right - size - 3]) {
        line([hash, y], [hash + size, y], "#b8d8bd5e", .8);
      }
    }
  }

  line([left, top], [left, bottom], "#cbebcf7b");
  line([right, top], [right, bottom], "#cbebcf7b");
  const yardOfLine = 30;
  ctx.font = "700 " + (view.width < 500 ? 11 : 14) + "px ui-monospace, monospace";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#d7ead597";
  for (const yard of [-10, 0, 10, 20, 30]) {
    const total = yardOfLine + yard;
    const marker = total > 50 ? 100 - total : total;
    const y = pointOnScreen([0, yard])[1] + (yard === 30 ? 10 : -8);
    ctx.textAlign = "left";
    ctx.fillText(marker, left + 7, y);
    ctx.textAlign = "right";
    ctx.fillText(marker, right - 7, y);
  }

  const firstDownY = pointOnScreen([0, play.toGo || 10])[1];
  const snapY = pointOnScreen([0, 0])[1];
  line([left, firstDownY], [right, firstDownY], "#ffd16d73", 1, [6, 6]);
  line([left, snapY], [right, snapY], "#9bc8fbcc", 1.45, [7, 5]);
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.font = "650 10px ui-monospace, monospace";
  ctx.fillStyle = "#f7d990";
  ctx.fillText("1ST DOWN", left + 7, firstDownY + 13);
  ctx.fillStyle = "#c3ddff";
  ctx.fillText("LOS", left + 7, snapY + 13);
}

function arrow(points, color, opts = {}) {
  if (points.length < 2) return;
  const { dash = [], width = 2, head = true, alpha = 1, cap = false } = opts;
  const plot = points.map(pointOnScreen);
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.globalAlpha = alpha;
  ctx.lineWidth = width;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.setLineDash(dash);
  ctx.beginPath();
  ctx.moveTo(...plot[0]);
  for (const point of plot.slice(1)) ctx.lineTo(...point);
  ctx.stroke();
  ctx.setLineDash([]);
  const [x, y] = plot.at(-1);
  const previous = plot.slice(0, -1).reverse().find(point => distance(point, [x, y]) > 2);
  if (previous && (cap || head)) {
    const angle = Math.atan2(y - previous[1], x - previous[0]);
    const size = width > 2.2 ? 9 : 7;
    ctx.beginPath();
    if (cap) {
      ctx.moveTo(x - Math.sin(angle) * size * .65, y + Math.cos(angle) * size * .65);
      ctx.lineTo(x + Math.sin(angle) * size * .65, y - Math.cos(angle) * size * .65);
      ctx.stroke();
    } else {
      ctx.moveTo(x, y);
      ctx.lineTo(x - Math.cos(angle - .49) * size, y - Math.sin(angle - .49) * size);
      ctx.lineTo(x - Math.cos(angle + .49) * size, y - Math.sin(angle + .49) * size);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawZones() {
  for (const player of play.defense) {
    if (player.kind !== "zone") continue;
    const [x, y] = pointOnScreen(zonePoint(player));
    const isDeep = zonePoint(player)[1] > 13;
    const active = side === "defense" && selected.defense === player.id;
    ctx.beginPath();
    ctx.ellipse(x, y, (isDeep ? 5.65 : 4.2) * view.scaleX, (isDeep ? 4.4 : 2.9) * view.scaleY, 0, 0, Math.PI * 2);
    ctx.fillStyle = active ? "#a6bcfa2c" : "#a6bcfa19";
    ctx.fill();
    ctx.strokeStyle = active ? "#b2c8faa8" : "#9db9f653";
    ctx.lineWidth = active ? 1.35 : .85;
    ctx.setLineDash([4, 4]);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

function fieldPaths() {
  const live = time > 0;
  if (!live) drawZones();
  for (const team of ["offense", "defense"]) {
    for (const player of play[team]) {
      if (gesture?.tool === "draw" && gesture?.id === player.id && gesture?.team === team && gesture.points.length > 1) continue;
      const active = side === team && selected[team] === player.id;
      const color = player.kind === "zone" ? colors.zone : player.kind === "spy" ? colors.spy : colors[team];
      const passJob = team === "offense" ? protectionJob(play, player.id) : null;
      const isBlock = player.kind === "block" || passJob === "block";
      const blockRoute = isBlock && team === "offense" ? blockingPath(player, play) : [];
      let path = team === "defense" ? defensePath(player, play.offense) : player.path;
      if (isBlock) path = blockRoute.length ? blockRoute : passJob === "block" ? [blockingPoint(player, play)] : [];
      const alpha = live ? .17 : active ? .98 : side === team ? .66 : .55;
      const dashed = ["zone", "man", "spy"].includes(player.kind) || player.finish === "contain" || passJob === "check";
      if (path.length) {
        arrow([playerOrigin(player), ...path], color, {
          alpha, width: active && !live ? 2.65 : 1.8,
          dash: dashed ? [5, 5] : [],
          cap: isBlock
        });
      }
      if (!live && passJob === "check" && !isBlock) {
        arrow([playerOrigin(player), blockingPoint(player, play)], color, { alpha: .7, width: 1.65, cap: true });
      }
      if (active && !live && team === "defense" && player.kind === "man") {
        const receiver = play.offense.find(offense => offense.id === player.target);
        arrow([path.at(-1) || playerOrigin(player), playerOrigin(receiver)], colors.defense, { dash: [4, 5], head: false, alpha: .76 });
      }
    }
  }
  if (gesture?.tool === "draw" && gesture.points.length > 1) {
    arrow(gesture.points, colors[gesture.team], { width: 2.85 });
  }
}

function radiusFor(player) {
  const compact = player.role === "line" || player.role === "front";
  if (view.width < 515) return compact ? 7.3 : 10.0;
  return compact ? 10.3 : 12.7;
}

function drawPlayer(player, team, position) {
  const [x, y] = pointOnScreen(position);
  const active = side === team && selected[team] === player.id;
  const r = radiusFor(player);
  if (active) {
    ctx.beginPath();
    ctx.arc(x, y, r + 4.2, 0, 2 * Math.PI);
    ctx.fillStyle = team === "defense" ? "#8bf5c42b" : "#ffcb732b";
    ctx.fill();
    ctx.strokeStyle = colors[team];
    ctx.lineWidth = 1.3;
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 2 * Math.PI);
  ctx.fillStyle = active ? colors[team] : colors[team + "Fill"];
  ctx.fill();
  ctx.strokeStyle = colors[team + "Stroke"];
  ctx.lineWidth = active ? 1.9 : 1.3;
  ctx.stroke();
  ctx.fillStyle = active ? "#132920" : team === "defense" ? "#daffee" : "#fff3d9";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = "750 " + (r < 9 ? 7.7 : r < 12 ? 9.55 : 11.5) + "px ui-monospace, monospace";
  ctx.fillText(player.label, x, y + .25);
  if (team === "defense" && player.kind === "spy") {
    ctx.beginPath();
    ctx.arc(x + r * .8, y - r * .73, Math.max(2.25, r * .23), 0, 2 * Math.PI);
    ctx.fillStyle = colors.spy;
    ctx.fill();
  }
}

function drawBall(point) {
  const [x, y] = pointOnScreen(point);
  const r = view.width < 515 ? 3.7 : 4.5;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-.57);
  ctx.beginPath();
  ctx.ellipse(0, 0, r + 1.5, r - 1.15, 0, 0, Math.PI * 2);
  ctx.fillStyle = "#ffc380";
  ctx.fill();
  ctx.lineWidth = 1.25;
  ctx.strokeStyle = "#fcf5d8";
  ctx.stroke();
  line([-1, 0], [1.4, 0], "#8b4d28", .8);
  ctx.restore();
}

function drawField() {
  if (!view.width || !view.height) return;
  background();
  fieldPaths();
  const playback = time > 0 && preview;
  const frame = playback ? preview.frames[Math.min(preview.frames.length - 1, Math.round(time / STEP))] : null;
  if (frame && preview.pass && time >= preview.pass.start) {
    arrow([preview.pass.origin, preview.pass.targetPoint], "#dfebfc", { dash: [4, 7], width: 1.6, alpha: .75, head: false });
    const [x, y] = pointOnScreen(preview.pass.targetPoint);
    ctx.strokeStyle = "#eff8ffb3";
    ctx.beginPath();
    ctx.arc(x, y, 7, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (frame) {
    for (const [blocker, defender] of frame.blocks) {
      line(pointOnScreen(frame.offense[blocker]), pointOnScreen(frame.defense[defender]), "#eff8ffd0", 2);
    }
  }
  const queued = [];
  for (const team of ["offense", "defense"]) {
    play[team].forEach((player, index) => {
      const moving = gesture && gesture.tool === "move" && gesture.team === team && gesture.id === player.id;
      const position = moving ? gesture.point : frame ? frame[team][index] : playerOrigin(player);
      if (side === team && selected[team] === player.id) queued.push([player, team, position]);
      else drawPlayer(player, team, position);
    });
  }
  for (const args of queued) drawPlayer(...args);
  const center = play.offense.find(player => player.id === "C");
  if (frame) drawBall(frame.ball);
  else drawBall([center.x, Math.max(.1, center.y + .65)]);
}

function resize() {
  const { width, height } = canvas.getBoundingClientRect();
  const insetX = width < 520 ? 9 : 21;
  const insetY = 10;
  view = {
    width, height, insetX, insetY,
    scaleX: (width - 2 * insetX) / (FIELD.right - FIELD.left),
    scaleY: (height - 2 * insetY) / (FIELD.front - FIELD.back)
  };
  const ratio = Math.min(window.devicePixelRatio || 1, 2.5);
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  drawField();
}

function pointerPosition(e) {
  const bounds = canvas.getBoundingClientRect();
  return [e.clientX - bounds.left, e.clientY - bounds.top];
}

function hitTest(screenPoint) {
  let hit = null;
  let best = Infinity;
  for (const team of [side, side === "defense" ? "offense" : "defense"]) {
    for (const player of play[team]) {
      const gap = distance(screenPoint, pointOnScreen(playerOrigin(player)));
      if (gap <= radiusFor(player) + 9 && gap < best) {
        best = gap;
        hit = { team, player };
      }
    }
  }
  return hit;
}

function simplify(points, tolerance) {
  if (points.length < 3) return points;
  const first = points[0];
  const last = points.at(-1);
  const dx = last[0] - first[0];
  const dy = last[1] - first[1];
  const lengthSq = dx * dx + dy * dy;
  let farthest = 0;
  let maxDistance = tolerance;
  for (let index = 1; index < points.length - 1; index++) {
    const candidate = points[index];
    const along = lengthSq ? clamp(((candidate[0] - first[0]) * dx + (candidate[1] - first[1]) * dy) / lengthSq, 0, 1) : 0;
    const gap = distance(candidate, [first[0] + along * dx, first[1] + along * dy]);
    if (gap <= maxDistance) continue;
    farthest = index;
    maxDistance = gap;
  }
  if (!farthest) return [first, last];
  return [...simplify(points.slice(0, farthest + 1), tolerance).slice(0, -1), ...simplify(points.slice(farthest), tolerance)];
}

function drawStart(event) {
  if (gesture || event.button !== 0) return;
  if (playing || time > 0) {
    notify("Reset to the snap to edit.");
    return;
  }
  const screen = pointerPosition(event);
  const hit = hitTest(screen);
  if (!hit) return;
  const initial = playerOrigin(hit.player);
  gesture = {
    team: hit.team, id: hit.player.id, pointerId: event.pointerId, tool: mode,
    initial, pointerOrigin: pointOnField(screen), points: [initial], point: initial
  };
  canvas.setPointerCapture(event.pointerId);
  choosePlayer(hit.team, hit.player.id);
  event.preventDefault();
}

function drawMove(event) {
  if (!gesture || event.pointerId !== gesture.pointerId) return;
  const position = pointOnField(pointerPosition(event));
  if (gesture.tool === "move") {
    const [x, y] = clampPoint(position.map((value, axis) => value + gesture.initial[axis] - gesture.pointerOrigin[axis]));
    gesture.point = [x, gesture.team === "offense" ? Math.min(-.24, y) : Math.max(.65, y)];
  } else if (distance(gesture.points.at(-1), position) > .3 && gesture.points.length < 750) {
    gesture.points.push(position);
  }
  drawField();
}

function drawEnd(event, commit = true) {
  if (!gesture || event.pointerId !== gesture.pointerId) return;
  if (commit) drawMove(event);
  const finished = gesture;
  gesture = null;
  if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId);
  const player = play[finished.team].find(player => player.id === finished.id);
  if (!commit) {
    drawField();
    return;
  }
  if (finished.tool === "move" && distance(finished.initial, finished.point) > .28) {
    changed(() => {
      const [x, y] = finished.point;
      const dx = x - player.x;
      const dy = y - player.y;
      player.x = x;
      player.y = y;
      player.path = player.path.map(([px, py]) => clampPoint([px + dx, py + dy]));
      if (player.blockPath) player.blockPath = player.blockPath.map(([px, py]) => clampPoint([px + dx, py + dy]));
    }, finished.team);
    return;
  }
  if (finished.tool === "draw" && finished.points.some(point => distance(finished.initial, point) > .9)) {
    const path = simplify(finished.points, .34).slice(1);
    const field = finished.team === "offense" && protectionJob(play, player.id) === "block" ? "blockPath" : "path";
    changed(() => { player[field] = path; }, finished.team);
    return;
  }
  drawField();
}

function openDialog(id) {
  const dialog = $(id);
  if (!dialog.open) dialog.showModal();
}

function openSave() {
  const title = OFFENSIVE_CALLS[play.offenseCall].name + " vs. " + DEFENSIVE_CALLS[play.defenseCall].name;
  $("play-name").value = title;
  openDialog("save-dialog");
  $("play-name").focus();
  $("play-name").select();
}

function saveNamedPlay(event) {
  event.preventDefault();
  const name = $("play-name").value.trim();
  if (!name) {
    $("play-name").focus();
    return;
  }
  const entry = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7), name, play: copy(play) };
  const next = [entry, ...playbook];
  if (!writeStorage(bookKey, next)) {
    $("save-dialog").close();
    notify("This browser blocked saving. The play is still open.");
    return;
  }
  playbook = next;
  $("save-dialog").close();
  updateMatchup();
  notify("Play saved.");
}

function showPlaybook() {
  const list = $("saved-plays");
  list.replaceChildren();
  if (!playbook.length) {
    const empty = document.createElement("p");
    empty.className = "dialog-help";
    empty.textContent = storageAvailable ? "Saved matchups will appear here." : "This browser is blocking local storage.";
    list.append(empty);
  }
  for (const entry of playbook) {
    const row = document.createElement("div");
    row.className = "saved-play";
    const name = document.createElement("div");
    const title = document.createElement("p");
    title.className = "saved-title";
    title.textContent = entry.name;
    const description = document.createElement("p");
    description.className = "saved-description";
    description.textContent = OFFENSIVE_CALLS[entry.play.offenseCall].name + " vs. " + DEFENSIVE_CALLS[entry.play.defenseCall].name;
    name.append(title, description);
    const actions = document.createElement("div");
    actions.className = "saved-actions";
    actions.append(makeButton("Load", "button outline", () => {
      $("playbook-dialog").close();
      changed(() => { play = copy(entry.play); });
      notify("Loaded " + entry.name + ".");
    }));
    const remove = makeButton("✕", "button plain", () => {
      if (!window.confirm("Delete “" + entry.name + "” from this browser’s playbook?")) return;
      const next = playbook.filter(saved => saved.id !== entry.id);
      if (!writeStorage(bookKey, next)) {
        $("playbook-dialog").close();
        notify("This browser blocked the change.");
        return;
      }
      playbook = next;
      showPlaybook();
      updateMatchup();
    });
    remove.setAttribute("aria-label", "Delete " + entry.name);
    actions.append(remove);
    row.append(name, actions);
    list.append(row);
  }
  openDialog("playbook-dialog");
}

function compareScenarios(title, column, description, scenarios, aggregate = false) {
  stopPlayback();
  updateTransport();
  const rows = $("comparison-rows");
  rows.replaceChildren();
  $("compare-title").textContent = title;
  $("comparison-label").textContent = column;
  $("compare-description").textContent = description;
  $("comparison-result").textContent = aggregate ? "Sack rate" : "Result";
  $("comparison-pressure").textContent = aggregate ? "Pressure rate" : "Pressure";
  const seed = aggregate || play.repMode !== "repeatable" ? repSeeds[0] : 0;
  for (const { name, trial, select } of scenarios) {
    const row = document.createElement("tr");
    const tested = aggregate ? null : simulate(trial, { seed, recordFrames: false });
    const stats = aggregate ? summarizeReps(repSeeds.map(seed => simulate(trial, { seed, recordFrames: false }))) : null;
    const pressure = tested?.pressure ? formatTime(tested.pressure.time) + " · " + tested.pressure.player.label : "—";
    const values = stats ? [rate(stats.sacks, stats.attempts + stats.sacks), rate(stats.pressures, stats.reps)]
      : [tested.result.title, pressure];
    for (const label of [name, ...values]) {
      const cell = document.createElement("td");
      cell.textContent = label;
      row.append(cell);
    }
    const action = document.createElement("td");
    const replay = makeButton("Replay", "button outline", () => {
      $("compare-dialog").close();
      changed(select);
      preview = simulate(play, { seed });
      startPlayback();
    });
    replay.setAttribute("aria-label", "Replay " + name);
    action.append(replay);
    row.append(action);
    rows.append(row);
  }
  openDialog("compare-dialog");
}

function compareOffenses() {
  const scenarios = Object.entries(OFFENSIVE_CALLS).filter(([id]) => id !== "blank" && callFitsPersonnel(id, play.personnel)).map(([id, { name }]) => ({
    name,
    trial: { ...play, offenseCall: id, offense: makeOffense(id, play.personnel, play.formation), qbRead: "auto" },
    select: () => loadOffense(id)
  }));
  const defense = DEFENSIVE_CALLS[play.defenseCall].name + (play.customDefense ? " (edited)" : "");
  compareScenarios("Offense comparison", "Offense", defense + " against " + scenarios.length + " built-in plays.", scenarios);
}

function compareProtections() {
  const scenarios = Object.entries(PROTECTIONS).filter(([id]) => canUseProtection(play, id)).map(([id, { name }]) => {
    const trial = { ...play, protection: id };
    if (trial.qbRead !== "auto" && !canTarget(trial.qbRead, trial)) trial.qbRead = "auto";
    return { name, trial, select: () => { play.protection = id; } };
  });
  compareScenarios("Pass protection comparison", "Protection", "32 matched reps per protection with the same play, defense and QB response. Replay opens the first rep.", scenarios, true);
}

function passMetrics(stats) {
  const chances = stats.targets ? (stats.targetedCatches - stats.expected) / stats.targets * 100 : null;
  const modelDiff = chances === null ? "—" : (chances >= 0 ? "+" : "−") + Math.abs(chances).toFixed(1) + " pp";
  return [
    ["Completion rate", rate(stats.complete, stats.attempts), percent(NFL_RATES.completion)],
    ["Sack rate", rate(stats.sacks, stats.attempts + stats.sacks), percent(NFL_RATES.sack)],
    ["Interception rate", rate(stats.interceptions, stats.attempts), percent(NFL_RATES.interception)],
    ["Pass yards per attempt", avg(stats.passYards, stats.attempts), NFL_RATES.passYards.toFixed(2)],
    ["QB pressure rate", rate(stats.pressures, stats.reps), "—"],
    ["Unblocked pressure", rate(stats.free, stats.reps), "—"],
    ["Average time to throw (targeted)", avg(stats.releaseTime, stats.targets, " s"), "—"],
    ["Hot throw rate", rate(stats.hot, stats.targets), "—"],
    ["Model xComp", rate(stats.expected, stats.targets), "—"],
    ["Completion above model", modelDiff, "—"],
    ["Yards after catch per catch", avg(stats.afterCatch, stats.complete), "—"],
    ["Explosive play rate", rate(stats.explosive, stats.reps), "—"]
  ];
}

function runMetrics(stats) {
  return [
    ["Yards per carry", avg(stats.rushYards, stats.carries), NFL_RATES.rushYards.toFixed(2)],
    ["Stuff rate (0 yards or fewer)", rate(stats.stuffed, stats.carries), "—"],
    ["Explosive run rate (10+ yards)", rate(stats.explosive, stats.carries), "—"]
  ];
}

function runStats() {
  stopPlayback();
  updateTransport();
  const reps = repSeeds.map(seed => simulate(play, { seed, recordFrames: false }));
  const stats = summarizeReps(reps);
  const down = play.down || 1;
  const toGo = play.toGo || 10;
  const threshold = Math.ceil(toGo * (down === 1 ? .4 : down === 2 ? .6 : 1));
  const success = reps.filter(rep => rep.result.yards >= threshold).length;
  const conversions = reps.filter(rep => rep.result.yards >= toGo).length;
  $("stats-description").textContent = OFFENSIVE_CALLS[play.offenseCall].name + " vs. " + DEFENSIVE_CALLS[play.defenseCall].name
    + " · " + ["", "1st", "2nd", "3rd", "4th"][down] + " and " + toGo + " · " + stats.reps + " varied reps.";
  const rows = $("stats-rows");
  rows.replaceChildren();
  const metrics = reps[0].isRun ? runMetrics(stats) : passMetrics(stats);
  metrics.push(["Situational success", rate(success, stats.reps), "—"], ["First-down conversions", rate(conversions, stats.reps), "—"]);
  for (const [metric, sample, baseline] of metrics) {
    const row = document.createElement("tr");
    for (const value of [metric, sample, baseline]) {
      const cell = document.createElement("td");
      cell.textContent = value;
      row.append(cell);
    }
    rows.append(row);
  }
  openDialog("stats-dialog");
}

$("offense-call").addEventListener("change", event => changed(() => loadOffense(event.target.value)));
$("defense-call").addEventListener("change", event => changed(() => loadDefense(event.target.value)));
$("personnel").addEventListener("change", event => {
  const personnel = event.target.value;
  changed(() => {
    changePersonnel(play, personnel, play.formation);
    side = "offense";
    if (personnel === "00" || personnel === "10") selected.offense = personnel === "00" ? "RB" : "Y";
  });
});
$("formation").addEventListener("change", event => changed(() => changePersonnel(play, play.personnel || "11", event.target.value)));
$("protection-point").addEventListener("change", event => changed(() => { play.protectionPoint = event.target.value; }));
$("rep-mode").addEventListener("change", event => changed(() => { play.repMode = event.target.value; }));
$("down").addEventListener("change", event => changed(() => { play.down = Number(event.target.value); }));
$("to-go").addEventListener("change", event => changed(() => { play.toGo = Number(event.target.value); }));
$("protection").addEventListener("change", event => changed(() => { play.protection = event.target.value; }));
$("qb-response").addEventListener("change", event => changed(() => { play.qbResponse = event.target.value; }));
$("stunt").addEventListener("change", event => {
  const choice = event.target.value;
  if (!STUNTS[choice]) return;
  changed(() => {
    selected.defense = applyStunt(play.defense, choice);
    side = "defense";
  }, "defense");
  notify(STUNTS[choice].name + " applied.");
});
$("players").addEventListener("change", event => choosePlayer(side, event.target.value));
$("edit-defense").addEventListener("click", () => choosePlayer("defense"));
$("edit-offense").addEventListener("click", () => choosePlayer("offense"));
$("draw-mode").addEventListener("click", () => { mode = "draw"; updateEditor(); });
$("move-mode").addEventListener("click", () => { mode = "move"; updateEditor(); });
$("undo").addEventListener("click", undo);
$("rewind").addEventListener("click", () => seek(0));
$("run-play").addEventListener("click", togglePlayback);
$("time-slider").addEventListener("input", event => seek(Number(event.target.value)));
$("open-playbook").addEventListener("click", showPlaybook);
$("open-save").addEventListener("click", openSave);
$("compare").addEventListener("click", compareOffenses);
$("compare-protections").addEventListener("click", compareProtections);
$("run-stats").addEventListener("click", runStats);
$("replay-rep").addEventListener("click", replayRep);
$("save-form").addEventListener("submit", saveNamedPlay);
for (const closer of document.querySelectorAll("[data-close]")) {
  closer.addEventListener("click", () => $(closer.dataset.close).close());
}
canvas.addEventListener("pointerdown", drawStart);
canvas.addEventListener("pointermove", drawMove);
canvas.addEventListener("pointerup", drawEnd);
canvas.addEventListener("pointercancel", event => drawEnd(event, false));
canvas.addEventListener("lostpointercapture", event => drawEnd(event, false));
canvas.addEventListener("keydown", event => {
  if (event.code === "Space") {
    event.preventDefault();
    togglePlayback();
  }
});
document.addEventListener("keydown", event => {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "z" && !event.shiftKey
      && !["INPUT", "SELECT", "TEXTAREA"].includes(event.target.tagName) && !document.querySelector("dialog[open]")) {
    event.preventDefault();
    undo();
  }
});

const observer = new ResizeObserver(resize);
observer.observe(canvas);
refresh();
resize();
