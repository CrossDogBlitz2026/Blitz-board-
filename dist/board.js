import { renderFormationInspection } from "./formation-inspection-ui.js?rev=88";
import { mountEdgeProfiles } from "./edge-profile-ui.js?rev=88";
import { installEdge, manualEdge, readEdgeLibrary } from "./edge-profile.js?rev=88";
import { stepFilmTime } from "./film-step.js?rev=27";
import {
  FIELD, STEP, GAPS, ZONES, ELIGIBLE, OFFENSIVE_CALLS, DEFENSIVE_CALLS,
  PROTECTIONS, QB_RESPONSES, STUNTS, RUSH_MOVES, PERSONNEL, FORMATIONS,
  createPlay, makeOffense, stockDefense, stockOffense, changePersonnel, pickFormation, callFitsPersonnel, alignPassCoverage, planMotion,
  clamp, clampPoint, defaultGap, defaultMan, defaultZone, defensePath, routeTemplate, simulate,
  protectionJob, canUseProtection, protectionFront, applyStunt, blockingPoint, blockingPath
} from "./simulation.js?rev=88";
import { NFL_RATES, QUICK_PRESSURE_TIME, summarizeReps } from "./rep-stats.js?rev=23";
import { HASHES, HASH_PROFILES, hashOffset, gameSituation, fieldPosition, fieldSpotChoices, downAndDistance, applyHash, formationIssue,
  newDrive, nextDown, driveReplayOptions, applyDriveSnap, playSucceeded, BLOCKING_VERSION, FULL_SLIDE_BLOCKING_VERSION } from "./situation.js?rev=88";
import { MOTION_SPOTS, MATCH_KEYS, motionLandmark, motionPlayers, receiverDistribution, matchReceiver } from "./motion.js?rev=88";
import { DEFENSE_INSTALLS, defenseInstallKey, installName } from "./formation-library.js?rev=88";
import { CONCEPT_GROUPS } from "./playbook.js?rev=60";
import { SERIES_CALLERS, nextSeriesSnap } from "./series.js?rev=88";
import { DEFENSE_FAMILIES, MATCH_RULES, ZONE_TECHNIQUES } from "./defense-book.js?rev=76";
import { alignCoverage, coveragePlan } from "./coverage.js?rev=88";
import { edgeTightEndTarget } from "./man-coverage.js?rev=88";
import { RUN_FRONTS, RUN_EDGES, RUN_ROLES, RUN_GAPS, RUN_PACKAGES, alignRunFront, runFitPlan, runFitSettings,
  runFrontFitsPackage, fitLandmark, jobText, backCoverageTarget, optionReadDefender } from "./run-fits.js?rev=88";
import { runLabCases, summarizeRuns } from "./run-lab.js?rev=88";
import { RUN_BLOCK_TYPES, runBlockJob } from "./run-action.js?rev=88";
import { COMBO_STYLES, RUN_COMBO_RULES, planRunLine } from "./run-blocking.js?rev=88";
import { PASS_HELP_RULES } from "./protection.js?rev=88";
import { mountPractice } from "./practice-ui.js?rev=88";
import { rpoRead } from "./rpo.js?rev=88";
import { readPracticeLibrary } from "./practice.js?rev=88";
import { readGamePlans } from "./game-plan.js?rev=88";
import { restoreLibraryStorage } from "./playbook-backup.js?rev=88";
import { mountPlaybookBackup } from "./playbook-backup-ui.js?rev=88";
import { bookMatchup, callName, describeCall, matchupName, readCallLibrary, restoreSavedDefense, validMatchup } from "./call-library.js?rev=88";
import { mountCallLibrary } from "./call-library-ui.js?rev=88";
import { FIELD_ZOOMS, fieldToScreen, fieldViewport, playerMarkerRadius, screenToField } from "./board-viewport.js?rev=88";
import { closeMatchupTag, coverageLandmarks, coverageMatchups } from "./board-coverage.js?rev=78";
import { mountGamePlan } from "./game-plan-ui.js?rev=88";
import { analyzeMatchups } from "./analysis.js?rev=88";
import { readOrder } from "./quarterback.js?rev=88";
import { mountBoardShell } from "./board-shell.js?rev=41";
import { DEFENSE_PACKAGES, DEFENDER_TYPES, assignDefender, defaultDefenderType, defensePackageID,
  defenderName, setDefensePackage } from "./defense-personnel.js?rev=26";
import { cleanStroke, nearestLeg, gripPoint } from "./board-stroke.js?rev=15";
import { CHIP_TIMINGS, PRESS_TECHNIQUES, canChip, usesChipRelease, chipTargetFor, chuckTargetFor,
  isTightEnd, pressTargetFor } from "./snap-contact.js?rev=88";

const $ = id => document.getElementById(id);
const canvas = $("field");
const ctx = canvas.getContext("2d");
const turfCtx = $("field-turf").getContext("2d", { alpha: false });
const boardShell = mountBoardShell();
const colors = {
  offense: "#ffd18a", defense: "#86f2d4", zone: "#b3c9ff", spy: "#edc2ff",
  offenseFill: "#3a2b20", defenseFill: "#102f2b",
  offenseLabel: "#ffebc3", defenseLabel: "#ddfff6"
};
const edgeKey = "blitz-board-edge-profiles-v1";
const draftKey = "blitz-board-draft-v1";
const bookKey = "blitz-board-playbook-v1";
const driveKey = "blitz-board-drive-v1";
const practiceKey = "blitz-board-practice-v1";
const gamePlanKey = "blitz-board-game-plan-v1";
const gridKey = "blitz-board-drawing-grid";
const pendingWorkspaceWrites = new Set();
const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const playerOrigin = player => [player.x, player.y];
const displayPoint = ([x, y]) => [x, clamp(y, view.situation.back, view.situation.front)];
const copy = value => JSON.parse(JSON.stringify(value));
const formatTime = time => (time < 0 ? "−" : "") + Math.abs(time).toFixed(2) + " s";
const optionPairs = object => Object.entries(object).map(([value, option]) => [value, option.name]);
const REP_COUNT = 32;
const repSeeds = Array.from({ length: REP_COUNT }, (_, index) => Math.imul(index + 1, 0x9e3779b1) >>> 0);
const percent = ratio => (ratio * 100).toFixed(1) + "%";
const rate = (count, total) => total ? percent(count / total) : "—";
const avg = (sum, count, units = "") => count ? (sum / count).toFixed(2) + units : "—";
const quickRoutes = [["", "Choose a route"], ["streak", "Streak"], ["slant", "Slant"], ["out", "Out"], ["in", "Dig"],
  ["post", "Post"], ["corner", "Corner"], ["flat", "Flat"], ["curl", "Curl"], ["cross", "Crosser"], ["drag", "Drag"],
  ["comeback", "Comeback"], ["wheel", "Wheel"], ["pivot", "Pivot"], ["seam", "Seam"], ["sit", "Stick sit"],
  ["swing", "Swing"], ["fade", "Fade"]];

function storedItem(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function parseStored(value, fallback) {
  try {
    return JSON.parse(value) ?? fallback;
  } catch {
    return fallback;
  }
}

const readStorage = (key, fallback) => parseStored(storedItem(key), fallback);

function writeStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

const savedDraft = readStorage(draftKey, null);
let play = validMatchup(savedDraft) ? restoreSavedDefense(savedDraft) : createPlay("mesh", "quarters");
const updatedRunTemplates = new Set(["stretch", "power", "counter", "wideZoneLeft", "pinPull", "toss", "qbPower"]);
if (updatedRunTemplates.has(play.offenseCall) && !play.customOffense && !play.offenseLabel) {
  play.offense = makeOffense(play.offenseCall, play.personnel, play.formation, play.hash, play.hashProfile);
}
const savedDrive = readStorage(driveKey, null);
let drive = savedDrive?.start && Array.isArray(savedDrive.entries) ? savedDrive : null;
let side = "defense";
let selected = { offense: "X", defense: "MIKE" };
let mode = "draw";
let pointIndex = null;
let gridSize = readStorage(gridKey, 0);
if (![0, .5, 1].includes(gridSize)) gridSize = 0;
let gesture = null;
let editFrame = 0;
let history = [];
let redoHistory = [];
let preview = null;
let previewSetup = null;
let previewSituation = null;
let previewSnap = 0;
let previewLabPlan = "";
let previewGamePlan = false;
let previewPractice = null;
let practiceReady = false;
let practiceDrawing = null;
let motionPreview = null;
let coveragePreview = null;
let filmCoverage = null;
let coverageFocus = [];
let lineFocus = [];
let fieldSetup = play;
let fitPreview = null;
let fitFocus = null;
let showFitPaths = false;
let fieldFitPlan = null;
let fieldFitGaps = [];
let selectedFitGap = null;
let paths = "team";
let librarySide = "offense";
let situation = gameSituation(play);
let time = 0;
let atEdit = true;
let activeAnalysis = null;
let completedLabKey = "";
let labSetup = play;
let playing = false;
let frameHandle = 0;
let lastFrame = null;
let view = { width: 0, height: 0 };
let viewRatio = 0;
let zoomIndex = 0;
let cameraCenter = null;
let panMode = false;
let resultKey = "";
let reviewedPreview = null;
let noticeTimer = 0;
let seriesRun = null;
let scoutChoices = [];

const activeDrive = () => drive?.status === "active";
const automaticDrive = () => Boolean(drive?.seed && drive.caller !== "manual");
const film = () => !atEdit && previewSetup;
const isPreSnap = () => atEdit || practiceReady;
const newSeed = () => Math.floor(Math.random() * 0xffffffff) + 1;
const isRunPlay = (setup = play) => OFFENSIVE_CALLS[setup.offenseCall].type === "run";

function makeOptions(select, pairs, value) {
  select.replaceChildren(...pairs.map(([key, label]) => new Option(label, key, false, String(key) === String(value))));
}

function updateCallCard(setup, team, detail, edited) {
  const name = callName(setup, team);
  $(team + "-call").title = name;
  $(team + "-call-name").textContent = name;
  $(team + "-call-detail").textContent = detail;
  const badge = $(team + "-call-edited");
  badge.hidden = !edited;
  badge.textContent = edited ? "Edited" : "";
}

function updateFieldCalls(setup) {
  const personnel = setup.personnel || "11";
  const formation = pickFormation(personnel, setup.formation);
  const install = DEFENSE_INSTALLS[defenseInstallKey(setup)];
  const rushers = setup.defense.filter(player => player.kind === "blitz").length;
  updateCallCard(setup, "offense", personnel + " personnel · " + FORMATIONS[formation].name, setup.customOffense);
  updateCallCard(setup, "defense", install?.name || DEFENSE_PACKAGES[defensePackageID(setup)].name, setup.customDefense);
  $("defense-rush-detail").textContent = " · " + rushers + " rushing";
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
  if (nextSide !== side || id && id !== selected[nextSide]) pointIndex = null;
  side = nextSide;
  if (id) selected[side] = id;
  updateEditor();
  drawField();
}

function saveDraft() {
  writeWorkspace(draftKey, play);
  writeWorkspace(driveKey, drive);
}

function writeWorkspace(key, value) {
  if (writeStorage(key, value)) pendingWorkspaceWrites.delete(key);
  else pendingWorkspaceWrites.add(key);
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
  previewSetup = null;
  previewSituation = null;
  filmCoverage = null;
  previewSnap = 0;
  previewLabPlan = "";
  previewGamePlan = false;
  previewPractice = null;
  practiceReady = false;
  coverageFocus = [];
  lineFocus = [];
  fitFocus = null;
  seriesRun = null;
  reviewedPreview = null;
  $("play-breakdown").hidden = true;
  $("replay-rep").hidden = true;
  time = 0;
  atEdit = true;
  resultKey = "";
  stopAnalysis();
}

function canTarget(id, matchup = play) {
  const player = matchup.offense.find(player => player.id === id);
  return player && player.kind === "route" && player.path.length && protectionJob(matchup, id) !== "block";
}

function boardState() {
  return { play: copy(play), drive };
}

function changed(action, editedSide) {
  history.push(boardState());
  if (history.length > 50) history.shift();
  redoHistory = [];
  action();
  if (editedSide === "offense") play.customOffense = true;
  if (editedSide === "defense") play.customDefense = true;
  // Installing an edge rule leaves the existing alignment, motion and progression intact.
  if (editedSide !== "edge") {
    if (play.qbRead !== "auto" && !canTarget(play.qbRead)) play.qbRead = "auto";
    if (Array.isArray(play.qbProgression)) play.qbProgression = [...new Set(play.qbProgression)].filter(id => ELIGIBLE.includes(id) && canTarget(id));
    if (play.motion?.player && !motionPlayers(play).some(p => p.id === play.motion.player)) play.motion = null;
    play.defense = alignCoverage(play);
  }
  invalidatePlayback();
  saveDraft();
  refresh();
}

function restoreBoardState(state) {
  play = state.play;
  drive = state.drive;
  invalidatePlayback();
  saveDraft();
  refresh();
}

function undo() {
  if (!history.length || gesture || seriesRun) return;
  const previous = history.pop();
  redoHistory.push(boardState());
  restoreBoardState(previous);
  notify("Last change undone.");
}

function redo() {
  if (!redoHistory.length || gesture || seriesRun) return;
  const next = redoHistory.pop();
  history.push(boardState());
  restoreBoardState(next);
  notify("Last change restored.");
}

function loadOffense(call) {
  pointIndex = null;
  play = stockOffense(play, call);
}

function loadDefense(call) {
  pointIndex = null;
  play = stockDefense(play, call);
}

function loadBoardSetup(setup) {
  pointIndex = null;
  const previousSpot = gameSituation(play);
  play = restoreSavedDefense(copy(setup));
  if (activeDrive()) {
    Object.assign(play, { ballOn: previousSpot.ballOn, down: previousSpot.down, toGo: previousSpot.toGo });
    applyHash(play, previousSpot.hash, previousSpot.hashProfile);
  }
}

function applyBookEntry(entry) {
  pointIndex = null;
  if (entry.kind === "matchup") loadBoardSetup(entry.play);
  else {
    play = bookMatchup(play, entry);
    side = entry.kind;
  }
}

function selectBoardCall(team, value) {
  const saved = value.startsWith("book:") && callBook.entries().find(entry => entry.kind === team && entry.id === value.slice(5));
  if (!saved && !Object.hasOwn(team === "offense" ? OFFENSIVE_CALLS : DEFENSIVE_CALLS, value)) return;
  changed(() => {
    side = team;
    if (saved) applyBookEntry(saved);
    else if (team === "offense") loadOffense(value);
    else loadDefense(value);
  });
  boardShell.selectPane("assignment-panel");
}

function updateMatchup() {
  const personnel = play.personnel || "11";
  const formation = pickFormation(personnel, play.formation);
  const packageID = defensePackageID(play);
  const defensePackage = DEFENSE_PACKAGES[packageID];
  const install = DEFENSE_INSTALLS[defenseInstallKey(play)];
  const isRun = OFFENSIVE_CALLS[play.offenseCall].type === "run";
  makeOptions($("personnel"), optionPairs(PERSONNEL), personnel);
  makeOptions($("formation"), optionPairs(FORMATIONS).filter(([id]) => pickFormation(personnel, id) === id), formation);
  makeOptions($("defense-package"), optionPairs(DEFENSE_PACKAGES), packageID);
  $("defense-package-note").textContent = (install || defensePackage).note;
  makeOptions($("protection"), optionPairs(PROTECTIONS).filter(([id]) => canUseProtection(play, id)), play.protection);
  makeOptions($("qb-response"), optionPairs(QB_RESPONSES), play.qbResponse || "balanced");
  makeOptions($("protection-point"), [["auto", "Auto-detect the front"], ...play.defense.map(p => [p.id, p.label + " · " + p.name])], play.protectionPoint || "auto");
  $("rep-mode").value = play.repMode || "varied";
  $("open-motion").dataset.active = String(Boolean(motionPreview));
  $("open-motion").textContent = motionPreview ? "Motion · " + motionPreview.label : "Pre-snap motion";
  if ($("motion-dialog").open) updateMotionControls();
  makeOptions($("stunt"), [["", "Choose a stunt"], ...optionPairs(STUNTS)], "");
  $("stunt-hint").textContent = packageID === "odd34" ? "The end and nose exchange rush lanes." : "The end and tackle exchange rush lanes.";
  for (const id of ["protection", "qb-response", "protection-point", "compare-protections", "compare-pressure", "open-qb-order"]) $(id).disabled = isRun;
  if ($("qb-order-dialog").open) drawQBOrder();
  $("protection-label").textContent = isRun ? "Pass protection (pass plays)" : "Pass protection";
  const callout = $("protection-callout");
  callout.hidden = isRun;
  if (!isRun) {
    const protection = protectionFront(fieldSetup);
    const cover = protection.scheme.slide === "man" ? "5-0 man" : (protection.scheme.slide === "full" ? "Full" : "Half") + " slide " + (protection.direction > 0 ? "right" : "left");
    const count = play.offense.filter(p => p.id !== "QB" && (p.kind === "block" || protectionJob(play, p.id))).length;
    const chipCount = play.offense.filter(p => p.path.length && usesChipRelease(play, p, OFFENSIVE_CALLS[play.offenseCall].screen)).length;
    const chips = chipCount ? " · " + chipCount + " chip-release" : "";
    callout.textContent = cover + " · " + count + " in protection" + chips + (protection.point ? " · Point " + protection.point.label : "");
  }
  const count = callBook.entries().length;
  $("saved-count").textContent = count ? String(count) : "";
}

function setDefenseKind(player, kind) {
  const placed = fieldSetup.defense.find(defender => defender.id === player.id);
  const center = play.offense.find(p => p.id === "C").x;
  changed(() => {
    delete player.drawnManSteps;
    if (player.kind === "spy" || kind === "spy") player.path = [];
    if (kind === "man" && player.path.length) {
      if (player.fixedAlignment !== false) {
        [player.x, player.y] = playerOrigin(placed);
        player.fixedAlignment = true;
      }
      player.path = [];
    }
    player.kind = kind;
    if (kind === "blitz") {
      player.gap ||= defaultGap(placed, center);
      player.delay ??= 0;
    } else if (kind === "man") {
      player.target ||= defaultMan({ ...placed, x: placed.x - center });
    } else if (kind === "zone") {
      player.zone ||= defaultZone({ ...placed, x: placed.x - center });
    }
  }, "defense");
}

function defenseAssignment(player, container) {
  const base = defaultDefenderType(play, player);
  const aligned = fieldSetup.defense.find(defender => defender.id === player.id);
  const optionsByType = Object.entries(DEFENDER_TYPES).map(([type, { name }]) => [type, type + " · " + name]);
  const personnel = addSelect("Defender in this spot", [["", "Default · " + DEFENDER_TYPES[base].name], ...optionsByType],
    player.defenderType || "", type => {
      const index = play.defense.findIndex(defender => defender.id === player.id);
      changed(() => {
        play.defense[index] = assignDefender(player, defensePackageID(play), type || null);
      }, "defense");
    });
  container.append(personnel);
  if (player.defenderType) {
    const hint = document.createElement("p");
    hint.className = "assignment-help personnel-hint";
    hint.textContent = defenderName(player) + " keeps the " + player.name.toLowerCase() + " assignment.";
    container.append(hint);
  }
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
  options.append(addSelect("Alignment", [["auto", "Follow call alignment"], ["fixed", "Hold this spot"]],
    (player.fixedAlignment ?? Boolean(player.path.length)) ? "fixed" : "auto", value => {
      changed(() => {
        if (value === "fixed") {
          const spot = fieldSetup.defense.find(item => item.id === player.id);
          [player.x, player.y] = playerOrigin(spot);
          player.fixedAlignment = true;
        } else {
          player.fixedAlignment = false;
        }
      }, "defense");
    }));
  if (["man", "zone"].includes(player.kind)) {
    options.append(addSelect("At the line", [["", "As aligned"], ...optionPairs(PRESS_TECHNIQUES)], player.pressTechnique || "", technique => {
      changed(() => {
        if (technique) player.pressTechnique = technique;
        else delete player.pressTechnique;
      }, "defense");
    }));
  }
  if (player.kind === "blitz") {
    const gaps = player.path.length ? [["custom", "Drawn rush path"], ...optionPairs(GAPS)] : optionPairs(GAPS);
    const followsFront = aligned.frontRushX !== undefined;
    if (player.frontLane || player.frontRush || defensePackageID(play) !== "nickel" && ["LE", "NT", "DT", "RE"].includes(player.id)) {
      gaps.unshift(["front", followsFront ? "Front default · " + RUN_GAPS[aligned.frontFitGap].name : "Follow front lane"]);
    }
    options.append(
      addSelect("Rush lane", gaps, player.path.length ? "custom" : followsFront ? "front" : player.gap, gap => {
        if (gap === "custom") return;
        changed(() => {
          player.rushGapOverride = gap !== "front";
          if (gap !== "front") player.gap = gap;
          player.path = [];
        }, "defense");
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
    if (backCoverageTarget(player, play.offense)) {
      options.append(addSelect("If the back stays in", [["cover", "Keep the back"], ["rush", "Green dog · add to rush"]],
        player.greenDog ? "rush" : "cover", value => {
          changed(() => { if (value === "rush") player.greenDog = true; else delete player.greenDog; }, "defense");
        }));
    }
  } else if (player.kind === "zone") {
    const zones = optionPairs(ZONES);
    if (player.frontZone) zones.unshift(["strength", "Follow strength · " + ZONES[aligned.zone].name]);
    if (player.path.length) zones.unshift(["custom", "Drawn zone landmark"]);
    options.append(addSelect("Zone landmark", zones, player.path.length ? "custom" : player.frontZone ? "strength" : player.zone, zone => {
      if (zone === "custom" || zone === "strength") return;
      changed(() => { player.zone = zone; player.path = []; delete player.frontZone; }, "defense");
    }));
    const job = coveragePreview?.jobs.get(player.id);
    const current = player.matchRule || (player.match ? "vertical" : "call");
    options.append(
      addSelect("Zone technique", [["", "Use call or landmark"], ...optionPairs(ZONE_TECHNIQUES)], player.zoneTechnique || "", technique => {
        changed(() => { player.zoneTechnique = technique || undefined; }, "defense");
      }),
      addSelect("Match rule", optionPairs(MATCH_RULES), current, rule => {
        changed(() => {
          player.matchRule = rule;
          if (["vertical", "seam", "lock"].includes(rule)) player.match ||= (player.x < 0 ? "left2" : "right2");
        }, "defense");
      })
    );
    if (["vertical", "seam", "lock"].includes(current)) options.append(
      addSelect("Match key at the snap", [...optionPairs(MATCH_KEYS), ...eligibleOptions()], player.match || "right2", target => {
        changed(() => { player.match = target; }, "defense");
      })
    );
    if (options.childElementCount) container.append(options);
    const note = current === "call" && player.coverageSlot ? job?.name
      : current === "call" || current === "off" ? ZONE_TECHNIQUES[job?.technique || "drop"].note : MATCH_RULES[current]?.note;
    appendPathActions(container, player, note || "Choose a drop or read rule.");
    return;
  }
  if (options.childElementCount) container.append(options);
  if (player.kind === "blitz" && !isRunPlay()) {
    const targets = [["", "Use rush assignment"], ["auto", "Chuck nearby TE"]];
    for (const receiver of play.offense.filter(p => isTightEnd(play, p))) {
      targets.push([receiver.id, "Chuck " + receiver.label + " · " + receiver.name]);
    }
    if (player.chuckTarget && !targets.some(([id]) => id === player.chuckTarget)) {
      targets.push([player.chuckTarget, "Chuck " + player.chuckTarget + " · TE unavailable"]);
    }
    container.append(addSelect("Before the rush", targets, player.chuckTarget || "", target => {
      changed(() => {
        if (target) player.chuckTarget = target;
        else delete player.chuckTarget;
      }, "defense");
    }));
  }
  const help = {
    blitz: player.chuckTarget && !isRunPlay() ? "Redirect the TE at the line, then follow the rush path. Rush if the TE blocks or releases away."
      : player.finish === "contain" ? "Keep outside leverage and close if the runner turns upfield." : "Choose a gap or draw the rush path.",
    man: backCoverageTarget(player, play.offense) ? player.greenDog ? "Key the back first. Add to the rush when he stays in protection."
      : "Read the back from the snap. Use Move to set the defender’s starting spot."
      : "Follow the assigned receiver. Draw a path to set the defender’s first steps.",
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
  if (isRun && player.kind === "block") {
    options.append(addSelect("Run block type", optionPairs(RUN_BLOCK_TYPES), player.runBlock || "auto", value => {
      changed(() => { player.runBlock = value === "auto" ? undefined : value; }, "offense");
    }));
  }
  options.className = "assignment-options";
  const designedRunner = call.run && (call.run.carrier || "RB") === player.id;
  if (designedRunner && !call.run.read && play.offense.some(p => {
    const job = runBlockJob(play.offenseCall, p);
    return job && job !== "sift" && p !== player;
  })) {
    options.append(addSelect("Runner pace", [["follow", "Follow lead blocks"], ["direct", "Run at full pace"]], play.runTempo || "follow", value => {
      changed(() => { play.runTempo = value; });
    }));
  }
  if (player.role === "qb") {
    if (!isRun) {
      options.append(makeButton("Set QB progression", "button outline", openQBOrder));
    }
    if (options.childElementCount) container.append(options);
    const qbHelp = call.run?.read ? "Draw the keeper path if the QB reads the edge defender crashing inside."
      : call.run?.direct ? "Draw the quarterback’s track behind the lead blocks."
      : call.run?.carrier === "QB" ? "Draw the runner’s path after the quarterback shows pass."
      : isRun ? "Draw the quarterback’s path to the handoff." : "Draw a custom dropback or rollout.";
    appendPathActions(container, player, qbHelp);
    return;
  }

  if (player.role === "line") {
    if (options.childElementCount) container.append(options);
    const job = isRun && runBlockJob(play.offenseCall, player);
    const tip = { kick: "Pull and kick the defender away from the lane.", wrap: "Pull behind the line and turn up into the lane.",
      reach: "Get outside the edge defender and seal the lane.", lead: "Insert through the lane ahead of the runner.",
      sift: "Cross the formation to block away from the run flow." }[job];
    appendPathActions(container, player, tip || "Draw the lineman’s path to a block. Bend the path behind the line for a pull.");
    return;
  }

  if (player.id === "RB" && isRun && call.run.carrier !== "QB") {
    if (options.childElementCount) container.append(options);
    appendPathActions(container, player, "Draw the runner’s track through the line of scrimmage.");
    return;
  }

  const passJob = protectionJob(play, player.id);
  const chipAllowed = !isRun && canChip(play, player, call.screen);
  if (passJob === "block") {
    const blockField = player.blockPath?.length || player.kind !== "block" ? "blockPath" : "path";
    if (chipAllowed) addChipControls(player, container);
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
        if (kind === "block") {
          delete player.chipTarget;
          delete player.chipTime;
        }
      }, "offense");
    });
    button.setAttribute("aria-pressed", String(player.kind === kind));
    actions.append(button);
  }
  container.append(actions);
  if (player.kind === "route") {
    options.append(addSelect("Route template", quickRoutes, "", route => {
      if (route) changed(() => { player.path = routeTemplate(player, route, play.offense.find(item => item.id === "C").x); }, "offense");
    }));
  }
  if (options.childElementCount) container.append(options);
  if (chipAllowed) addChipControls(player, container);
  const routeHelp = player.chipTarget ? "Draw the route this player runs after helping the tackle."
    : passJob === "check" ? "Draw the RB release route. The back checks for pressure first."
    : "Draw a route from the player or pick a template.";
  appendPathActions(container, player, player.kind === "route" ? routeHelp
    : isRun ? "Draw at least two waypoints to set a timed lead or pull path." : "Draw to set a blocking landmark.");
}

function addChipControls(player, container) {
  const targets = [["", "No chip"], ["auto", "Chip the near edge"]];
  for (const defender of play.defense) targets.push([defender.id, "Chip " + defender.label + " · " + defender.name]);
  const controls = document.createElement("div");
  controls.className = "assignment-options contact-controls";
  controls.append(addSelect("Chip & release", targets, player.chipTarget || "", target => {
    changed(() => {
      if (!target) {
        delete player.chipTarget;
        delete player.chipTime;
        return;
      }
      if (player.kind !== "route" || !player.path.length) {
        const center = play.offense.find(p => p.id === "C").x;
        player.path = routeTemplate(player, "flat", center);
      }
      player.kind = "route";
      player.chipTarget = target;
    }, "offense");
  }));
  if (player.chipTarget) controls.append(addSelect("Chip contact time", CHIP_TIMINGS, player.chipTime ?? .28, seconds => {
    changed(() => { player.chipTime = Number(seconds); }, "offense");
  }));
  container.append(controls);
}

function appendPathActions(container, player, helpText, field = "path") {
  const bar = document.createElement("div");
  bar.className = "path-actions";
  const help = document.createElement("p");
  help.className = "assignment-help";
  help.textContent = helpText;
  bar.append(help);
  if (player[field]?.length) {
    const button = makeButton("Clear", "button outline", () => changed(() => {
      player[field] = [];
      if (side === "defense") delete player.drawnManSteps;
    }, side));
    button.setAttribute("aria-label", "Clear selected player’s path");
    bar.append(button);
  }
  container.append(bar);
}

const fieldToolTips = {
  draw: "Drag a player to draw.",
  move: "Drag a player to set their alignment.",
  points: "Tap turf to add a point. Drag a point to move it."
};

function updateFieldToolTip() {
  const tip = $("field-tool-tip");
  const back = atEdit && side === "defense" && mode !== "move" && backCoverageTarget(selectedPlayer(), play.offense);
  const message = panMode ? "Drag the field to pan." : practiceReady ? "Review the play, then tap Run play."
    : previewPractice ? "Reset to review the starting formation." : !atEdit ? "Reset to edit the play."
    : showFitPaths ? "Select a gap to trace its fit."
      : back ? "Man on " + back.label + " · Use Move to set alignment." : fieldToolTips[mode];
  if (tip.textContent !== message) tip.textContent = message;
}

function updateDrawingTools() {
  for (const tool of ["draw", "move", "points"]) $(tool + "-mode").setAttribute("aria-pressed", String(!panMode && tool === mode));
  $("pan-field").setAttribute("aria-pressed", String(panMode));
  const tools = $("field-view-trigger");
  tools.toggleAttribute("data-pan", panMode);
  tools.setAttribute("aria-label", panMode ? "Tools, pan active" : "Tools");
  canvas.classList.toggle("is-moving", mode === "move");
  canvas.classList.toggle("is-panning", panMode);
  $("field-grid").value = String(gridSize).replace(/^0\./, ".");
  updateFieldToolTip();
  updatePointTools();
}

function fieldAssignment(player) {
  const call = OFFENSIVE_CALLS[play.offenseCall];
  if (side === "defense") {
    const fit = call.type === "run" && fitPreview?.jobs.get(player.id);
    if (fit?.role === "back") return "Man on " + fit.target + " · from snap";
    if (fit) return "Run fit · " + jobText(fit);
    const press = player.pressTechnique === "bail" ? "Press bail" : player.pressTechnique === "jam" ? "Press" : "";
    if (player.kind === "zone") {
      const job = coveragePreview?.jobs.get(player.id);
      const landmark = ZONES[job?.zone || player.zone]?.name;
      if (press) return press + " · " + (job?.name || landmark || "Zone");
      return player.path.length ? "Drawn zone drop" : landmark ? "Zone · " + landmark : "Zone coverage";
    }
    if (player.kind === "man") {
      const receiver = play.offense.find(item => item.id === player.target);
      const back = backCoverageTarget(player, play.offense);
      const readsFromSnap = back || (edgeTightEndTarget(player, play) && !defensePath(player, play.offense, play).length);
      return receiver ? (press ? press + " · " : "") + "Man on " + receiver.label +
        (back && player.greenDog ? " · green dog" : readsFromSnap ? " · from snap" : "") : "Man coverage";
    }
    if (player.kind === "spy") return "QB spy";
    if (player.chuckTarget) return "Chuck TE & rush";
    if (player.finish === "contain") return "Edge contain";
    if (player.path.length) return "Drawn rush path";
    const aligned = fieldSetup.defense.find(item => item.id === player.id);
    const lane = aligned?.frontRushX !== undefined ? RUN_GAPS[aligned.frontFitGap]?.name : GAPS[player.gap]?.name;
    return lane ? "Rush · " + lane : "Pass rush";
  }
  if (call.type === "run") {
    if (player.id === (call.run?.carrier || "RB")) return "Run track";
    if (player.role === "qb") return call.run?.read ? "Read the edge" : "Handoff";
    if (player.kind === "block") return RUN_BLOCK_TYPES[runBlockJob(play.offenseCall, player)]?.name || "Run block";
  }
  if (player.role === "qb") return player.path.length ? "Drawn dropback" : "Dropback & reads";
  if (usesChipRelease(play, player, call.screen)) return "Chip & release";
  const passJob = protectionJob(play, player.id);
  if (passJob === "check") return "Check & release";
  if (player.kind === "block" || passJob === "block") return "Pass protection";
  if (call.screen?.target === player.id) return "Screen target";
  return player.path.length ? "Route · " + player.path.length + (player.path.length === 1 ? " point" : " points") : "Draw a route";
}

function updateEditor() {
  for (const team of ["defense", "offense"]) $("edit-" + team).setAttribute("aria-pressed", String(team === side));
  updateDrawingTools();
  $("undo").disabled = !history.length;
  $("redo").disabled = !redoHistory.length;
  const issue = formationIssue(play.offense);
  const hint = $("field-hint");
  hint.dataset.issue = String(Boolean(issue));
  hint.textContent = issue;
  hint.hidden = !issue;
  makeOptions($("players"), play[side].map(player => [player.id, player.label + " · " + player.name]), selected[side]);

  const player = selectedPlayer();
  const title = player.name + (player.defenderType ? " (" + player.defenderType + ")" : "");
  const job = fieldAssignment(player);
  const selection = $("field-selection");
  selection.dataset.team = side;
  selection.setAttribute("aria-label", "Edit " + player.label + ", " + title + ". " + job);
  $("selection-marker").textContent = player.label;
  $("selection-name").textContent = title;
  $("selection-job").textContent = job;
  $("player-pill").className = "player-pill " + side;
  $("player-pill").textContent = player.label + (player.defenderType ? " · " + player.defenderType : "");
  const tools = $("assignment-tools");
  tools.replaceChildren();
  if (side === "defense") {
    defenseAssignment(player, tools);
    runAssignment(player, tools);
  }
  else offenseAssignment(player, tools);
}

function runAssignment(player, container) {
  const details = document.createElement("details");
  details.className = "advanced-matchup";
  details.open = isRunPlay();
  const title = document.createElement("summary");
  title.textContent = "Run assignment";
  const options = document.createElement("div");
  options.className = "advanced-controls";
  const role = player.runRole || "auto";
  options.append(addSelect("Run job", optionPairs(RUN_ROLES), role, value => {
    changed(() => {
      player.runRole = value === "auto" ? undefined : value;
      if (["auto", "deep"].includes(value)) delete player.runGap;
      if (["force", "spill", "alley"].includes(value) && player.runGap) {
        player.runGap = player.runGap.endsWith("Left") ? "cLeft" : "cRight";
      }
    }, "defense");
  }));
  if (["gap", "cutback", "force", "spill", "alley"].includes(role)) {
    const gaps = ["gap", "cutback"].includes(role)
      ? optionPairs(RUN_GAPS).filter(([id]) => fitPreview?.gaps[id] !== undefined)
      : [["cLeft", "Left edge"], ["cRight", "Right edge"]];
    options.append(addSelect("Gap or side", [["", "From alignment"], ...gaps], player.runGap || "", value => {
      changed(() => { player.runGap = value || undefined; }, "defense");
    }));
  }
  const job = fitPreview?.jobs.get(player.id);
  if (job) {
    const hint = document.createElement("p");
    hint.className = "assignment-help";
    hint.textContent = jobText(job);
    options.append(hint);
  }
  details.append(title, options);
  container.append(details);
}

function drawQBOrder() {
  const concept = OFFENSIVE_CALLS[play.offenseCall];
  const available = ELIGIBLE.filter(id => canTarget(id));
  const order = readOrder(play, concept, available);
  const locked = order[0] === concept.screen?.target;
  const list = $("qb-order-list");
  list.replaceChildren();
  $("qb-order-note").textContent = !order.length ? "Draw an eligible receiver’s route to set a progression."
    : locked ? "The designed screen stays first. Set the order of the outlets behind it."
    : "Set the order the quarterback checks routes. The QB can still take a clear window or throw hot against pressure.";
  $("reset-qb-order").disabled = !play.qbProgression?.length && (!play.qbRead || play.qbRead === "auto");
  for (const [index, id] of order.entries()) {
    const player = play.offense.find(item => item.id === id);
    const row = document.createElement("li");
    const label = document.createElement("span");
    label.className = "qb-order-label";
    label.textContent = player.label + " · " + player.name + (locked && !index ? " · Screen" : "");
    const actions = document.createElement("div");
    actions.className = "review-tools";
    for (const [text, direction] of [["Up", -1], ["Down", 1]]) {
      const target = index + direction;
      const button = makeButton(text, "button outline", () => {
        const next = [...order];
        [next[index], next[target]] = [next[target], next[index]];
        changed(() => { play.qbProgression = next; play.qbRead = "auto"; });
        const same = $("qb-direction-" + id + "-" + text);
        (same?.disabled ? $("qb-direction-" + id + "-" + (direction < 0 ? "Down" : "Up")) : same)?.focus();
      });
      button.id = "qb-direction-" + id + "-" + text;
      button.disabled = target < 0 || target >= order.length || locked && (index === 0 || target === 0);
      button.setAttribute("aria-label", "Move " + player.label + " " + text.toLowerCase() + " in progression");
      actions.append(button);
    }
    row.append(label, actions);
    list.append(row);
  }
}

function openQBOrder() {
  if (isRunPlay()) return;
  if (!atEdit) resetToEdit();
  drawQBOrder();
  openDialog("qb-order-dialog");
}

function resultAtTime() {
  const preSnap = isPreSnap();
  const ended = !preSnap && preview && time >= preview.duration - .0001;
  if (ended && reviewedPreview !== preview) showPlayBreakdown();
  const keyPressure = formatPressure(preview?.pressure && time >= preview.pressure.time ? preview.pressure : null);
  const keyPass = preview?.pass && time >= preview.pass.start ? formatTime(preview.pass.start) : "—";
  const status = ended ? "Final" : playing ? (time < 0 ? "Pre-snap" : "Live") : preSnap ? "Ready" : "Paused";
  const rushers = !preSnap && preview ? (ended ? preview.rush?.sent ?? preview.rushers : preview.rushers)
    : (film() || play).defense.filter(player => player.kind === "blitz").length;
  const key = [status, keyPressure, keyPass, preview?.result?.title, rushers].join("|");
  if (key === resultKey) return;
  resultKey = key;
  const state = $("result-state");
  state.textContent = status;
  state.dataset.kind = ended ? preview.result.kind : "";
  $("result-outcome").textContent = ended ? preview.result.title : preSnap ? "Run a play to see the outcome." : "Play in progress";
  $("result-outcome").dataset.complete = String(Boolean(ended));
  $("result-note").hidden = !ended;
  $("result-note").textContent = ended ? preview.result.note : "";
  $("rushers-stat").textContent = rushers;
  $("pressure-stat").textContent = keyPressure;
  $("release-stat").textContent = keyPass;
  $("open-film").dataset.ready = String(Boolean(ended));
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
      boardShell.closeModal("film-dialog");
      fitFocus = event.fit || null;
      seek(event.time, event.lineAction ? { lineLinks: event.links } : { coverageLinks: event.links });
      if (window.matchMedia("(max-width: 780px)").matches) $("pitch").scrollIntoView({ block: "center" });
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

function updatePlaybackTime(ended, announce = false) {
  const slider = $("time-slider");
  const preSnap = isPreSnap();
  const value = preSnap ? slider.min : String(time);
  if (slider.value !== value) slider.value = value;
  const elapsed = formatTime(preSnap ? 0 : time);
  if (announce || document.activeElement === slider) {
    slider.setAttribute("aria-valuetext", elapsed + " of " + formatTime(preview?.duration ?? 1));
  }
  const clock = $("clock");
  if (clock.textContent !== elapsed) clock.textContent = elapsed;
  const status = $("field-status");
  const scrambling = playing && preview?.scramble && time >= preview.scramble.start;
  const text = ended ? preview.result.title : preSnap ? "Pre-snap" : !playing ? "Paused"
    : time < 0 ? "Pre-snap motion" : scrambling ? "QB scrambling" : "Live";
  if (status.textContent !== text) status.textContent = text;
  resultAtTime();
}

function updateTransport() {
  const hasPlayback = Boolean(preview);
  const preSnap = isPreSnap();
  const ended = !preSnap && preview && time >= preview.duration - .0001;
  const status = playing ? "running" : ended ? "final" : preSnap ? "pre-snap" : "paused";
  const historical = film();
  const scripted = historical && previewPractice;
  updateFieldCalls(scripted ? historical : play);
  $("field-selection").hidden = !atEdit;
  updateFieldToolTip();
  $("point-tools").hidden = !editingPoints();
  const shown = historical ? previewSituation : situation;
  const spot = (shown.hashProfile === "hs" ? "HS · " : "") + fieldPosition(shown.ballOn);
  const distance = downAndDistance(shown);
  if ($("field-spot").textContent !== spot) $("field-spot").textContent = spot;
  if ($("field-distance").textContent !== distance) $("field-distance").textContent = distance;
  const defenseTool = isRunPlay(historical || play) ? "Run review" : "Coverage";
  if ($("open-coverage").textContent !== defenseTool) $("open-coverage").textContent = defenseTool;
  syncFieldFits();
  $("film-caption").hidden = !historical;
  $("return-run-lab").hidden = !historical || !previewLabPlan;
  $("return-game-plan").hidden = !historical || !previewGamePlan;
  $("practice-film-controls").hidden = !scripted;
  $("practice-film-cue").hidden = !scripted?.cue;
  $("practice-drawing").hidden = !practiceDrawing || Boolean(historical);
  if (scripted) {
    const cue = $("practice-film-cue");
    if (cue.textContent !== scripted.cue) cue.textContent = scripted.cue;
    $("practice-prev").disabled = !scripted.hasPrevious;
    $("practice-next").disabled = !scripted.hasNext;
  }
  if (historical) {
    const caption = $("film-matchup");
    const matchup = scripted ? "Rep " + (scripted.index + 1) + " of " + scripted.count + " · " + scripted.title
      : matchupName(historical)
      + (previewLabPlan ? " · " + previewLabPlan : historical.customDefense && !historical.defenseLabel ? " · edited defense" : "");
    if (caption.textContent !== matchup) caption.textContent = matchup;
  }
  $("pitch").dataset.status = status;
  $("pitch").dataset.outcome = ended ? preview.result.kind : "";
  $("play-symbol").classList.toggle("is-paused-icon", playing);
  const repeatable = historical || play.repMode === "repeatable";
  $("play-label").textContent = playing ? "Pause" : ended ? repeatable ? "Replay" : "New rep" : preSnap ? "Run play" : "Resume";
  $("run-play").disabled = Boolean(seriesRun);
  $("open-line").disabled = Boolean(seriesRun);
  $("pin-practice-rep").hidden = preSnap || !hasPlayback;
  $("rewind").disabled = !hasPlayback || preSnap;
  $("frame-controls").hidden = !hasPlayback || preSnap || playing;
  $("frame-back").disabled = !hasPlayback || time <= -(preview.motion?.duration || 0) + .0001;
  $("frame-forward").disabled = !hasPlayback || ended;
  const slider = $("time-slider");
  const duration = hasPlayback ? preview.duration : 1;
  slider.disabled = !hasPlayback || practiceReady;
  slider.min = String(-(preview?.motion?.duration || 0));
  slider.max = String(duration);
  $("review-reads").hidden = preSnap || !(preview?.reads?.reads.length || preview?.reads?.evidence) || !(ended || reviewedPreview === preview);
  updateDriveControls(ended);
  updatePlaybackTime(ended, true);
}

function refresh() {
  situation = gameSituation(play);
  play.defense = alignCoverage(play);
  fieldSetup = { ...play, defense: alignPassCoverage({ ...play, defense: alignRunFront(play) }) };
  motionPreview = planMotion(fieldSetup);
  const atSnap = motionPreview ? { ...fieldSetup, offense: motionPreview.offense, defense: motionPreview.defense } : fieldSetup;
  coveragePreview = coveragePlan(atSnap);
  fitPreview = runFitPlan(atSnap, { readID: OFFENSIVE_CALLS[play.offenseCall].run?.read, prepared: true });
  updateMatchup();
  updateEditor();
  updateTransport();
  drawField();
}

function advance(timestamp) {
  if (!playing) return;
  const previous = time;
  const first = lastFrame === null;
  if (!first) time = Math.min(preview.duration, time + (timestamp - lastFrame) / 1000 * Number($("speed").value));
  lastFrame = timestamp;
  if (time >= preview.duration) {
    stopPlayback();
    updateTransport();
    drawField();
    return;
  }
  updatePlaybackTime(false);
  if (first || previous < 0 || Math.round(previous / STEP) !== Math.round(time / STEP)) drawField();
  frameHandle = requestAnimationFrame(advance);
}

function startPlayback() {
  stopPlayback();
  coverageFocus = [];
  lineFocus = [];
  atEdit = false;
  practiceReady = false;
  playing = true;
  boardShell.selectPane("film-dialog");
  updateTransport();
  frameHandle = requestAnimationFrame(advance);
}

function togglePlayback() {
  if (gesture || seriesRun) return;
  if (playing) {
    stopPlayback();
    updateTransport();
    return;
  }
  const ended = preview && time >= preview.duration - .0001;
  if (!preview || (ended && !film() && play.repMode !== "repeatable")) {
    const seed = play.repMode === "repeatable" ? 0 : newSeed();
    preview = simulate(play, { seed });
  }
  if (isPreSnap() || ended) time = -(preview.motion?.duration || 0);
  startPlayback();
}

function replayRep() {
  if (!preview || gesture) return;
  time = -(preview.motion?.duration || 0);
  startPlayback();
}

function seek(seconds, { coverageLinks = [], lineLinks = [] } = {}) {
  if (!preview) return;
  stopPlayback();
  coverageFocus = coverageLinks;
  lineFocus = lineLinks;
  atEdit = false;
  practiceReady = false;
  time = clamp(seconds, -(preview.motion?.duration || 0), preview.duration);
  if (preview.duration - time <= .011) time = preview.duration;
  updateTransport();
  drawField();
}

function stepFilm(direction) {
  if (!preview || isPreSnap() || gesture || seriesRun) return;
  seek(stepFilmTime(time, direction, { step: STEP, duration: preview.duration, preroll: preview.motion?.duration }));
}

function resetToEdit() {
  if (previewSetup) invalidatePlayback();
  stopPlayback();
  coverageFocus = [];
  lineFocus = [];
  atEdit = true;
  time = 0;
  boardShell.selectPane("assignment-panel");
  updateTransport();
  drawField();
}

function stagePracticeRep() {
  stopPlayback();
  coverageFocus = [];
  lineFocus = [];
  fitFocus = null;
  atEdit = false;
  practiceReady = true;
  time = 0;
  reviewedPreview = null;
  $("play-breakdown").hidden = true;
  $("replay-rep").hidden = true;
  boardShell.selectPane("film-dialog");
  updateTransport();
  drawField();
}

function startFilm(setup, rep, { snapNumber = 0, labPlan = "", practiceRep = null, autoplay = true } = {}) {
  invalidatePlayback();
  previewSetup = setup;
  previewSituation = gameSituation(setup);
  previewSnap = snapNumber;
  previewLabPlan = labPlan;
  previewPractice = practiceRep;
  preview = rep;
  const motion = rep.motion;
  filmCoverage = coveragePlan(motion ? { ...setup, offense: motion.offense, defense: motion.defense } : setup);
  if (autoplay) replayRep();
  else stagePracticeRep();
  if (window.matchMedia("(max-width: 780px)").matches) $("pitch").scrollIntoView({ block: "nearest" });
}

function pointOnScreen(point) {
  return fieldToScreen(view, point);
}

function pointOnField(point) {
  const [x, y] = screenToField(view, point);
  return clampPoint([x, clamp(y, situation.back + .05, situation.front - .05)]);
}

function line(from, to, color, width = 1.1, dash = [], surface = ctx) {
  surface.setLineDash(dash);
  surface.beginPath();
  surface.moveTo(...from);
  surface.lineTo(...to);
  surface.strokeStyle = color;
  surface.lineWidth = width;
  surface.stroke();
  surface.setLineDash([]);
}

function background(situation) {
  const ctx = turfCtx;
  const gridLine = (from, to, color, width, dash) => line(from, to, color, width, dash, ctx);
  const { width, height, insetX, insetY } = view;
  const top = insetY;
  const bottom = height - insetY;
  const left = pointOnScreen([FIELD.left, 0])[0];
  const right = pointOnScreen([FIELD.right, 0])[0];
  const leftInk = Math.max(insetX, left);
  const rightInk = Math.min(width - insetX, right);
  const visible = y => y >= top && y <= bottom;
  const { toGo, goal } = situation;
  const firstDownY = pointOnScreen([0, toGo])[1];
  const snapY = pointOnScreen([0, 0])[1];
  const showFirstDown = toGo < goal - .04 && visible(firstDownY);
  const firstDownLabel = showFirstDown && firstDownY + 14 <= bottom && Math.abs(firstDownY - snapY) >= 15;
  const snapLabelY = snapY + (snapY + 14 <= bottom ? 11 : -10);
  const grass = ctx.createLinearGradient(0, 0, 0, height);
  grass.addColorStop(0, "#255b47");
  grass.addColorStop(.6, "#1f4f40");
  grass.addColorStop(1, "#193e33");
  ctx.fillStyle = "#102f26";
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = grass;
  ctx.fillRect(leftInk, top, rightInk - leftInk, bottom - top);
  const yAt = yard => pointOnScreen([0, yard - situation.ballOn])[1];
  ctx.save();
  ctx.beginPath();
  ctx.rect(leftInk - 1, top - 1, rightInk - leftInk + 2, bottom - top + 2);
  ctx.clip();

  function shade(from, to, color) {
    const topY = Math.max(top, yAt(to));
    const bottomY = Math.min(bottom, yAt(from));
    if (bottomY <= topY) return;
    ctx.fillStyle = color;
    ctx.fillRect(leftInk, topY, rightInk - leftInk, bottomY - topY);
  }

  for (let yard = 0; yard < 100; yard += 10) shade(yard, yard + 5, "#cdeed309");
  shade(-10, 0, "#255049");
  shade(100, 110, "#255049");
  shade(-40, -10, "#102f26");
  shade(110, 150, "#102f26");

  const start = Math.max(0, Math.ceil(situation.ballOn + view.bottom - .0001));
  const end = Math.min(100, Math.floor(situation.ballOn + view.top + .0001));
  const monoSize = width < 500 ? 11 : 13;
  const hashLeft = pointOnScreen([hashOffset("left", situation.hashProfile), 0])[0];
  const hashRight = pointOnScreen([hashOffset("right", situation.hashProfile), 0])[0];
  ctx.font = "700 " + monoSize + "px ui-monospace, monospace";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#b8d9c9cc";
  for (let yard = start; yard <= end; yard++) {
    const y = yAt(yard);
    if (yard === 0 || yard === 100) {
      gridLine([left, y], [right, y], "#e2fff1da", 1.85);
      continue;
    }
    if (yard % 5 === 0) {
      gridLine([left, y], [right, y], yard % 10 === 0 ? "#cde9dd52" : "#b7d6c82e", yard % 10 === 0 ? 1.1 : .8);
    } else {
      const half = width < 500 ? 2.3 : 3.4;
      for (const hash of [hashLeft, hashRight, left + half, right - half]) {
        gridLine([hash - half, y], [hash + half, y], "#bddbc24c", .85);
      }
    }
    if (yard % 10 === 0) {
      const numberY = y > top + 15 ? y - 9 : y + 10;
      const overlapsLabel = visible(snapY) && Math.abs(numberY - snapLabelY) < monoSize
        || firstDownLabel && Math.abs(numberY - firstDownY - 11) < monoSize;
      if (!overlapsLabel) {
        ctx.textAlign = "left";
        ctx.fillText(Math.min(yard, 100 - yard), leftInk + 7, numberY);
      }
      ctx.textAlign = "right";
      ctx.fillText(Math.min(yard, 100 - yard), rightInk - 7, numberY);
    }
  }
  const upperEnd = Math.max(top, yAt(110));
  const lowerEnd = Math.min(bottom, yAt(100));
  const lowerOwn = Math.min(bottom, yAt(-10));
  const upperOwn = Math.max(top, yAt(0));
  ctx.textAlign = "center";
  ctx.fillStyle = "#d7fff697";
  for (const [a, b] of [[upperEnd, lowerEnd], [upperOwn, lowerOwn]]) {
    if (b - a >= 20) ctx.fillText("END ZONE", width * .5, (a + b) * .5);
  }

  const endTop = Math.max(top, yAt(110));
  const endBottom = Math.min(bottom, yAt(-10));
  gridLine([left, endTop], [left, endBottom], "#cbebcf7b");
  gridLine([right, endTop], [right, endBottom], "#cbebcf7b");
  ctx.textAlign = "left";
  ctx.font = "700 10px ui-monospace, monospace";
  if (showFirstDown) {
    gridLine([left, firstDownY], [right, firstDownY], "#ffda90ad", 1.2, [6, 5]);
    if (firstDownLabel) {
      ctx.fillStyle = "#ffe5ae";
      ctx.fillText("1ST DOWN", leftInk + 7, firstDownY + 11);
    }
  }
  if (visible(snapY)) {
    gridLine([left, snapY], [right, snapY], "#b2ddffe0", 1.5, [7, 5]);
    ctx.fillStyle = "#cbecff";
    ctx.fillText("LOS", leftInk + 7, snapLabelY);
  }
  ctx.restore();
}

function arrow(points, color, opts = {}) {
  if (points.length < 2) return;
  const { dash = [], width = 2, head = true, alpha = 1, cap = false, outline = false } = opts;
  const plot = points.map(point => pointOnScreen(displayPoint(point)));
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
  if (outline) {
    ctx.lineWidth = width + 2.3;
    ctx.strokeStyle = "#102e29";
    ctx.stroke();
    ctx.lineWidth = width;
    ctx.strokeStyle = color;
  }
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

function drawZones(defense, jobs, display, live) {
  const landmarks = coverageLandmarks(defense, jobs, display).map(({ point, label, active }) => {
    const [x, y] = pointOnScreen(displayPoint(point));
    const deep = point[1] > 13;
    return { x, y, rx: (deep ? 5.65 : 4.2) * view.scaleX, ry: (deep ? 4.4 : 2.9) * view.scaleY, label, active };
  });
  if (!landmarks.length) return;
  const upper = Math.max(view.insetY, pointOnScreen([0, view.situation.front])[1]);
  const lower = Math.min(view.height - view.insetY, pointOnScreen([0, view.situation.back])[1]);
  ctx.save();
  ctx.beginPath();
  ctx.rect(view.insetX, upper, view.width - 2 * view.insetX, lower - upper);
  ctx.clip();
  ctx.setLineDash([4, 4]);
  ctx.globalAlpha = live ? .48 : 1;
  for (const { x, y, rx, ry, active } of landmarks) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = active ? "#a6bcfa37" : "#a6bcfa21";
    ctx.fill();
    ctx.strokeStyle = active ? "#c6d8ffc9" : "#afc7ff87";
    ctx.lineWidth = active ? 1.6 : 1.05;
    ctx.stroke();
  }
  if (!live) {
    ctx.setLineDash([]);
    ctx.font = "650 11px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineJoin = "round";
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = "#173c32";
    for (const { x, y, rx, ry, label, active } of landmarks) {
      const labelY = y - Math.min(14, ry * .55);
      const maxWidth = Math.max(28, 1.6 * rx);
      ctx.fillStyle = active ? "#edf3ff" : "#cadbfc";
      ctx.strokeText(label, x, labelY, maxWidth);
      ctx.fillText(label, x, labelY, maxWidth);
    }
  }
  ctx.restore();
}

function drawManLink(from, to, label, radius, active) {
  const color = active ? "#c4ffef" : "#93dfc6c2";
  const width = active ? 2 : 1.4;
  const dash = [2, 3];
  if (distance(from, to) > radius * 2 + 3) {
    line(from, to, color, width, dash);
    return;
  }
  // Offset close matchups to keep the receiver readable beside overlapping markers.
  const direction = to[0] < view.width / 2 ? 1 : -1;
  const x = (direction > 0 ? Math.max(from[0], to[0]) : Math.min(from[0], to[0])) + direction * (radius + 5);
  const y = (from[1] + to[1]) / 2;
  const bend = [x, y];
  line(from, bend, color, width, dash);
  line(bend, to, color, width, dash);
  ctx.save();
  ctx.font = "750 10px ui-monospace, monospace";
  ctx.textAlign = direction > 0 ? "left" : "right";
  ctx.textBaseline = "middle";
  ctx.lineWidth = 2.7;
  ctx.lineJoin = "round";
  ctx.strokeStyle = "#173c32";
  ctx.fillStyle = "#ffebc3";
  ctx.strokeText(label, x + direction * 3, y);
  ctx.fillText(label, x + direction * 3, y);
  ctx.restore();
}

function drawMatchupTag(tag, from, to) {
  const end = [tag.x, tag.y + (tag.y < from[1] ? 7 : -7)];
  ctx.save();
  line(from, end, "#b9eaff", 1.8);
  line(to, end, "#b9eaff", 1.8);
  ctx.font = "750 12px ui-monospace, monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  ctx.lineWidth = 4;
  ctx.strokeStyle = "#14382f";
  ctx.fillStyle = "#b9eaff";
  ctx.strokeText(tag.label, tag.x, tag.y, 54);
  ctx.fillText(tag.label, tag.x, tag.y, 54);
  ctx.restore();
}

function fieldPlayerPosition(player, team) {
  return gesture?.tool === "move" && gesture.team === team && gesture.id === player.id ? gesture.point : playerOrigin(player);
}

function drawCoverageLinks(setup, frame, display, radius, passCoverage) {
  const { paths, side, selected } = display;
  const focused = Boolean(frame && coverageFocus.length);
  const markers = focused && [...frame.offense, ...frame.defense].map(pointOnScreen);
  const recorded = time >= 0 ? frame : null;
  const matchups = focused ? coverageFocus : passCoverage || recorded && paths === "all"
    ? coverageMatchups(setup, recorded, display) : [];
  const reads = !focused && paths === "all" ? frame?.zones || [] : [];
  const contacts = paths !== "none" || focused ? frame?.contacts || [] : [];
  const links = [...matchups, ...reads].filter(([d, r]) => !contacts.some(([defender, receiver]) => d === defender && r === receiver));
  links.push(...contacts);
  for (const [defender, receiver, technique] of links) {
    const d = setup.defense.findIndex(player => player.id === defender);
    const r = setup.offense.findIndex(player => player.id === receiver);
    if (d < 0 || r < 0) continue;
    const from = frame ? frame.defense[d] : displayPoint(fieldPlayerPosition(setup.defense[d], "defense"));
    const to = frame ? frame.offense[r] : displayPoint(fieldPlayerPosition(setup.offense[r], "offense"));
    if (!from || !to) continue;
    const a = pointOnScreen(from);
    const b = pointOnScreen(to);
    const pair = (focused || technique === "press") && matchups.some(([d, r]) => d === defender && r === receiver);
    const tag = focused && pair && closeMatchupTag(view, a, b, radius, setup.defense[d].label, setup.offense[r].label, markers);
    if (tag) {
      drawMatchupTag(tag, a, b);
      continue;
    }
    const matchup = !technique && !focused;
    const closePress = technique === "press" && pair && distance(a, b) <= radius * 2 + 3;
    if (matchup || closePress) drawManLink(a, b, setup.offense[r].label, radius, side === "defense" && selected === defender);
    if (matchup) continue;
    const contact = ["chip", "chuck", "press"].includes(technique);
    const color = technique === "chip" ? "#ffd394" : technique === "chuck" ? "#deb9ff" : technique === "press" ? "#ffbbab"
      : focused ? "#b9eaff" : "#a4dcc976";
    line(a, b, color, contact || focused ? 2.4 : 1.3, [4, 4]);
  }
}

function fieldPaths(setup, jobs) {
  const live = !isPreSnap() && time >= 0;
  if (paths === "none" || live && paths !== "all") return;
  if (showFitPaths && atEdit && (!isRunPlay(setup) || paths !== "all")) return;
  const players = atEdit || !preview?.motion ? setup : preview.motion;
  const motion = atEdit ? motionPreview : preview?.motion;
  const activeRun = isRunPlay(setup);
  const call = OFFENSIVE_CALLS[setup.offenseCall];
  const contactLook = !live && !activeRun ? { ...setup, offense: players.offense, defense: players.defense } : null;
  const defenseOptions = { personnel: setup.personnel, defensePackage: setup.defensePackage, ...(live ? preview?.replay : {}) };
  for (const team of ["offense", "defense"]) {
    if (activeRun && team === "defense") continue;
    for (const placed of players[team]) {
      const editing = gesture?.team === team && gesture.id === placed.id;
      if (editing && gesture.tool === "draw" && gesture.path.length) continue;
      const player = editing && gesture.tool === "move" ? moveAssignment(placed, gesture.point) : placed;
      const active = side === team && selected[team] === player.id;
      if (active && editingPoints()) continue;
      if (paths !== "all" && (paths === "selected" ? !active : side !== team)) continue;
      const color = player.kind === "zone" ? colors.zone : player.kind === "spy" ? colors.spy : colors[team];
      const passJob = team === "offense" ? protectionJob(setup, player.id) : null;
      const isBlock = player.kind === "block" || passJob === "block";
      const blockRoute = isBlock && team === "offense" ? blockingPath(player, setup) : [];
      const zone = jobs?.get(player.id)?.zone;
      let path = team === "defense" ? defensePath(zone ? { ...player, zone } : player, players.offense, defenseOptions) : player.path;
      if (isBlock) path = blockRoute.length ? blockRoute : passJob === "block" ? [blockingPoint(player, setup)] : [];
      const alpha = live ? .17 : active ? .98 : side === team ? .66 : .55;
      const dashed = ["zone", "man", "spy"].includes(player.kind) || player.finish === "contain" || passJob === "check";
      if (path.length) {
        arrow([playerOrigin(player), ...path], color, {
          alpha, width: active && !live ? 2.65 : 1.8,
          dash: dashed ? [5, 5] : [],
          cap: isBlock, outline: active && !live
        });
      }
      if (!live && passJob === "check" && !isBlock) {
        arrow([playerOrigin(player), blockingPoint(player, setup)], color, { alpha: .7, width: 1.65, cap: true });
      }
      if (contactLook && team === "offense" && usesChipRelease(contactLook, player, call.screen) && player.path.length) {
        const target = chipTargetFor(contactLook, player);
        if (target) arrow([playerOrigin(player), playerOrigin(target)], "#ffd394", { dash: [3, 4], alpha: .9, width: 1.85, cap: true });
      }
      if (contactLook && team === "defense" && player.chuckTarget) {
        const target = chuckTargetFor(contactLook, player, receiver =>
          protectionJob(contactLook, receiver.id) !== "block");
        if (target) arrow([playerOrigin(player), playerOrigin(target)], "#deb9ff", { dash: [3, 4], alpha: .86, width: 1.85, head: false });
      }
      if (contactLook && team === "defense" && player.pressTechnique === "jam") {
        const target = pressTargetFor(contactLook, player);
        if (target && distance(playerOrigin(player), playerOrigin(target)) < 2.25) {
          arrow([playerOrigin(player), playerOrigin(target)], "#ffbbab", { head: false, alpha: .88, width: 2.2 });
        }
      }
      if (active && !live && team === "defense" && player.match) {
        const effective = motion?.offense || players.offense;
        const id = matchReceiver(player.match, receiverDistribution(effective));
        const receiver = effective.find(offense => offense.id === id);
        if (receiver) arrow([playerOrigin(player), playerOrigin(receiver)], colors.zone, { dash: [2, 4], head: false, alpha: .6 });
      }
    }
  }
  if (motion && !live && (paths === "all" || side === "offense" && (paths !== "selected" || motion.player === selected.offense))) {
    arrow([motion.from, motion.to], "#d9aaf7", { dash: [5, 5], width: 2.5, alpha: .95 });
  }
}

function drawEditPath(setup) {
  if (gesture?.tool !== "draw" || !gesture.path.length) return;
  const { team, id, initial, path } = gesture;
  const player = setup[team].find(p => p.id === id);
  if (!player) return;
  const passJob = team === "offense" ? protectionJob(setup, id) : null;
  const dashed = ["zone", "man", "spy"].includes(player.kind) || player.finish === "contain" || passJob === "check";
  const color = player.kind === "zone" ? colors.zone : player.kind === "spy" ? colors.spy : colors[team];
  arrow([initial, ...path], color, { width: 2.85, outline: true, cap: player.kind === "block" || passJob === "block",
    dash: dashed ? [5, 5] : [] });
}

const editingPoints = () => mode === "points" && !panMode && atEdit && !playing
  && !(side === "defense" && backCoverageTarget(selectedPlayer(), play.offense));

function pathField(team, id) {
  return team === "offense" && protectionJob(play, id) === "block" ? "blockPath" : "path";
}

function pointPath() {
  const player = fieldSetup[side].find(item => item.id === selected[side]);
  const field = pathField(side, player.id);
  const explicit = player[field] || [];
  if (explicit.length) return { player, field, points: explicit, removable: true };
  if (side === "offense") {
    const onBlock = field === "blockPath" || player.kind === "block";
    const inherited = onBlock ? blockingPath(player, fieldSetup) : [];
    const points = inherited.length ? inherited : onBlock ? [blockingPoint(player, fieldSetup)] : [];
    return { player, field, points, removable: false };
  }
  const zone = coveragePreview?.jobs.get(player.id)?.zone;
  const points = defensePath(zone ? { ...player, zone } : player, fieldSetup.offense, fieldSetup);
  return { player, field, points: player.kind === "blitz" ? points.slice(0, -1) : points, removable: false };
}

function updatePointTools() {
  $("point-tools").hidden = !editingPoints();
  if (!editingPoints()) return;
  const { player, points, removable } = pointPath();
  if (pointIndex !== null && pointIndex >= points.length) pointIndex = null;
  const center = play.offense.find(item => item.id === "C").x;
  const opts = [["end", "Auto insert or append"], ...points.map(([x, y], index) => {
    const dx = Number((x - center).toFixed(2));
    const depth = Number(y.toFixed(2));
    return [index, (index + 1) + " · " + (dx < 0 ? "L " : dx > 0 ? "R " : "") + Math.abs(dx) + ", " + depth + " yd"];
  })];
  makeOptions($("waypoint-choice"), opts, pointIndex ?? "end");
  $("remove-waypoint").disabled = pointIndex === null || !removable;
  const target = pointIndex === null ? null : points[pointIndex];
  $("waypoint-coordinates").hidden = !target;
  if (target) {
    const [minimumX, minimumY] = clampEditorPoint([-Infinity, -Infinity]);
    const [maximumX, maximumY] = clampEditorPoint([Infinity, Infinity]);
    const lateral = $("waypoint-lateral");
    const depth = $("waypoint-depth");
    [lateral.min, lateral.max] = [minimumX - center, maximumX - center];
    [depth.min, depth.max] = [minimumY, maximumY];
    lateral.value = editableYards(target[0] - center, lateral);
    depth.value = editableYards(target[1], depth);
  }
  const note = !points.length ? "Tap the turf to start the path."
    : pointIndex === null ? "Drag a number, tap a line segment to insert, or tap open turf to append."
    : "Drag the selected point or tap the turf to insert after it.";
  $("point-help").textContent = player.label + " · " + player.name + ". " + note;
}

function editableYards(value, input) {
  return clamp(Number(value.toFixed(2)), Number(input.min), Number(input.max));
}

function applyWaypointCoordinates(event) {
  event.preventDefault();
  if (!editingPoints() || gesture || pointIndex === null) return;
  const { player, points } = pointPath();
  const lateral = $("waypoint-lateral").valueAsNumber;
  const depth = $("waypoint-depth").valueAsNumber;
  if (!points[pointIndex] || !Number.isFinite(lateral) || !Number.isFinite(depth)) return;
  const center = play.offense.find(item => item.id === "C").x;
  const next = clampEditorPoint([center + lateral, depth]);
  if (distance(next, points[pointIndex]) < .001) return;
  const path = points.slice();
  path[pointIndex] = next;
  commitPath(side, player.id, path, playerOrigin(player));
}

function snapToGrid([x, y]) {
  if (!gridSize) return [x, y];
  const center = play.offense.find(item => item.id === "C").x;
  return clampPoint([center + Math.round((x - center) / gridSize) * gridSize, Math.round(y / gridSize) * gridSize]);
}

function clampEditorPoint(point) {
  const [x, y] = clampPoint(point);
  return [x, clamp(y, situation.back + .05, situation.front - .05)];
}

function commitPath(team, id, path, initial) {
  const player = play[team].find(item => item.id === id);
  if (!player) return;
  if (team === "defense" && backCoverageTarget(player, play.offense)) {
    notify("Use Move to set the starting spot for this man assignment.");
    drawField();
    return;
  }
  const field = pathField(team, id);
  changed(() => {
    if (team === "defense" && distance(playerOrigin(player), initial) > .01) {
      [player.x, player.y] = initial;
      if (player.fixedAlignment !== false) player.fixedAlignment = true;
    }
    player[field] = path;
    if (team === "defense" && player.kind === "man") {
      if (path.length) player.drawnManSteps = true;
      else delete player.drawnManSteps;
    }
  }, team);
}

function removeWaypoint() {
  if (!editingPoints() || gesture || pointIndex === null) return;
  const { player, points, removable } = pointPath();
  if (!removable) return;
  const path = points.filter((_, index) => index !== pointIndex);
  pointIndex = path.length ? Math.min(pointIndex, path.length - 1) : null;
  commitPath(side, player.id, path, playerOrigin(player));
}

function drawWaypoints() {
  if (!editingPoints()) return;
  const { player, points } = pointPath();
  const layout = gesture?.tool === "point" && gesture.moved ? gesture.points : points;
  const color = player.kind === "zone" ? colors.zone : player.kind === "spy" ? colors.spy : colors[side];
  const blocking = side === "offense" && (player.kind === "block" || pathField(side, player.id) === "blockPath");
  arrow([playerOrigin(player), ...layout], color, { width: 2.55, cap: blocking, outline: true, head: false });
  for (const [index, point] of layout.entries()) {
    const [x, y] = pointOnScreen(displayPoint(point));
    const active = index === pointIndex;
    const radius = view.width < 515 ? 6.7 : 8.1;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fillStyle = active ? color : "#163b34";
    ctx.fill();
    ctx.strokeStyle = color;
    ctx.lineWidth = active ? 2 : 1.2;
    ctx.stroke();
    ctx.fillStyle = active ? "#17352d" : "#f0fff9";
    ctx.font = "700 " + (radius < 7 ? 8 : 9) + "px ui-monospace, monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(String(index + 1), x, y + .15, radius * 1.7);
  }
}

function drawAim() {
  let point;
  if (gesture?.moved) {
    if (gesture.tool === "draw") point = gesture.path.at(-1);
    if (gesture.tool === "point") point = gesture.points[gesture.index];
    if (gesture.tool === "move") point = gesture.point;
  }
  const readout = $("drawing-coordinates");
  if (readout.hidden === Boolean(point)) {
    readout.hidden = !point;
    $("field-status").hidden = Boolean(point);
  }
  if (!point) return;
  const center = play.offense.find(player => player.id === "C").x;
  const offset = point[0] - center;
  const horizontal = Math.abs(offset) < .05 ? "C" : (offset < 0 ? "L " : "R ") + Math.abs(offset).toFixed(1);
  readout.textContent = horizontal + " · " + (point[1] > 0 ? "+" : "") + point[1].toFixed(1) + " yd";
  const [x, y] = pointOnScreen(displayPoint(point));
  ctx.save();
  ctx.strokeStyle = "#fff8dc";
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(x, y, 5, 0, Math.PI * 2);
  ctx.stroke();
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    line([x + dx * 6, y + dy * 6], [x + dx * 12, y + dy * 12], "#fff8dc", 1.2);
  }
  ctx.restore();
}

function drawRunFits(setup, frame) {
  if (fitFocus && frame) {
    const team = fitFocus.team || "defense";
    const point = frame[team][setup[team].findIndex(player => player.id === fitFocus.id)];
    if (!point) return;
    arrow([point, fitFocus.point], "#ffd484", { width: 2.4, dash: [4, 4], head: false });
    const [x, y] = pointOnScreen(point);
    ctx.strokeStyle = "#ffe0a8";
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.arc(x, y, playerMarkerRadius(view.width) + 4, 0, Math.PI * 2);
    ctx.stroke();
    return;
  }
  if (!atEdit || !fitPreview || !showFitPaths && (paths === "none" || !isRunPlay(setup) || side !== "defense")) return;
  if (showFitPaths) {
    for (const gap of fieldFitGaps) {
      const picked = gap.id === selectedFitGap;
      const faded = selectedFitGap && !picked;
      const [x, goal] = pointOnScreen([gap.x, .1]);
      const [, top] = pointOnScreen([gap.x, picked ? 5.1 : 3.6]);
      const width = clamp(view.scaleX * (picked ? 1.9 : 1.38), 5.5, 25);
      const color = gap.owners.length ? "#ffda97" : "#ffa993";
      ctx.save();
      ctx.globalAlpha = faded ? .13 : picked ? .60 : .31;
      ctx.fillStyle = color;
      ctx.fillRect(x - width * .5, top, width, goal - top);
      ctx.restore();
      line([x - width * .5, top], [x + width * .5, top], faded ? color + "36" : color, picked ? 2.6 : 1.6);
    }
  }
  for (const player of setup.defense) {
    const job = fitPreview.jobs.get(player.id);
    const focused = showFitPaths && selectedFitGap;
    const active = focused ? job?.gap === selectedFitGap : selected.defense === player.id;
    if ((!showFitPaths && paths === "selected" && !active) || !job || job.role === "deep" ||
        (!showFitPaths && !active && !job.gap && job.role !== "back")) continue;
    const moving = gesture?.tool === "move" && gesture.team === "defense" && gesture.id === player.id;
    const back = job.role === "back" && setup.offense.find(receiver => receiver.id === job.target);
    const color = back ? colors.defense : showFitPaths && job.role === "alley" ? "#bfe6d6" : "#ffda97";
    arrow([moving ? gesture.point : playerOrigin(player), back ? playerOrigin(back) : fitLandmark(job)], color, {
      width: active ? 2.85 : 1.65, alpha: active ? .98 : focused ? .24 : .72,
      dash: job.level === "line" ? [] : [4, 4], head: !back, outline: Boolean(focused && active)
    });
  }
}

function drawPlayer(player, team, position, radius) {
  const [x, y] = pointOnScreen(isPreSnap() || time < 0 ? displayPoint(position) : position);
  const active = side === team && selected[team] === player.id;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, 2 * Math.PI);
  ctx.fillStyle = active ? colors[team] : colors[team + "Fill"];
  ctx.fill();
  ctx.strokeStyle = active ? "#fff8e8" : player.kind === "spy" ? colors.spy : colors[team];
  ctx.lineWidth = 1.55;
  ctx.stroke();
  ctx.fillStyle = active ? "#132920" : colors[team + "Label"];
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = "750 " + Math.max(8.5, radius * .87).toFixed(1) + "px ui-monospace, monospace";
  ctx.fillText(player.label, x, y + .3, radius * 1.67);
  if (team === "defense" && player.defenderType) {
    ctx.beginPath();
    ctx.arc(x + radius * .62, y - radius * .65, 2.2, 0, Math.PI * 2);
    ctx.fillStyle = "#ffce7a";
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
  const historical = film();
  const atSet = practiceReady ? preview.motion?.frame(-preview.motion.duration) ?? preview.frames[0] : null;
  // Use the film's opening alignment without changing the saved matchup.
  const setup = atSet ? { ...historical,
    defense: historical.defense.map((player, index) => moveAssignment(player, atSet.defense[index])) }
    : historical || fieldSetup;
  const shown = historical ? previewSituation : situation;
  const playback = !isPreSnap() && preview;
  const frame = !playback ? null : time < 0 ? preview.motion?.frame(time)
    : preview.frames[Math.min(preview.frames.length - 1, Math.round(time / STEP))];
  const liveDepth = preview?.playVersion >= 1 && frame?.ball && frame.ball[1] > Math.min(FIELD.front, shown.goal + 11.4) - 4
    ? Math.floor(frame.ball[1] * 4) / 4 : null;
  if (view.situation !== shown || view.zoomIndex !== zoomIndex || view.camera !== cameraCenter || view.liveDepth !== liveDepth) {
    const previous = view;
    view = { ...fieldViewport(view.width, view.height, shown, FIELD_ZOOMS[zoomIndex], cameraCenter, liveDepth), zoomIndex, camera: cameraCenter, liveDepth };
    if (previous.situation !== shown || previous.zoomIndex !== zoomIndex || previous.left !== view.left || previous.top !== view.top) background(shown);
  }
  ctx.clearRect(0, 0, view.width, view.height);
  const radius = playerMarkerRadius(view.width);
  const live = Boolean(frame && time >= 0);
  const passCoverage = !isRunPlay(setup) && !(showFitPaths && atEdit);
  const display = { paths, side, selected: selected.defense };
  const jobs = (historical ? filmCoverage : coveragePreview)?.jobs;
  if (passCoverage) drawZones(playback && preview.motion ? preview.motion.defense : setup.defense, jobs, display, live);
  fieldPaths(setup, jobs);
  if (frame && preview.pass && time >= preview.pass.start) {
    arrow([preview.pass.origin, preview.pass.targetPoint], "#dfebfc", { dash: [4, 7], width: 1.6, alpha: .75, head: false });
    const [x, y] = pointOnScreen(displayPoint(preview.pass.targetPoint));
    ctx.strokeStyle = "#eff8ffb3";
    ctx.beginPath();
    ctx.arc(x, y, 7, 0, Math.PI * 2);
    ctx.stroke();
    if (time <= preview.pass.end + .15) {
      const index = setup.offense.findIndex(player => player.id === preview.pass.receiver.player.id);
      const [rx, ry] = pointOnScreen(frame.offense[index]);
      ctx.strokeStyle = "#ffdf98";
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      ctx.arc(rx, ry, radius + 4, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  if (frame && paths !== "none") {
    for (const [blocker, defender] of frame.blocks) {
      line(pointOnScreen(frame.offense[blocker]), pointOnScreen(frame.defense[defender]), paths === "all" ? "#eff8ffb0" : "#eff8ff4e", 1.6);
    }
  }
  drawCoverageLinks(setup, frame, display, radius, passCoverage);
  for (const [blocker, defender, read] of lineFocus) {
    const from = setup.offense.findIndex(player => player.id === blocker);
    const to = setup.defense.findIndex(player => player.id === defender);
    if (from < 0 || to < 0) continue;
    const a = frame?.offense[from] || playerOrigin(setup.offense[from]);
    const b = frame?.defense[to] || playerOrigin(setup.defense[to]);
    line(pointOnScreen(displayPoint(a)), pointOnScreen(displayPoint(b)), read ? "#f6f1b0" : "#ffd381", 2.7, read ? [4, 4] : []);
  }
  drawRunFits(setup, frame);
  drawEditPath(setup);
  if (!frame || time < 0) {
    const center = setup.offense.find(player => player.id === "C");
    drawBall([center.x, Math.max(.1, center.y + .65)]);
  }
  const queued = [];
  for (const team of [side === "defense" ? "offense" : "defense", side]) {
    setup[team].forEach((player, index) => {
      const position = frame ? frame[team][index] : fieldPlayerPosition(player, team);
      if (side === team && selected[team] === player.id) queued.push([player, team, position, radius]);
      else drawPlayer(player, team, position, radius);
    });
  }
  for (const args of queued) drawPlayer(...args);
  drawWaypoints();
  drawAim();
  if (frame && time >= 0) drawBall(frame.ball);
}

function resize() {
  const { width, height } = canvas.getBoundingClientRect();
  const ratio = Math.min(window.devicePixelRatio || 1, 2.5);
  if (!width || !height || width === view.width && height === view.height && ratio === viewRatio) return;
  if (gesture && (width !== view.width || height !== view.height)) {
    const { pointerId } = gesture;
    gesture = null;
    cancelEditPaint();
    if (canvas.hasPointerCapture(pointerId)) canvas.releasePointerCapture(pointerId);
  }
  view = { width, height };
  viewRatio = ratio;
  for (const surface of [ctx, turfCtx]) {
    surface.canvas.width = Math.round(width * ratio);
    surface.canvas.height = Math.round(height * ratio);
    surface.setTransform(surface.canvas.width / width, 0, 0, surface.canvas.height / height, 0, 0);
  }
  drawField();
}

function setFieldZoom(next) {
  if (gesture || !view.width || !view.height) return;
  const index = clamp(next, 0, FIELD_ZOOMS.length - 1);
  if (index === zoomIndex) return;
  if (!index) {
    cameraCenter = null;
    panMode = false;
  } else if (!zoomIndex) {
    const setup = film() || fieldSetup;
    const anchor = atEdit ? setup[side].find(player => player.id === selected[side])
      : setup.offense.find(player => player.id === "C");
    cameraCenter = anchor ? displayPoint(playerOrigin(anchor)) : view.center;
  } else {
    cameraCenter = view.center;
  }
  zoomIndex = index;
  const fit = $("fit-field");
  const label = Math.round(FIELD_ZOOMS[index] * 100) + "%";
  fit.textContent = label;
  fit.setAttribute("aria-label", "Fit field (" + label + ")");
  fit.disabled = $("zoom-out").disabled = !index;
  $("zoom-in").disabled = index === FIELD_ZOOMS.length - 1;
  $("pan-field").hidden = !index;
  updateDrawingTools();
  drawField();
}

function panField([dx, dy], from = view.center) {
  cameraCenter = [from[0] - dx / view.scaleX, from[1] + dy / view.scaleY];
  drawField();
  cameraCenter = view.center;
}

function selectDrawingTool(tool) {
  if (gesture || seriesRun) return;
  if (tool === "points" && !atEdit) resetToEdit();
  mode = tool;
  panMode = false;
  updateDrawingTools();
  drawField();
}

function pointerPosition(e, bounds = canvas.getBoundingClientRect()) {
  return [e.clientX - bounds.left, e.clientY - bounds.top];
}

function hitTest(screenPoint, pointerType) {
  const hitRadius = playerMarkerRadius(view.width) + (pointerType === "touch" ? 12 : 6);
  let hit = null;
  let best = Infinity;
  for (const team of [side, side === "defense" ? "offense" : "defense"]) {
    for (const player of fieldSetup[team]) {
      const position = pointOnScreen(displayPoint(playerOrigin(player)));
      if (position[0] < 0 || position[0] > view.width || position[1] < 0 || position[1] > view.height) continue;
      const gap = distance(screenPoint, position);
      const score = gap + (pointerType === "touch" && team !== side ? 2.3 : 0);
      if (gap <= hitRadius && score < best) {
        best = score;
        hit = { team, player };
      }
    }
  }
  return hit;
}

function updateStrokePath(current) {
  const path = [];
  for (const sample of cleanStroke(current.samples, current.tolerance).slice(1)) {
    const point = clampEditorPoint(snapToGrid(pointOnField(sample)));
    if (distance(path.at(-1) || current.initial, point) > .015) path.push(point);
  }
  current.path = path;
}

function queueEditPaint() {
  if (editFrame) return;
  editFrame = requestAnimationFrame(() => {
    editFrame = 0;
    if (gesture?.tool === "draw") updateStrokePath(gesture);
    drawField();
  });
}

function cancelEditPaint() {
  if (editFrame) cancelAnimationFrame(editFrame);
  editFrame = 0;
}

function moveAssignment(player, [x, y]) {
  const dx = x - player.x;
  const dy = y - player.y;
  const shift = path => path.map(([px, py]) => clampPoint([px + dx, py + dy]));
  return { ...player, x, y, path: shift(player.path), ...(player.blockPath ? { blockPath: shift(player.blockPath) } : {}) };
}

function startPointEdit(event, screen) {
  if (!editingPoints()) {
    const picked = hitTest(screen, event.pointerType);
    if (picked) choosePlayer(picked.team, picked.player.id);
    return null;
  }
  const { player, points } = pointPath();
  let hit = null;
  let closest = event.pointerType === "touch" ? 12.5 : 9.5;
  for (const [index, point] of points.entries()) {
    const target = pointOnScreen(displayPoint(point));
    const gap = distance(screen, target);
    if (gap >= closest) continue;
    closest = gap;
    hit = index;
  }
  if (hit === null) {
    const picked = hitTest(screen, event.pointerType);
    if (picked) {
      choosePlayer(picked.team, picked.player.id);
      return null;
    }
    if (points.length >= 512) {
      notify("Remove a waypoint before adding another.");
      return null;
    }
  } else {
    pointIndex = hit;
    updatePointTools();
    drawField();
  }
  const leg = pointIndex === null
    ? nearestLeg([playerOrigin(player), ...points].map(point => pointOnScreen(displayPoint(point))), screen,
      event.pointerType === "touch" ? 13 : 9)
    : pointIndex + 1;
  return {
    tool: hit === null ? "addPoint" : "point", pointerId: event.pointerId, team: side, id: player.id,
    initial: playerOrigin(player), anchor: hit === null ? null : points[hit],
    insertAt: leg < 0 ? points.length : leg, index: hit,
    points: [...points], screenOrigin: screen, moved: false, slop: event.pointerType === "touch" ? 6 : 3
  };
}

function drawStart(event) {
  if (gesture || event.button !== 0) return;
  const screenOrigin = pointerPosition(event);
  if (panMode) {
    gesture = { tool: "pan", pointerId: event.pointerId, screenOrigin, center: view.center };
  } else if (!atEdit || playing || seriesRun) {
    notify(previewPractice ? "Open the rep drawing from its script to edit it." : "Reset to the starting formation to edit.");
    return;
  } else if (mode === "points") {
    gesture = startPointEdit(event, screenOrigin);
    if (!gesture) {
      canvas.focus({ preventScroll: true });
      event.preventDefault();
      return;
    }
  } else {
    const hit = hitTest(screenOrigin, event.pointerType);
    if (!hit) return;
    const initial = displayPoint(playerOrigin(hit.player));
    const originScreen = pointOnScreen(initial);
    gesture = {
      team: hit.team, id: hit.player.id, pointerId: event.pointerId, tool: mode,
      initial, screenOrigin, originScreen, pointerOrigin: screenToField(view, screenOrigin),
      samples: [originScreen], path: [], point: initial, moved: false,
      slop: event.pointerType === "touch" ? 6 : 3,
      tolerance: event.pointerType === "touch" ? 1.65 : event.pointerType === "pen" ? .8 : 1.25
    };
    choosePlayer(hit.team, hit.player.id);
  }
  canvas.focus({ preventScroll: true });
  canvas.setPointerCapture(event.pointerId);
  event.preventDefault();
}

function drawMove(event, release = false) {
  if (!gesture || event.pointerId !== gesture.pointerId) return;
  const bounds = canvas.getBoundingClientRect();
  const screen = pointerPosition(event, bounds);
  if (gesture.tool === "pan") {
    panField(screen.map((value, axis) => value - gesture.screenOrigin[axis]), gesture.center);
    return;
  }
  if (gesture.tool === "draw") {
    const samples = release ? [] : event.getCoalescedEvents?.() || [];
    for (const sample of [...samples, event]) {
      const at = pointerPosition(sample, bounds);
      if (!gesture.moved && distance(at, gesture.screenOrigin) < gesture.slop) continue;
      gesture.moved = true;
      const point = gripPoint(at, gesture.screenOrigin, gesture.originScreen);
      if (distance(gesture.samples.at(-1), point) < (release ? .05 : .95)) continue;
      if (gesture.samples.length >= 1280) gesture.samples = cleanStroke(gesture.samples, gesture.tolerance, 960);
      gesture.samples.push(point);
    }
    if (gesture.moved) queueEditPaint();
    return;
  }
  if (!gesture.moved && distance(screen, gesture.screenOrigin) < gesture.slop) return;
  gesture.moved = true;
  if (gesture.tool === "addPoint") return;
  if (gesture.tool === "point") {
    const dx = (screen[0] - gesture.screenOrigin[0]) / view.scaleX;
    const dy = (gesture.screenOrigin[1] - screen[1]) / view.scaleY;
    const [x, y] = gesture.anchor;
    gesture.points[gesture.index] = clampEditorPoint(snapToGrid([x + dx, y + dy]));
    queueEditPaint();
    return;
  }
  if (gesture.tool === "move") {
    const position = screenToField(view, screen);
    const [x, y] = clampEditorPoint(snapToGrid(position.map((value, axis) => value + gesture.initial[axis] - gesture.pointerOrigin[axis])));
    const depth = clamp(y, situation.back + .05, situation.front - .05);
    gesture.point = [x, gesture.team === "offense" ? Math.min(-.24, depth) : Math.max(.65, depth)];
  }
  queueEditPaint();
}

function drawEnd(event, commit = true) {
  if (!gesture || event.pointerId !== gesture.pointerId) return;
  if (commit) drawMove(event, true);
  const finished = gesture;
  gesture = null;
  cancelEditPaint();
  if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId);
  if (!commit || finished.tool === "pan") {
    drawField();
    return;
  }
  const player = play[finished.team].find(player => player.id === finished.id);
  if (!player) return;
  if (finished.tool === "point") {
    if (finished.moved && distance(finished.anchor, finished.points[finished.index]) > .02) {
      commitPath(finished.team, finished.id, finished.points, finished.initial);
    } else drawField();
    return;
  }
  if (finished.tool === "addPoint") {
    if (!finished.moved) {
      const at = clampEditorPoint(snapToGrid(pointOnField(pointerPosition(event))));
      const index = finished.insertAt;
      if ([finished.points[index - 1], finished.points[index]].some(point => point && distance(point, at) < .08)) return;
      finished.points.splice(index, 0, at);
      pointIndex = index;
      commitPath(finished.team, finished.id, finished.points, finished.initial);
    }
    return;
  }
  if (!finished.moved) {
    drawField();
    boardShell.selectPane("assignment-panel");
    return;
  }
  if (finished.tool === "move" && distance(finished.initial, finished.point) > .28) {
    changed(() => {
      Object.assign(player, moveAssignment(player, finished.point));
      if (finished.team === "defense") player.fixedAlignment = true;
    }, finished.team);
    return;
  }
  if (finished.tool === "draw") {
    updateStrokePath(finished);
    if (finished.path.some(point => distance(finished.initial, point) > .18)) {
      commitPath(finished.team, finished.id, finished.path, finished.initial);
      return;
    }
  }
  drawField();
}

function openDialog(id) {
  boardShell.open(id);
}

function startSituation(caller) {
  stopPlayback();
  updateTransport();
  updateSituationControls(caller);
  openDialog("situation-dialog");
}

function updateSituationControls(caller) {
  makeOptions($("ball-on"), fieldSpotChoices(situation.ballOn), situation.ballOn);
  makeOptions($("hash-mark"), optionPairs(HASHES), situation.hash);
  makeOptions($("hash-profile"), optionPairs(HASH_PROFILES), situation.hashProfile);
  $("down").value = String(situation.down);
  $("to-go").value = String(Number(situation.toGo.toFixed(2)));
  $("to-go").max = String(Number(situation.goal.toFixed(2)));
  const selection = $("drive-caller");
  renderScoutChoices();
  makeOptions(selection, Object.entries(SERIES_CALLERS).map(([key, name]) => [key,
    key === "scout" && !scoutChoices.length ? "Scout drive · save an offense first" : name]), caller || drive?.caller || "manual");
  const scoutOption = selection.querySelector('option[value="scout"]');
  scoutOption.disabled = !scoutChoices.length;
  if (scoutOption.selected && scoutOption.disabled) selection.value = "balanced";
  $("apply-situation").textContent = activeDrive() ? "Apply to drive" : "Apply situation";
  $("view-drive").hidden = !drive;
  updateScoutChoiceState();
}

function renderScoutChoices() {
  const saved = callBook.entries().filter(entry => entry.kind === "offense");
  const frozen = activeDrive() && drive.caller === "scout" && Array.isArray(drive.scoutCalls) ? drive.scoutCalls : [];
  scoutChoices = [...new Map([...saved, ...frozen].map(entry => [entry.id, entry])).values()];
  const checked = new Set((frozen.length ? frozen : saved).map(entry => entry.id));
  const list = $("scout-choices");
  list.replaceChildren();
  for (const entry of scoutChoices) {
    const label = document.createElement("label");
    label.className = "scout-option";
    const tick = document.createElement("input");
    tick.type = "checkbox";
    tick.value = entry.id;
    tick.checked = checked.has(entry.id);
    tick.setAttribute("aria-label", entry.name);
    const title = document.createElement("span");
    title.textContent = entry.name;
    const info = document.createElement("small");
    info.textContent = describeCall(entry);
    title.append(info);
    label.append(tick, title);
    list.append(label);
  }
}

function selectedScoutCalls() {
  const checked = new Set([...$("scout-choices").querySelectorAll("input:checked")].map(input => input.value));
  return scoutChoices.filter(entry => checked.has(entry.id));
}

function updateScoutChoiceState() {
  const caller = $("drive-caller").value;
  const scout = caller === "scout";
  const count = scout ? selectedScoutCalls().length : 0;
  $("scout-fieldset").hidden = !scout;
  $("scout-count").textContent = count + " of " + scoutChoices.length + " calls selected";
  $("scout-toggle").textContent = count === scoutChoices.length ? "Clear all" : "Select all";
  const issue = caller === "manual" ? formationIssue(play.offense) : "";
  $("situation-help").textContent = scout && !count ? "Select at least one saved offensive call." : issue || situationHelp(caller);
  $("situation-help").dataset.issue = String(Boolean(issue) || scout && !count);
  $("start-drive").disabled = activeDrive() || scout && !count;
  $("apply-situation").disabled = activeDrive() && scout && !count;
}

function situationHelp(caller) {
  if (caller === "scout") return "Each saved call brings its formation, motion and assignments. You control the defense.";
  if (caller !== "manual") {
    return "The offense picks from your current personnel and formation. Call your defense each snap or run the drive against one defense.";
  }
  return "Choose each play and count the finished snap to advance the drive.";
}

function updateMotionControls() {
  const config = play.motion || {};
  const candidates = motionPlayers(play);
  const chosen = candidates.find(p => p.id === config.player);
  makeOptions($("motion-player"), [["", "No motion"], ...candidates.map(p => [p.id, p.label + " · " + p.name])], chosen?.id || "");
  makeOptions($("motion-spot"), optionPairs(MOTION_SPOTS), config.spot || "rightSlot");
  $("motion-style").value = config.style || "jet";
  $("motion-response").value = config.response || "adjust";
  for (const id of ["motion-spot", "motion-style", "motion-response"]) $(id).disabled = !chosen;
  $("motion-help").textContent = motionPreview
    ? chosen.label + " moves to the " + MOTION_SPOTS[config.spot].name.toLowerCase() + ". The route and run fits use the formation at the snap."
    : chosen ? "Pick a landmark farther from this player’s starting spot."
      : "Choose an eligible player already lined up in the backfield.";
}

function updateDriveControls(ended) {
  const active = activeDrive();
  const automatic = automaticDrive();
  const scout = drive?.caller === "scout";
  const next = fieldPosition(situation.ballOn) + " · " + downAndDistance(situation);
  const status = seriesRun ? "Running the series · " + seriesRun.count + " snaps"
    : !drive ? "Randomize the offense or call every play."
      : playing && previewSnap ? "Snap " + previewSnap + " in progress"
        : active ? (automatic ? "Next · " : "") + next
          : drive.status + " · " + drive.entries.length + (drive.entries.length === 1 ? " snap" : " snaps");
  const label = $("drive-status");
  $("drive-strip").hidden = Boolean(film() && previewPractice) || !active && !(playing && previewSnap);
  if (label.textContent !== status) label.textContent = status;
  $("open-series").hidden = !active || automatic && !scout;
  $("open-series").textContent = scout ? "Scout menu" : active ? "Auto offense" : "Start a series";
  $("open-series").disabled = playing || Boolean(seriesRun);
  $("review-drive").disabled = Boolean(seriesRun);
  $("open-practice").disabled = Boolean(seriesRun);
  $("count-snap").hidden = !active || automatic;
  $("count-snap").disabled = !ended || !active || Boolean(film());
  $("series-snap").hidden = $("series-run").hidden = !active || !automatic;
  $("series-snap").disabled = playing || Boolean(seriesRun);
  $("series-run").disabled = playing;
  $("series-run").textContent = seriesRun ? "Cancel drive run" : "Run drive";
}

function showDrive() {
  if (!drive || seriesRun) return;
  stopPlayback();
  updateTransport();
  $("end-drive").hidden = !activeDrive();
  $("drive-new").hidden = activeDrive();
  const entries = drive.entries;
  const title = drive.status === "active" ? drive.caller === "scout" ? "Scout drive in progress" : "Drive in progress" : drive.status;
  const yards = Math.round(entries.reduce((sum, entry) => sum + (entry.spotY ?? entry.yards ?? 0), 0));
  const firsts = entries.filter(entry => entry.converted).length;
  $("drive-summary").textContent = title + " · " + entries.length + (entries.length === 1 ? " snap" : " snaps")
    + " · " + yards + " net yd · " + firsts + (firsts === 1 ? " first down" : " first downs")
    + " · Started at " + fieldPosition(drive.start.ballOn) + ".";
  const rows = $("drive-rows");
  rows.replaceChildren();
  for (const entry of entries) {
    const row = document.createElement("tr");
    const down = downAndDistance(gameSituation(entry));
    const spot = row.insertCell();
    spot.textContent = fieldPosition(entry.ballOn) + " · " + down;
    const call = row.insertCell();
    const offense = callName(entry.setup, "offense") || OFFENSIVE_CALLS[entry.offense]?.name || entry.offense;
    call.textContent = offense;
    const defenseName = document.createElement("small");
    defenseName.textContent = callName(entry.setup, "defense") || DEFENSIVE_CALLS[entry.defense]?.name || entry.defense;
    call.append(defenseName);
    const result = row.insertCell();
    result.textContent = entry.result;
    if (validMatchup(entry.setup)) {
      const watch = makeButton("Watch", "button plain watch-snap", () => {
        $("drive-dialog").close();
        startFilm(entry.setup, simulate(entry.setup, driveReplayOptions(entry)));
      });
      watch.setAttribute("aria-label", "Watch " + (offense || "the snap") + " · " + down);
      result.append(watch);
    }
    rows.append(row);
  }
  openDialog("drive-dialog");
}

function countSnap() {
  if (!preview || time < preview.duration - .0001 || !activeDrive() || automaticDrive() || film()) return;
  const result = preview.result;
  const advance = applyDriveSnap(drive, play, result, preview.replay);
  if (!advance) return;
  changed(() => {
    drive = advance.drive;
    if (advance.next.status === "active") {
      const { ballOn, down, toGo } = advance.next;
      Object.assign(play, { ballOn, down, toGo });
    }
  });
  const status = drive.status === "active"
    ? fieldPosition(situation.ballOn) + " · " + downAndDistance(situation)
    : "Drive finished · " + drive.status;
  notify(status);
}

function runNextSnap() {
  if (!activeDrive() || !automaticDrive() || seriesRun || playing || gesture) return;
  const next = nextSeriesSnap(play, drive, { recordFrames: true });
  if (!next) {
    notify("Choose at least one offensive call in the scout menu.");
    return;
  }
  changed(() => {
    play = next.editor;
    drive = next.drive;
  });
  startFilm(next.setup, next.rep, { snapNumber: drive.entries.length });
}

async function runWholeDrive() {
  if (seriesRun) {
    seriesRun = null;
    updateTransport();
    notify("Drive run canceled.");
    return;
  }
  if (!activeDrive() || !automaticDrive() || playing || gesture) return;
  const job = { count: 0 };
  seriesRun = job;
  let board = copy(play);
  let staged = drive;
  const limit = 24;
  updateTransport();
  while (staged.status === "active" && job.count < limit) {
    await new Promise(resolve => setTimeout(resolve, 0));
    if (seriesRun !== job) return;
    const next = nextSeriesSnap(board, staged);
    if (!next) {
      seriesRun = null;
      updateTransport();
      notify("Choose at least one offensive call in the scout menu.");
      return;
    }
    board = next.editor;
    staged = next.drive;
    job.count++;
    updateDriveControls(false);
  }
  changed(() => {
    play = board;
    drive = staged;
  });
  if (activeDrive()) notify("Ran " + limit + " snaps. You can continue the drive.");
  showDrive();
}

function showReads() {
  const read = preview?.reads;
  if (!read?.reads.length && !read?.evidence) return;
  stopPlayback();
  updateTransport();
  const target = read.reads.find(option => option.id === read.target);
  const exclusion = preview.qbPolicy?.exclusion;
  const policyNote = exclusion ? "Strict unavailable · " + exclusion + " · " : "";
  $("reads-summary").textContent = policyNote + (target ? "Target " + target.name + " · " : "") + read.reason + " · " + formatTime(read.time);
  const vision = $("reads-vision");
  vision.replaceChildren();
  vision.hidden = !read.evidence;
  if (read.evidence) {
    const e = read.evidence;
    const line = text => {
      const p = document.createElement("p");
      p.textContent = text;
      vision.append(p);
    };
    line("Strict v" + preview.playVersion + " · " + e.delay + " tick delay · " + (e.presentation || "unknown") + " at snap");
    const mesh = preview.meshReview;
    if (mesh) {
      const { decision, recognition, gateTick, stopTick, exclusion } = mesh;
      const when = tick => formatTime(tick * STEP) + " (tick " + tick + ")";
      if (exclusion) line("H choice off · " + exclusion);
      else if (!decision) line("H · fixed cross · " + (gateTick ? "still reading" : "gate not reached") +
        (mesh.release ? " at release to " + mesh.release.target : " at end of play"));
      else {
        line("H · shallow cross → " + decision.branch + " · " + decision.reason +
          " · gate " + when(gateTick) + " → decision " + when(decision.tick));
        const keys = [decision.pursuit.length && "Trail " + decision.pursuit.join(", "),
          decision.occupied.length && "In corridor " + decision.occupied.join(", ")].filter(Boolean);
        if (keys.length) line(keys.join(" · "));
        if (decision.branch === "settle") line("H slowed from " + decision.brake.speed.toFixed(1) +
          " yd/s · " + (stopTick ? "stopped " + when(stopTick) : "stop not reached before play changed") +
          " · landmark " + mesh.stop[1].toFixed(1) + " yd deep");
        line(recognition ? "QB saw H " + recognition.branch + " · movement " + when(recognition.cueTick) +
          " → available " + when(recognition.availableTick) : "QB had no confirmed branch before release or the end of the play.");
      }
    }
    const cue = e.hot ? e.key + " at " + e.range.toFixed(1) + " yd" : "No immediate threat indicated";
    if (read.pressureRead) {
      line(read.pressureRead.key + " pressure cue at tick " + read.pressureRead.cueTick +
        " → available " + read.pressureRead.availableTick + " · " + (target ? "decision " : "end ") + read.tick);
    }
    line(e.cueTick == null ? "Observation unavailable" :
      "Latest look " + formatTime(e.cueTick * STEP) + " · available " + formatTime(e.availableTick * STEP) + " · " + cue);
    if (!read.reads.length) line("No receiver decision before this point." + (read.current ? " First read was " + read.current + "." : ""));
    line((target ? "Committed and released " + formatTime(read.time) + " · " : "") +
      (preview.pressure ? "Physical pressure " + formatTime(preview.pressure.time) : "No recorded physical pressure") +
      " · " + preview.result.title);
    line("Lane risk is modeled. Contact is uncertain. A shell describes alignment only.");
  }
  $("reads-rows").closest(".table-wrap").hidden = !read.reads.length;
  const rows = $("reads-rows");
  rows.replaceChildren();
  for (const option of read.reads) {
    const row = rows.insertRow();
    row.dataset.chosen = String(option.id === read.target);
    const name = row.insertCell();
    name.textContent = option.name;
    const why = document.createElement("small");
    why.textContent = option.note;
    if (option.evidence) {
      const e = option.evidence;
      const lane = Number.isFinite(option.lane) ? " · lane " + (option.lane >= .47 ? "closed" : "below cutoff") +
        (option.obstruction ? " (" + option.obstruction + ")" : "") : "";
      why.textContent += " · observed tick " + e.cueTick + " → available " + e.availableTick +
        " → read " + option.tick + lane;
    }
    name.append(why);
    row.insertCell().textContent = Number.isFinite(option.depth) ? option.depth.toFixed(1) + " yd" : "—";
    row.insertCell().textContent = Number.isFinite(option.separation) ? option.separation.toFixed(1) + " yd" : "—";
    row.insertCell().textContent = Number.isFinite(option.expected) ? Math.round(option.expected * 100) + "%" : "—";
  }
  openDialog("reads-dialog");
}

function browseConcepts(team) {
  stopPlayback();
  updateTransport();
  librarySide = team;
  const defensive = team === "defense";
  const section = defensive ? defenseInstallKey(play) : pickFormation(play.personnel, play.formation);
  $("concept-title").textContent = defensive ? "Defensive calls" : "Offensive plays";
  $("concept-search").value = "";
  $("concept-alignment-label").textContent = defensive ? "Defensive front" : "Offensive formation";
  makeOptions($("concept-alignment"), [
    ...optionPairs(defensive ? DEFENSE_INSTALLS : FORMATIONS),
    ["all", defensive ? "All fronts" : "All formations"], ["general", "General concepts"]
  ], section);
  makeOptions($("concept-family"), [["", "All call types"], ["saved", "Saved calls"], ...Object.entries(defensive ? DEFENSE_FAMILIES : CONCEPT_GROUPS)], "");
  renderConcepts();
  openDialog("concept-dialog");
  $("concept-dialog").scrollTop = 0;
  if (matchMedia("(min-width: 781px) and (pointer: fine)").matches) $("concept-search").focus({ preventScroll: true });
}

function callSearchText(value) {
  return value.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase()
    .replace(/\b(?:c|cov|cover)\s*-?\s*([0-6])\b/g, "cover $1")
    .replace(/\b(?:4|four)\s+verts\b/g, "four verticals")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

function conceptTile(call, current, families) {
  const tile = document.createElement("article");
  tile.className = "concept-tile";
  const button = makeButton("", "concept-card", () => {
    $("concept-dialog").close();
    selectBoardCall(librarySide, call.id);
    $(librarySide + "-call").focus({ preventScroll: true });
  });
  const top = document.createElement("span");
  top.className = "concept-card-top";
  const name = document.createElement("strong");
  name.textContent = call.name;
  const group = document.createElement("span");
  group.textContent = call.id === current ? "On board" : call.group === "saved" ? "Saved call" : families[call.group];
  top.append(name, group);
  const description = document.createElement("span");
  description.className = "concept-note";
  description.textContent = call.note;
  button.append(top, description);
  if (call.id === current) button.dataset.current = "true";
  tile.append(button);
  if (call.reference) {
    const reference = document.createElement("a");
    reference.className = "concept-reference";
    reference.href = call.reference.url;
    reference.textContent = call.reference.label;
    reference.target = "_blank";
    reference.rel = "noopener noreferrer";
    tile.append(reference);
  }
  return tile;
}

function renderConcepts() {
  const defensive = librarySide === "defense";
  const families = defensive ? DEFENSE_FAMILIES : CONCEPT_GROUPS;
  const sections = defensive ? DEFENSE_INSTALLS : FORMATIONS;
  const title = play[librarySide + "Label"];
  const edited = defensive ? play.customDefense : play.customOffense;
  const current = title ? "book:" + title.id : !edited && play[librarySide + "Call"];
  const query = callSearchText($("concept-search").value).split(" ").filter(Boolean);
  const family = $("concept-family").value;
  const alignment = $("concept-alignment").value;
  const roster = defensive ? DEFENSIVE_CALLS : OFFENSIVE_CALLS;
  const saved = callBook.entries().filter(entry => entry.kind === librarySide).map(entry => ({
    id: "book:" + entry.id, name: entry.name, group: "saved", note: describeCall(entry),
    section: defensive ? defenseInstallKey(entry.play) : pickFormation(entry.play.personnel, entry.play.formation)
  }));
  const presets = Object.entries(roster).filter(([id, call]) => Object.hasOwn(families, call.group)
    && (defensive || call.formation || callFitsPersonnel(id, play.personnel)))
    .map(([id, call]) => ({ ...call, id, section: (defensive ? call.install : call.formation) || "general" }));
  const matching = [...saved, ...presets].filter(call => {
    const label = call.group === "saved" ? "Saved call" : families[call.group];
    const searchable = callSearchText([call.name, call.pattern, call.note, label,
      installName(librarySide, call.section), call.reference?.label].join(" "));
    return (alignment === "all" || call.section === alignment) && (!family || call.group === family)
      && query.every(term => searchable.includes(term));
  });

  const sectionName = alignment === "all" ? "" : sections[alignment]?.name || "General concepts";
  $("concept-summary").textContent = matching.length + (matching.length === 1 ? " call" : " calls")
    + (sectionName ? " · " + sectionName : "");
  const list = $("concept-list");
  list.replaceChildren();
  $("concept-dialog").scrollTop = 0;
  if (!matching.length) {
    const empty = document.createElement("div");
    empty.className = "concept-empty";
    empty.textContent = family === "saved" && !saved.length
      ? "Save a call from the board to see it here." : "No calls match these filters.";
    if (alignment !== "all") empty.append(makeButton(defensive ? "Show all fronts" : "Show all formations", "button outline concept-expand", () => {
      $("concept-alignment").value = "all";
      renderConcepts();
    }));
    list.append(empty);
    return;
  }
  const bySection = new Map();
  for (const call of matching) {
    if (!bySection.has(call.section)) bySection.set(call.section, []);
    bySection.get(call.section).push(call);
  }
  for (const key of [...Object.keys(sections), "general"]) {
    const calls = bySection.get(key);
    if (!calls) continue;
    if (alignment === "all") {
      const heading = document.createElement("h3");
      heading.className = "concept-section";
      heading.textContent = sections[key]?.name || "General concepts";
      list.append(heading);
    }
    const index = calls.findIndex(call => call.id === current);
    if (index > 0) calls.unshift(calls.splice(index, 1)[0]);
    for (const call of calls) list.append(conceptTile(call, current, families));
  }
}

function coverageTab(showFilm) {
  $("coverage-rules").setAttribute("aria-pressed", String(!showFilm));
  $("coverage-replay").setAttribute("aria-pressed", String(showFilm));
  $("coverage-assignment-view").hidden = showFilm;
  $("coverage-replay-view").hidden = !showFilm;
}

function manProfileEvents(review, play) {
  const xy = point => "(" + point.map(n => n.toFixed(2)).join(", ") + ")";
  return review.flatMap(row => {
    const name = play.defense.find(player => player.id === row.slot).label;
    if (row.exclusion) return [{ time: 0, links: [], text: name + " · Synthetic profile off · " + row.exclusion }];
    const target = play.offense.find(player => player.id === row.target).label;
    const links = [[row.slot, row.target]];
    const events = row.transitions.map(change => ({
      time: change.tick * STEP, links: change.active ? links : [],
      text: name + (change.active ? " on " + target + " · Synthetic man coverage · " + row.manSpeed.toFixed(2)
        + " yd/s · " + row.resolvedDelay + " ticks of delay" : " · Profile off · " + change.reason)
    }));
    const sample = row.sample;
    if (sample) events.push({ time: sample.tick * STEP, links, text: name + " saw " + target + " at "
      + xy(sample.point) + " from " + formatTime(sample.observedTick * STEP) + ". Aim " + xy(sample.goal)
      + " · Reached " + xy(sample.to) + " yd." });
    return events;
  });
}

function showCoverage() {
  stopPlayback();
  updateTransport();
  const setup = film() || play;
  const call = DEFENSIVE_CALLS[setup.defenseCall];
  const recorded = isPreSnap() ? null : preview;
  const motion = atEdit ? motionPreview : preview?.motion;
  const planned = motion ? { ...setup, offense: motion.offense, defense: motion.defense } : setup;
  const { read, jobs } = coveragePlan(planned);
  $("coverage-name").textContent = callName(setup, "defense") + (setup.customDefense && !setup.defenseLabel ? " · edited" : "");
  $("coverage-note").textContent = call.note;
  const check = recorded?.coverage?.check || read.text;
  $("coverage-check").hidden = !check;
  $("coverage-check").textContent = check;
  $("coverage-keys").textContent = ["left", "right"].map(side => {
    const numbered = read[side].map((receiver, index) => (index + 1) + " " + receiver.label).join(" · ");
    return (side === "left" ? "Left" : "Right") + " " + (numbered || "—");
  }).join("  /  ");
  const rows = $("coverage-rows");
  rows.replaceChildren();
  const matching = recorded?.coverage?.carries || [];
  for (const player of planned.defense.filter(player => player.kind !== "blitz" || player.chuckTarget)) {
    const row = rows.insertRow();
    const defender = row.insertCell();
    defender.textContent = player.name;
    const job = jobs.get(player.id);
    const summary = row.insertCell();
    const man = planned.offense.find(receiver => receiver.id === player.target);
    summary.textContent = player.kind === "blitz" ? "Chuck " + (player.chuckTarget === "auto" ? "nearby TE" : player.chuckTarget) + ", then rush"
      : job?.name || (player.kind === "man" ? "Man · " + (man?.label || "receiver") : "QB spy");
    const carry = matching.find(option => option.id === player.id);
    const press = PRESS_TECHNIQUES[player.pressTechnique];
    const pressTarget = press && pressTargetFor(planned, player);
    const greenDog = player.greenDog && backCoverageTarget(player, planned.offense);
    if (carry || job?.zone || press || greenDog) {
      const extra = document.createElement("small");
      extra.textContent = [press ? press.name + (pressTarget ? " · " + pressTarget.label : "") : "",
        carry ? carry.assignment : ZONES[job?.zone]?.name, greenDog ? "Green dog if the back stays in" : ""]
        .filter(Boolean).join(" · ");
      summary.append(extra);
    }
  }
  const events = $("coverage-events");
  events.replaceChildren();
  const reviewEvents = [...(recorded?.coverage?.notes || []),
    ...manProfileEvents(recorded?.manReview || [], planned),
    ...(recorded?.events.filter(event => ["chip", "chuck", "back-man", "te-man", "press", "green-dog"].includes(event.technique)) || [])]
    .sort((a, b) => a.time - b.time);
  for (const event of reviewEvents) {
    const row = document.createElement("li");
    const clock = document.createElement("span");
    clock.className = "event-time";
    clock.textContent = formatTime(event.time);
    const button = makeButton("", "button plain", () => {
      $("coverage-dialog").close();
      seek(event.time, { coverageLinks: event.links });
      $("pitch").scrollIntoView({ block: "nearest" });
    });
    button.append(clock, document.createTextNode(event.text));
    row.append(button);
    events.append(row);
  }
  $("coverage-empty").hidden = Boolean(events.childElementCount);
  $("coverage-empty").textContent = !recorded ? "Run a play to see the reads and exchanges on film."
    : !recorded.coverage ? "This saved snap uses the earlier coverage model. Its events are in Film."
      : "No match, deep read, or handoff triggered on this snap.";
  coverageTab(Boolean(events.childElementCount));
  openDialog("coverage-dialog");
}

function fitTab(showFilm) {
  $("fit-jobs").setAttribute("aria-pressed", String(!showFilm));
  $("fit-film").setAttribute("aria-pressed", String(showFilm));
  $("fit-job-view").hidden = showFilm;
  $("fit-film-view").hidden = !showFilm;
}

function fitGapRows(plan) {
  const assignments = [...plan.jobs.values()];
  return Object.entries(RUN_GAPS).filter(([id]) => plan.gaps[id] !== undefined).map(([id, gap]) => ({
    ...gap, id, x: plan.gaps[id], owners: assignments.filter(job => job.gap === id)
  }));
}

function updateFitSpotlight() {
  for (const button of $("field-fit-view").children) {
    button.setAttribute("aria-pressed", String(button.value === selectedFitGap));
  }
  const gap = fieldFitGaps.find(gap => gap.id === selectedFitGap);
  $("field-fit-selection").textContent = gap
    ? gap.name + " gap · " + (gap.owners.map(job => job.player.name).join(", ") || "Open")
    : "";
}

function syncFieldFits() {
  const active = atEdit && showFitPaths && Boolean(fitPreview);
  const toggle = $("field-fit-toggle");
  const controls = atEdit ? "field-fit-view" : "run-fits-dialog";
  if (toggle.getAttribute("aria-controls") !== controls) {
    toggle.setAttribute("aria-controls", controls);
    if (atEdit) toggle.removeAttribute("aria-haspopup");
    else toggle.setAttribute("aria-haspopup", "dialog");
  }
  const pressed = atEdit ? String(active) : null;
  if (toggle.getAttribute("aria-pressed") !== pressed) {
    if (pressed === null) toggle.removeAttribute("aria-pressed");
    else toggle.setAttribute("aria-pressed", pressed);
  }
  toggle.disabled = Boolean(seriesRun);
  const band = $("field-fit-view");
  band.hidden = $("field-fit-assignments").hidden = !active;
  $("pitch").toggleAttribute("data-run-fits", active);
  if (!active || fieldFitPlan === fitPreview) return;
  fieldFitPlan = fitPreview;
  fieldFitGaps = fitGapRows(fitPreview);
  if (!fieldFitGaps.some(gap => gap.id === selectedFitGap)) selectedFitGap = null;
  band.style.setProperty("--fit-column-count", fieldFitGaps.length);
  band.replaceChildren(...fieldFitGaps.map(gap => {
    const button = makeButton("", "field-fit-gap", () => {
      selectedFitGap = selectedFitGap === gap.id ? null : gap.id;
      updateFitSpotlight();
      drawField();
    });
    button.value = gap.id;
    button.dataset.open = String(!gap.owners.length);
    const name = gap.name + " gap · " + (gap.owners.map(job => job.player.name + " (" + jobText(job) + ")").join(", ") || "Open");
    button.setAttribute("aria-label", name);
    button.title = name;
    const number = document.createElement("span");
    number.textContent = gap.short;
    const owners = document.createElement("strong");
    owners.textContent = gap.owners.map(job => job.player.label).join(" ") || "Open";
    button.append(number, owners);
    return button;
  }));
  updateFitSpotlight();
}

function setFieldFits(show) {
  showFitPaths = show;
  if (!show && selectedFitGap) {
    selectedFitGap = null;
    updateFitSpotlight();
  }
  syncFieldFits();
  updateFieldToolTip();
  drawField();
}

function rpoLineCue(rpo, key, readEdge) {
  if (readEdge) {
    return "QB reads " + defenderName(readEdge) + " for the give or keep."
      + (key ? " On the pull, read " + defenderName(key) + " for the bubble." : "");
  }
  if (rpo.route === "glance") {
    return key ? "Leave " + defenderName(key) + " for the QB. Hold the climb until the give or glance release."
      : "No backside linebacker to read. Give inside zone.";
  }
  return key ? "Inside-zone blocks on both answers. QB reads " + defenderName(key) + " at the mesh." : "";
}

function showLinePlan(open = true) {
  stopPlayback();
  updateTransport();
  const recorded = atEdit ? null : preview;
  const setup = film() || play;
  const motion = recorded ? recorded.motion : motionPreview;
  const atSnap = motion ? { ...setup, offense: motion.offense, defense: motion.defense } : recorded ? setup : fieldSetup;
  const call = OFFENSIVE_CALLS[setup.offenseCall];
  const { run, rpo } = call;
  const pass = run ? null : protectionFront(atSnap);
  const readID = recorded?.rpo?.edge ?? optionReadDefender(atSnap, run?.read);
  const readEdge = atSnap.defense.find(player => player.id === readID);
  const key = rpo && (recorded ? atSnap.defense.find(player => player.id === recorded.rpo?.key) : rpoRead(atSnap, call, readID).key);
  const readCue = rpo && (!recorded || recorded.rpo) && rpoLineCue(rpo, key, readEdge);
  const plan = run && (recorded ? recorded.runLine : planRunLine(atSnap, run, readID, key?.id));
  const editable = !recorded && !seriesRun;
  const lineStyle = COMBO_STYLES[plan?.style];
  const showControls = editable && Boolean(pass || lineStyle);
  const back = atSnap.offense.find(player => player.id === "RB");
  const scanBack = pass?.scheme.slide === "full" && (back.kind === "block" || protectionJob(atSnap, back.id))
    && (recorded?.blockingVersion ?? BLOCKING_VERSION) >= FULL_SLIDE_BLOCKING_VERSION
    && !blockingPath(back, atSnap).length;
  $("line-matchup").textContent = matchupName(setup);
  $("line-cue").textContent = pass
    ? pass.scheme.name + (pass.scheme.slide === "man"
      ? ". Work your matchup. Adjacent blockers can exchange a twist when both are in position."
      : ". Slide " + (pass.direction < 0 ? "left" : "right") + " and protect your gap before helping."
        + (scanBack ? " The back scans " + (pass.direction < 0 ? "right" : "left") + " first." : ""))
    : readCue || lineStyle?.cue || "This call uses its assigned blocks and lead paths.";

  $("run-combo-control").hidden = !editable || !lineStyle;
  $("pass-help-control").hidden = !editable || !pass || pass.scheme.slide === "man";
  $("run-tag-control").hidden = !editable || !plan?.tags.length || plan.rule === "solo";
  $("compare-line-rules").hidden = !showControls || pass?.scheme.slide === "man";
  makeOptions($("run-combo-rule"), optionPairs(RUN_COMBO_RULES), plan?.rule || "auto");
  makeOptions($("pass-help-rule"), optionPairs(PASS_HELP_RULES), setup.passHelp || "scan");

  const defender = id => atSnap.defense.find(player => player.id === id);
  const blockerLabel = id => atSnap.offense.find(player => player.id === id)?.label || id;
  const targetLabel = id => defender(id) ? defenderName(defender(id)) : id;
  const pairName = pair => blockerLabel(pair.post) + " + " + blockerLabel(pair.helper);
  const tags = (plan?.tags || []).map(pair => [pair.tag, pairName(pair) + " on " + targetLabel(pair.down)]);
  makeOptions($("run-combo-tag"), [["", "Auto from front"], ...tags], plan?.tag || "");
  const rows = $("line-combo-rows");
  rows.replaceChildren();
  for (const pair of plan?.combos || []) {
    const row = rows.insertRow();
    const links = [[pair.post, pair.down], [pair.helper, pair.down]];
    if (pair.backer && plan.rule !== "stay") links.push([pair.helper, pair.backer, true]);
    const show = makeButton(pairName(pair), "button outline line-pair", () => {
      $("line-dialog").close();
      showLineLinks(links, isPreSnap() ? null : 0);
    });
    if (pair.tag === plan.tag) {
      const tag = document.createElement("small");
      tag.textContent = "Tagged";
      show.append(tag);
    }
    show.setAttribute("aria-label", "Show " + pairName(pair) + " on " + targetLabel(pair.down));
    row.insertCell().append(show);
    row.insertCell().textContent = targetLabel(pair.down);
    row.insertCell().textContent = plan.rule === "stay" ? "Stay on double" : pair.backer ? targetLabel(pair.backer) : "Stay on first level";
  }
  $("line-plan").hidden = !lineStyle;
  $("line-combos").hidden = !plan?.combos.length;
  $("line-empty").hidden = Boolean(plan?.combos.length);
  $("line-empty").textContent = plan?.rule === "solo" ? "One-on-one blocks called." : "This front leaves no available adjacent pair.";

  const events = isPreSnap() ? [] : recorded?.events.filter(event => event.lineAction) || [];
  const list = $("line-events");
  list.replaceChildren();
  $("line-review").hidden = isPreSnap() || !recorded;
  $("line-review-note").textContent = events.length ? "Tap a time to see the assignments on the field."
    : recorded && !recorded.blockingVersion ? "This replay uses the blocking rules saved with the snap." : "No combo, help or exchange was recorded.";
  for (const event of events) {
    const row = document.createElement("li");
    const clock = document.createElement("span");
    clock.className = "event-time";
    clock.textContent = formatTime(event.time);
    const button = makeButton("", "button plain", () => {
      $("line-dialog").close();
      showLineLinks(event.links || [], event.time);
    });
    button.append(clock, document.createTextNode(event.text));
    row.append(button);
    list.append(row);
  }
  if (open) openDialog("line-dialog");
}

function showLineLinks(links, seconds) {
  fitFocus = null;
  if (seconds === null) {
    coverageFocus = [];
    lineFocus = links;
    drawField();
  } else seek(seconds, { lineLinks: links });
  $("pitch").scrollIntoView({ block: "nearest" });
}

function storedProfiles() {
  const raw = storedItem(edgeKey);
  return raw === null ? [] : readEdgeLibrary(parseStored(raw, null));
}

const edgePanel = mountEdgeProfiles({
  read: storedProfiles,
  save: profiles => writeStorage(edgeKey, profiles),
  apply(profile) {
    if (film()) return;
    const installed = installEdge(play, profile, { replace: true });
    changed(() => { play = installed; }, "edge");
    showRunFits(false);
  }
});

function showRunFits(open = true) {
  stopPlayback();
  updateTransport();
  const historical = film();
  const setup = historical || play;
  const recorded = !atEdit && preview;
  const fitVersion = recorded?.runFitVersion ?? 1;
  const atSnap = historical && recorded?.motion;
  const reviewed = atSnap ? { ...setup, offense: atSnap.offense, defense: atSnap.defense } : setup;
  const aligned = historical && !atSnap ? { ...reviewed, defense: alignCoverage(reviewed) } : reviewed;
  const positioned = historical && !atSnap
    ? { ...aligned, defense: alignPassCoverage({ ...aligned,
      defense: alignRunFront(aligned, { version: fitVersion }) }, recorded?.replay) } : aligned;
  const plan = historical ? runFitPlan(positioned, { readID: OFFENSIVE_CALLS[setup.offenseCall].run?.read,
    prepared: true, backManRules: recorded?.coverageVersion >= 3, coverageVersion: recorded?.coverageVersion ?? 1,
    version: fitVersion }) : fitPreview;
  makeOptions($("run-front"), optionPairs(RUN_FRONTS).filter(([key]) => runFrontFitsPackage(setup, key)), plan.front);
  makeOptions($("run-edge"), optionPairs(RUN_EDGES), plan.edge);
  $("run-front").disabled = $("run-edge").disabled = Boolean(historical);
  const snap = motionPreview ? { ...fieldSetup, offense: motionPreview.offense, defense: motionPreview.defense } : fieldSetup;
  edgePanel(setup, Boolean(historical), snap, OFFENSIVE_CALLS[setup.offenseCall].run?.read);
  $("fit-overlay").textContent = showFitPaths && atEdit ? "Hide fit paths" : "Show fits on field";
  $("fit-front-note").textContent = RUN_FRONTS[plan.front].note;
  const missing = plan.uncovered.map(id => RUN_GAPS[id].name).join(", ");
  const openEdge = plan.version >= 2 && plan.missingForce.map(sign => sign < 0 ? "left" : "right").join(" and ");
  $("fit-note").textContent = RUN_EDGES[plan.edge].note;
  const warnings = [missing ? "Unassigned gaps: " + missing : "", openEdge ? "No force defender: " + openEdge : ""].filter(Boolean);
  $("fit-alert").textContent = warnings.join(" · ");
  $("fit-alert").hidden = !warnings.length;

  const map = $("fit-map");
  map.replaceChildren();
  const gaps = fitGapRows(plan);
  map.style.setProperty("--fit-columns", gaps.length);
  for (const gap of gaps) {
    const cell = document.createElement("div");
    const title = document.createElement("span");
    title.textContent = gap.short;
    const claim = document.createElement("span");
    const { id, owners } = gap;
    claim.textContent = owners.map(job => job.player.label).join(" · ") || "Open";
    cell.dataset.open = String(!owners.length);
    if (id.startsWith("a")) cell.dataset.inner = id.slice(1).toLowerCase();
    cell.title = gap.name + (owners.length ? " · " + owners.map(job => job.player.name).join(", ") : " · Open");
    cell.append(title, claim);
    map.append(cell);
  }

  const rows = $("fit-job-rows");
  rows.replaceChildren();
  for (const job of plan.jobs.values()) {
    const row = rows.insertRow();
    row.insertCell().textContent = job.player.name;
    row.insertCell().textContent = jobText(job);
  }

  const list = $("fit-events");
  list.replaceChildren();
  const reviewedFit = isPreSnap() ? null : recorded?.runFit;
  const filmNotes = reviewedFit?.notes || [];
  for (const event of filmNotes) {
    const row = document.createElement("li");
    const clock = document.createElement("span");
    clock.className = "event-time";
    clock.textContent = formatTime(event.time);
    const button = makeButton("", "button plain", () => {
      $("run-fits-dialog").close();
      fitFocus = event.fit || null;
      seek(event.time);
      $("pitch").scrollIntoView({ block: "nearest" });
    });
    button.append(clock, document.createTextNode(event.text));
    row.append(button);
    list.append(row);
  }
  const contact = reviewedFit?.contact;
  const timing = reviewedFit?.action;
  $("run-timing-review").hidden = !timing?.tracked;
  if (timing?.tracked) {
    $("lead-arrival").textContent = timing.readyAt === null ? "Incomplete" : formatTime(timing.readyAt);
    $("runner-crossing").textContent = timing.crossedAt === null ? "Stopped short" : formatTime(timing.crossedAt);
    $("run-timing-review").dataset.early = String(timing.crossedAt !== null && (timing.readyAt === null || timing.crossedAt < timing.readyAt));
  }
  const depth = contact && (Math.abs(contact.depth) < .05 ? "at the line"
    : Math.abs(contact.depth).toFixed(1) + (contact.depth < 0 ? " yd behind the line" : " yd downfield"));
  $("fit-contact").textContent = contact ? contact.name + " made first contact " + depth + "."
    : filmNotes.length ? "The runner finished without a recorded contact." : "Run a rushing play to see the fits and first contact on film.";
  if (open) {
    fitTab(Boolean(filmNotes.length));
    openDialog("run-fits-dialog");
  }
}

function clearRunLab() {
  completedLabKey = "";
  $("lab-run").disabled = false;
  $("lab-scope").disabled = $("lab-package").disabled = false;
  $("lab-status").textContent = "32 matched reps per concept and plan.";
  $("lab-summary").hidden = true;
  $("lab-totals").replaceChildren();
  $("lab-results").replaceChildren();
}

function showRunLab() {
  stopPlayback();
  updateTransport();
  const setup = previewLabPlan && film() ? labSetup : film() || play;
  if (completedLabKey === JSON.stringify(setup)) {
    openDialog("run-lab-dialog");
    return;
  }
  labSetup = setup;
  const settings = runFitSettings(setup);
  const spot = gameSituation(setup);
  $("lab-current").textContent = "My plan · " + RUN_FRONTS[settings.front].name + " · " + RUN_EDGES[settings.edge].name;
  $("lab-situation").textContent = fieldPosition(spot.ballOn) + " · " + downAndDistance(spot) + " · " + callName(setup, "defense");
  const current = isRunPlay(setup);
  makeOptions($("lab-scope"), current ? [["current", callName(setup, "offense")], ["menu", "Run menu"]] : [["menu", "Run menu"]], current ? "current" : "menu");
  const packages = optionPairs(RUN_PACKAGES).filter(([key]) => {
    const variant = RUN_PACKAGES[key];
    return runFrontFitsPackage(setup, variant.front)
      && (settings.front !== variant.front || settings.edge !== variant.edge || setup.defense.some(p => p.runRole));
  });
  makeOptions($("lab-package"), packages, packages.some(([key]) => key === "titeBox") ? "titeBox" : packages[0][0]);
  clearRunLab();
  openDialog("run-lab-dialog");
}

function startAnalysis(id, status) {
  stopAnalysis();
  const controls = $(id).querySelector(".analysis-progress");
  const progress = controls.querySelector("progress");
  progress.value = 0;
  controls.hidden = false;
  activeAnalysis = { id, status, controls, progress, controller: new AbortController() };
  return activeAnalysis;
}

function stopAnalysis(id) {
  if (!activeAnalysis || id && id !== activeAnalysis.id) return;
  const job = activeAnalysis;
  activeAnalysis = null;
  job.controller.abort();
  job.controls.hidden = true;
  if (job.id === "run-lab-dialog") {
    $("lab-run").disabled = $("lab-scope").disabled = $("lab-package").disabled = false;
  }
}

async function collectReps(job, setups, seeds, onGroup) {
  job.progress.max = setups.length * seeds.length || 1;
  try {
    return await analyzeMatchups(setups, seeds, {
      signal: job.controller.signal,
      onProgress({ done, total }) {
        job.progress.value = done;
        job.status.textContent = done + " of " + total + " reps complete.";
      },
      onGroup
    });
  } catch {
    if (activeAnalysis === job) job.status.textContent = "This analysis could not finish. Run it again to retry.";
    return null;
  } finally {
    if (activeAnalysis === job) stopAnalysis();
  }
}

async function runLab() {
  clearRunLab();
  const current = $("lab-scope").value;
  const alternate = $("lab-package").value;
  const setupKey = JSON.stringify(labSetup);
  const calls = runLabCases(copy(labSetup), current, alternate);
  const status = $("lab-status");
  const analysis = startAnalysis("run-lab-dialog", status);
  status.textContent = "Starting run comparison…";
  const button = $("lab-run");
  button.disabled = true;
  $("lab-scope").disabled = $("lab-package").disabled = true;
  const groups = await collectReps(analysis, calls.flatMap(entry => [entry.setup, entry.alternative]), repSeeds);
  if (!groups) return;
  const plans = { a: [], b: [] };
  const results = [];
  for (const [index, entry] of calls.entries()) {
    const aRuns = groups[index * 2].map(rep => ({ rep, setup: entry.setup }));
    const bRuns = groups[index * 2 + 1].map(rep => ({ rep, setup: entry.alternative }));
    plans.a.push(...aRuns);
    plans.b.push(...bRuns);
    results.push({ entry, a: summarizeRuns(aRuns), b: summarizeRuns(bRuns) });
  }
  const a = summarizeRuns(plans.a);
  const b = summarizeRuns(plans.b);
  const metrics = [
    ["Yards per carry", stat => avg(stat.yards, stat.reps)],
    ["Stuff rate", stat => rate(stat.stuff, stat.reps)],
    ["10+ yard runs", stat => rate(stat.explosive, stat.reps)],
    ["Situational stop rate", stat => rate(stat.stops, stat.reps)],
    ["First contact (yd)", stat => avg(stat.contactYards, stat.contacted)]
  ];
  for (const [label, value] of metrics) {
    const row = $("lab-totals").insertRow();
    for (const text of [label, value(a), value(b)]) row.insertCell().textContent = text;
  }
  for (const result of results) {
    const card = document.createElement("div");
    card.className = "lab-card";
    const title = document.createElement("p");
    title.textContent = result.entry.name;
    const detail = document.createElement("p");
    detail.className = "dialog-help";
    detail.textContent = avg(result.a.yards, result.a.reps) + " vs. " + avg(result.b.yards, result.b.reps) + " yd per carry";
    const watch = document.createElement("div");
    watch.className = "review-tools";
    for (const [text, setup, label] of [["Watch mine", result.entry.setup, "My plan"],
      ["Watch alternate", result.entry.alternative, RUN_PACKAGES[alternate].name]]) {
      const action = makeButton(text, "button outline", () => {
        $("run-lab-dialog").close();
        startFilm(setup, simulate(setup, { seed: repSeeds[0] }), { labPlan: label });
      });
      action.setAttribute("aria-label", text + " · " + result.entry.name);
      watch.append(action);
    }
    card.append(title, detail, watch);
    $("lab-results").append(card);
  }
  status.textContent = a.reps + " reps per plan · " + RUN_PACKAGES[alternate].name + ". Film opens the same seed for both plans.";
  $("lab-summary").hidden = false;
  completedLabKey = setupKey;
}

async function compareScenarios(title, column, description, scenarios, comparison = "plays") {
  stopPlayback();
  updateTransport();
  const rows = $("comparison-rows");
  rows.replaceChildren();
  $("compare-title").textContent = title;
  $("comparison-label").textContent = column;
  const status = $("compare-description");
  status.textContent = description;
  $("comparison-result").textContent = ({ protections: "Sack rate", linePass: "Sack rate", lineRun: "Yds/run", defenses: "Yds/play", pressure: "Pressure rate" })[comparison] || "Result";
  $("comparison-pressure").textContent = ({ lineRun: "Success rate", linePass: "Pressure rate", defenses: "Success allowed", pressure: "Success allowed" })[comparison] || "Pressure";
  const seed = comparison !== "plays" || play.repMode !== "repeatable" ? repSeeds[0] : 0;
  openDialog("compare-dialog");
  const analysis = startAnalysis("compare-dialog", status);
  const seeds = comparison === "plays" ? [seed] : repSeeds;
  const result = await collectReps(analysis, scenarios.map(({ trial }) => trial), seeds, (index, reps) => {
    const { name, trial } = scenarios[index];
    const row = document.createElement("tr");
    let values;
    let detail = [];
    if (comparison === "plays") {
      const [tested] = reps;
      const pressure = tested.pressure ? formatTime(tested.pressure.time) + " · " + tested.pressure.player.label : "—";
      values = [tested.result.title, pressure];
    } else if (comparison === "protections" || comparison === "linePass") {
      const summary = summarizeReps(reps);
      values = [rate(summary.sacks, summary.attempts + summary.sacks), rate(summary.pressures, summary.reps)];
      if (comparison === "linePass") detail = ["", "", rate(summary.quickPressures, summary.dropbacks) + " quick"];
    } else if (comparison === "pressure") {
      const summary = summarizeReps(reps);
      const charted = summary.fourDropbacks + summary.blitzDropbacks;
      values = [rate(summary.pressures, summary.dropbacks), rate(reps.filter(rep => playSucceeded(rep.result, trial)).length, reps.length)];
      detail = [avg(summary.shown, charted) + " shown · " + avg(summary.sent, charted) + " sent",
        rate(summary.quickPressures, summary.dropbacks) + " quick"];
    } else if (comparison === "lineRun") {
      const summary = summarizeRuns(reps.map(rep => ({ rep, setup: trial })));
      values = [avg(summary.yards, summary.reps), rate(summary.reps - summary.stops, summary.reps)];
      if (summary.contacted) detail = ["", avg(summary.contactYards, summary.contacted, " yd") + " to first contact"];
    } else {
      const totalYards = reps.reduce((sum, rep) => sum + (rep.result.spotY ?? rep.result.yards), 0);
      const success = reps.filter(rep => playSucceeded(rep.result, trial)).length;
      values = [avg(totalYards, reps.length), rate(success, reps.length)];
    }
    for (const [index, label] of [name, ...values].entries()) {
      const cell = document.createElement("td");
      cell.textContent = label;
      if (detail[index]) {
        const note = document.createElement("small");
        note.textContent = detail[index];
        cell.append(note);
      }
      row.append(cell);
    }
    const action = document.createElement("td");
    const replay = makeButton("Replay", "button outline", () => {
      $("compare-dialog").close();
      if (!["pressure", "lineRun", "linePass"].includes(comparison)) changed(() => { play = copy(trial); });
      startFilm(trial, simulate(trial, { seed }));
    });
    replay.setAttribute("aria-label", "Replay " + name);
    action.append(replay);
    row.append(action);
    rows.append(row);
  });
  if (result) status.textContent = description;
}

function savedComparisons(team) {
  return callBook.entries().filter(entry => entry.kind === team).map(entry => ({
    name: entry.name, trial: bookMatchup(play, entry)
  }));
}

function compareOffenses() {
  const formation = pickFormation(play.personnel, play.formation);
  const scenarios = Object.entries(OFFENSIVE_CALLS)
    .filter(([id, call]) => id !== "blank" && callFitsPersonnel(id, play.personnel) && (!call.formation || call.formation === formation))
    .map(([id, { name }]) => ({ name, trial: { ...stockOffense(play, id), motion: null } }));
  scenarios.unshift(...savedComparisons("offense"));
  return compareScenarios("Offense comparison", "Offense", callName(play, "defense") + " against " + scenarios.length + " offensive plays.", scenarios);
}

function compareProtections() {
  const scenarios = Object.entries(PROTECTIONS).filter(([id]) => canUseProtection(play, id)).map(([id, { name }]) => {
    const trial = { ...play, protection: id };
    if (trial.qbRead !== "auto" && !canTarget(trial.qbRead, trial)) trial.qbRead = "auto";
    return { name, trial };
  });
  return compareScenarios("Pass protection comparison", "Protection", "32 matched reps per protection with the same play, defense and QB response. Replay opens the first rep.", scenarios, "protections");
}

function compareLineRules() {
  if (!atEdit) return;
  const run = isRunPlay();
  const field = run ? "runComboRule" : "passHelp";
  const scenarios = optionPairs(run ? RUN_COMBO_RULES : PASS_HELP_RULES).map(([rule, name]) => ({
    name, trial: { ...copy(play), [field]: rule }
  }));
  $("line-dialog").close();
  return compareScenarios("Compare line rules", "Blocking rule", "32 matched reps per rule with the same matchup and situation.", scenarios,
    run ? "lineRun" : "linePass");
}

function compareDefenses() {
  const front = defenseInstallKey(play);
  const scenarios = Object.entries(DEFENSIVE_CALLS).filter(([, call]) => !call.install || call.install === front)
    .map(([id, { name }]) => ({ name, trial: stockDefense(play, id) }));
  scenarios.unshift(...savedComparisons("defense"));
  if (play.customDefense) scenarios.unshift({ name: callName(play, "defense") + " · on board", trial: copy(play) });
  const note = "32 matched reps per defense against " + callName(play, "offense") + " at "
    + fieldPosition(situation.ballOn) + ", " + downAndDistance(situation) + ". Replay opens the first rep.";
  return compareScenarios("Defensive call comparison", "Defense", note, scenarios, "defenses");
}

function compareFronts() {
  const scenarios = ["even43", "odd34"].map(key => {
    const trial = copy(play);
    delete trial.runFront;
    setDefensePackage(trial, key);
    return { name: DEFENSE_PACKAGES[key].name, trial };
  });
  const note = "32 matched reps per front against " + callName(play, "offense") + ". Both use " + callName(play, "defense")
    + " and keep any manually held spots.";
  return compareScenarios("4–3 vs. 3–4", "Front", note, scenarios, "defenses");
}

function comparePressureLooks() {
  if (isRunPlay()) return;
  const calls = ["mugBuzz", "mugFire", "greenDogOne"];
  const scenarios = [{ name: callName(play, "defense") + " · on board", trial: copy(play) }];
  for (const defenseCall of calls) {
    if (defenseCall === play.defenseCall && !play.customDefense && !play.runFront) continue;
    const trial = stockDefense(copy(play), defenseCall, { resetFront: true });
    scenarios.push({ name: DEFENSIVE_CALLS[defenseCall].name, trial });
  }
  return compareScenarios("Compare pressure looks", "Defensive call",
    "32 matched dropbacks per call against " + callName(play, "offense") + ". Quick pressure arrives by " + QUICK_PRESSURE_TIME + " seconds.",
    scenarios, "pressure");
}

function passMetrics(stats) {
  const chances = stats.targets ? (stats.targetedCatches - stats.expected) / stats.targets * 100 : null;
  const modelDiff = chances === null ? "—" : (chances >= 0 ? "+" : "−") + Math.abs(chances).toFixed(1) + " pp";
  return [
    ["Completion rate", rate(stats.complete, stats.attempts), percent(NFL_RATES.completion)],
    ["Sack rate", rate(stats.sacks, stats.attempts + stats.sacks), percent(NFL_RATES.sack)],
    ["Interception rate", rate(stats.interceptions, stats.attempts), percent(NFL_RATES.interception)],
    ["Pass yards per attempt", avg(stats.passYards, stats.attempts), NFL_RATES.passYards.toFixed(2)],
    ["QB pressure rate", rate(stats.pressures, stats.dropbacks), "—"],
    ["Quick pressure (≤" + QUICK_PRESSURE_TIME + " s)", rate(stats.quickPressures, stats.dropbacks), "—"],
    ["First pressure (avg)", avg(stats.pressureTime, stats.pressures, " s"), "—"],
    ["Pressure with ≤4 sent", rate(stats.fourPressures, stats.fourDropbacks), "—"],
    ["Pressure with 5+ sent", rate(stats.blitzPressures, stats.blitzDropbacks), "—"],
    ["Rushers sent (avg)", avg(stats.sent, stats.fourDropbacks + stats.blitzDropbacks), "—"],
    ["Unblocked pressure", rate(stats.free, stats.dropbacks), "—"],
    ...(stats.greenDogSnaps ? [["Green dog added", rate(stats.greenDogSnaps, stats.dropbacks), "—"]] : []),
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

async function runStats() {
  const snapshot = copy(film() || play);
  stopPlayback();
  updateTransport();
  const description = $("stats-description");
  const rows = $("stats-rows");
  description.textContent = "Running 32 reps…";
  rows.replaceChildren();
  openDialog("stats-dialog");
  const analysis = startAnalysis("stats-dialog", description);
  const groups = await collectReps(analysis, [snapshot], repSeeds);
  if (!groups) return;
  const [reps] = groups;
  const stats = summarizeReps(reps);
  const at = gameSituation(snapshot);
  const success = reps.filter(rep => playSucceeded(rep.result, snapshot)).length;
  const firsts = reps.filter(rep => rep.result.code !== "interception"
    && (rep.result.score === "touchdown" || (rep.result.spotY ?? rep.result.yards) >= at.toGo - .005)).length;
  const touchdowns = reps.filter(rep => rep.result.score === "touchdown").length;
  const terminated = reps.filter(rep => nextDown(snapshot, rep.result).status === "Turnover on downs" || rep.result.code === "interception").length;
  description.textContent = matchupName(snapshot)
    + " · " + fieldPosition(at.ballOn) + " · " + downAndDistance(at) + " · " + stats.reps + " varied reps.";
  const { rpo, run } = OFFENSIVE_CALLS[snapshot.offenseCall];
  const gives = rpo ? reps.filter(rep => rep.rpoDecision === "give") : [];
  const keeps = rpo && run?.read ? reps.filter(rep => rep.rpoDecision === "keep") : [];
  const giveYards = gives.reduce((yards, rep) => yards + rep.result.yards, 0);
  const keepYards = keeps.reduce((yards, rep) => yards + rep.result.yards, 0);
  const route = rpo?.route || "bubble";
  const metrics = rpo ? [
    ["Give to RB", rate(gives.length, stats.reps), "—"],
    ...(run?.read ? [["QB keep", rate(keeps.length, stats.reps), "—"], ["Yards per keep", avg(keepYards, keeps.length), "—"]] : []),
    ["Pull for " + route, rate(stats.dropbacks, stats.reps), "—"],
    ["Yards per give", avg(giveYards, gives.length), "—"],
    [route[0].toUpperCase() + route.slice(1) + " completion rate", rate(stats.complete, stats.attempts), "—"],
    ["Yards per " + route + " attempt", avg(stats.passYards, stats.attempts), "—"]
  ] : reps[0].isRun ? runMetrics(stats) : passMetrics(stats);
  if (!rpo && reps[0].isRun) {
    const runs = summarizeRuns(reps.map(rep => ({ rep, setup: snapshot })));
    metrics.push(["First contact (yd)", avg(runs.contactYards, runs.contacted), "—"]);
  }
  metrics.push(["Situational success", rate(success, stats.reps), "—"], ["First down or TD", rate(firsts, stats.reps), "—"],
    ["Touchdown rate", rate(touchdowns, stats.reps), "—"], ["Turnover rate", rate(terminated, stats.reps), "—"]);
  for (const [metric, sample, baseline] of metrics) {
    const row = document.createElement("tr");
    for (const value of [metric, sample, baseline]) {
      const cell = document.createElement("td");
      cell.textContent = value;
      row.append(cell);
    }
    rows.append(row);
  }
}

$("offense-call").addEventListener("click", () => browseConcepts("offense"));
$("defense-call").addEventListener("click", () => browseConcepts("defense"));
$("personnel").addEventListener("change", event => {
  const personnel = event.target.value;
  changed(() => {
    const formation = personnel === "21" && play.personnel !== "21" ? "pistolI" : play.formation;
    changePersonnel(play, personnel, formation);
    side = "offense";
    if (personnel === "00" || personnel === "10") selected.offense = personnel === "00" ? "RB" : "Y";
  });
});
$("formation").addEventListener("change", event => changed(() => changePersonnel(play, play.personnel || "11", event.target.value)));
$("defense-package").addEventListener("change", event => {
  changed(() => {
    setDefensePackage(play, event.target.value);
    side = "defense";
  });
});
$("protection-point").addEventListener("change", event => changed(() => { play.protectionPoint = event.target.value; }));
$("ball-on").addEventListener("change", event => {
  const goal = Number((100 - Number(event.target.value)).toFixed(2));
  const yardToGo = $("to-go");
  yardToGo.max = String(goal);
  if (Number(yardToGo.value) > goal) yardToGo.value = String(goal);
});
$("open-situation").addEventListener("click", () => startSituation(activeDrive() ? drive.caller || "manual" : "manual"));
$("open-series").addEventListener("click", () => startSituation(drive?.caller === "scout" ? "scout" : "balanced"));
$("drive-caller").addEventListener("change", updateScoutChoiceState);
$("scout-choices").addEventListener("change", updateScoutChoiceState);
$("scout-toggle").addEventListener("click", () => {
  const check = selectedScoutCalls().length !== scoutChoices.length;
  for (const input of $("scout-choices").querySelectorAll("input")) input.checked = check;
  updateScoutChoiceState();
});
$("open-motion").addEventListener("click", () => {
  stopPlayback();
  updateTransport();
  updateMotionControls();
  openDialog("motion-dialog");
});
for (const [id, prop] of [["motion-player", "player"], ["motion-spot", "spot"], ["motion-style", "style"], ["motion-response", "response"]]) {
  $(id).addEventListener("change", event => {
    const value = event.target.value;
    changed(() => {
      play.motion = { player: "", spot: "rightSlot", style: "jet", response: "adjust", ...play.motion, [prop]: value };
      if (prop === "player" && value) {
        const mover = play.offense.find(p => p.id === value);
        if (Math.abs(mover.x - motionLandmark(play.motion.spot, play).x) < .75) play.motion.spot = mover.x < 0 ? "rightSlot" : "leftSlot";
        side = "offense";
        selected.offense = value;
      }
    });
  });
}
$("situation-form").addEventListener("submit", event => {
  event.preventDefault();
  const start = event.submitter?.id === "start-drive";
  const spot = Number($("ball-on").value);
  const hash = $("hash-mark").value;
  const profile = $("hash-profile").value;
  const down = Number($("down").value);
  const toGo = Number($("to-go").value);
  const caller = $("drive-caller").value;
  const scoutCalls = caller === "scout" ? selectedScoutCalls() : [];
  if (!Number.isFinite(spot) || !Number.isFinite(toGo) || toGo <= 0) return;
  if (caller === "scout" && !scoutCalls.length && (start || activeDrive())) return;
  $("situation-dialog").close();
  changed(() => {
    applyHash(play, hash, profile);
    Object.assign(play, { ballOn: spot, down, toGo: Math.min(100 - spot, toGo) });
    if (start) drive = newDrive(play, { caller, seed: caller === "manual" ? 0 : newSeed(), scoutCalls });
    else if (activeDrive()) {
      const seed = caller === "manual" ? 0 : drive.seed || newSeed();
      if (drive.entries.length) {
        drive = { ...drive, caller, seed };
        if (caller === "scout") drive.scoutCalls = structuredClone(scoutCalls);
        else delete drive.scoutCalls;
      } else drive = newDrive(play, { caller, seed, scoutCalls });
    }
  });
  if (start) notify(caller === "manual" ? "Drive started. Run a play, then count the snap." : "Series ready. Choose Next snap or Run drive.");
});
$("view-drive").addEventListener("click", () => { $("situation-dialog").close(); showDrive(); });
$("review-drive").addEventListener("click", () => drive ? showDrive() : startSituation("balanced"));
$("drive-new").addEventListener("click", () => startSituation("balanced"));
$("count-snap").addEventListener("click", countSnap);
$("series-snap").addEventListener("click", runNextSnap);
$("series-run").addEventListener("click", runWholeDrive);
$("end-drive").addEventListener("click", () => {
  if (!activeDrive()) return;
  changed(() => { drive = { ...drive, status: "Drive ended" }; });
  showDrive();
});
$("rep-mode").addEventListener("change", event => changed(() => { play.repMode = event.target.value; }));
$("protection").addEventListener("change", event => changed(() => { play.protection = event.target.value; }));
$("qb-response").addEventListener("change", event => changed(() => { play.qbResponse = event.target.value; }));
$("stunt").addEventListener("change", event => {
  const choice = event.target.value;
  if (!STUNTS[choice]) return;
  changed(() => {
    const odd = defensePackageID(play) === "odd34";
    const stunt = STUNTS[choice];
    for (const id of [odd ? "NT" : stunt.tackle, stunt.end]) {
      const player = play.defense.find(defender => defender.id === id);
      const aligned = fieldSetup.defense.find(defender => defender.id === id);
      [player.x, player.y] = playerOrigin(aligned);
    }
    selected.defense = applyStunt(play.defense, choice, play.offense.find(p => p.id === "C").x, odd);
    side = "defense";
  }, "defense");
  notify(STUNTS[choice].name + " applied.");
});
$("players").addEventListener("change", event => choosePlayer(side, event.target.value));
$("edit-defense").addEventListener("click", () => choosePlayer("defense"));
$("edit-offense").addEventListener("click", () => choosePlayer("offense"));
$("draw-mode").addEventListener("click", () => selectDrawingTool("draw"));
$("move-mode").addEventListener("click", () => selectDrawingTool("move"));
$("points-mode").addEventListener("click", () => selectDrawingTool("points"));
$("field-grid").addEventListener("change", event => {
  gridSize = Number(event.target.value);
  writeWorkspace(gridKey, gridSize);
});
$("waypoint-choice").addEventListener("change", event => {
  pointIndex = event.target.value === "end" ? null : Number(event.target.value);
  updatePointTools();
  drawField();
});
$("remove-waypoint").addEventListener("click", removeWaypoint);
$("waypoint-coordinates").addEventListener("submit", applyWaypointCoordinates);
$("open-qb-order").addEventListener("click", openQBOrder);
$("reset-qb-order").addEventListener("click", () => changed(() => {
  delete play.qbProgression;
  play.qbRead = "auto";
}));
$("undo").addEventListener("click", undo);
$("redo").addEventListener("click", redo);
$("rewind").addEventListener("click", () => {
  if (previewPractice) stagePracticeRep();
  else resetToEdit();
});
$("run-play").addEventListener("click", togglePlayback);
$("time-slider").addEventListener("input", event => seek(Number(event.target.value)));
$("time-slider").addEventListener("keydown", event => {
  if (atEdit || !["ArrowLeft", "ArrowRight"].includes(event.key)) return;
  event.preventDefault();
  stepFilm(event.key === "ArrowLeft" ? -1 : 1);
});
$("frame-back").addEventListener("click", () => stepFilm(-1));
$("frame-forward").addEventListener("click", () => stepFilm(1));
$("path-view").addEventListener("change", event => {
  paths = event.target.value;
  coverageFocus = [];
  lineFocus = [];
  fitFocus = null;
  drawField();
});
$("zoom-in").addEventListener("click", () => setFieldZoom(zoomIndex + 1));
$("zoom-out").addEventListener("click", () => setFieldZoom(zoomIndex - 1));
$("fit-field").addEventListener("click", () => setFieldZoom(0));
$("pan-field").addEventListener("click", () => {
  if (!zoomIndex || gesture) return;
  panMode = !panMode;
  boardShell.closeTools();
  updateDrawingTools();
  drawField();
});
for (const button of ["jump-assignment", "field-selection"]) {
  $(button).addEventListener("click", () => {
    stopPlayback();
    updateTransport();
    openDialog("assignment-panel");
  });
}
for (const [button, dialog] of [["open-setup", "setup-dialog"], ["open-film", "film-dialog"]]) {
  $(button).addEventListener("click", () => {
    stopPlayback();
    updateTransport();
    openDialog(dialog);
  });
}
$("open-coverage").addEventListener("click", () => isRunPlay(film() || play) ? showRunFits() : showCoverage());
$("field-fit-toggle").addEventListener("click", () => {
  if (gesture || seriesRun) return;
  if (atEdit) {
    setFieldFits(!showFitPaths);
    boardShell.closeTools();
  }
  else showRunFits();
});
$("field-fit-assignments").addEventListener("click", () => showRunFits());
$("coverage-run-fits").addEventListener("click", () => showRunFits());
$("fit-coverage").addEventListener("click", showCoverage);
$("run-front").addEventListener("change", event => {
  changed(() => { play.runFront = event.target.value; });
  showRunFits(false);
});
$("run-edge").addEventListener("change", event => {
  const prior = play.edgeProfile;
  changed(() => { play = manualEdge(play, event.target.value); }, "edge");
  showRunFits(false);
  if (prior) $("edge-status").textContent = prior.name + " detached. Using the manual edge rule.";
});
$("fit-jobs").addEventListener("click", () => fitTab(false));
$("fit-film").addEventListener("click", () => fitTab(true));
$("fit-overlay").addEventListener("click", () => {
  const show = !(atEdit && showFitPaths);
  $("run-fits-dialog").close();
  if (!atEdit) resetToEdit();
  setFieldFits(show);
  $("pitch").scrollIntoView({ block: "nearest" });
});
$("compare-run-plans").addEventListener("click", showRunLab);
$("return-run-lab").addEventListener("click", showRunLab);
$("lab-run").addEventListener("click", runLab);
$("lab-scope").addEventListener("change", clearRunLab);
$("lab-package").addEventListener("change", clearRunLab);
$("inspect-formation").addEventListener("click", () => {
  stopPlayback();
  updateTransport();
  const recorded = atEdit ? null : preview;
  renderFormationInspection($("formation-details"), film() || fieldSetup, {
    motion: recorded ? recorded.motion : motionPreview, frame: recorded?.frames[0], replay: recorded?.replay
  });
  openDialog("formation-report");
  $("formation-report").scrollTop = 0;
});
$("open-line").addEventListener("click", () => showLinePlan());
for (const [control, field] of [["run-combo-rule", "runComboRule"], ["run-combo-tag", "runComboTag"], ["pass-help-rule", "passHelp"]]) {
  $(control).addEventListener("change", event => {
    const value = event.target.value;
    changed(() => {
      if (!value || value === "auto" || value === "scan") delete play[field];
      else play[field] = value;
    });
    showLinePlan(false);
  });
}
$("compare-line-rules").addEventListener("click", compareLineRules);
$("coverage-rules").addEventListener("click", () => coverageTab(false));
$("coverage-replay").addEventListener("click", () => coverageTab(true));
$("browse-concepts").addEventListener("click", () => browseConcepts("offense"));
$("browse-defenses").addEventListener("click", () => browseConcepts("defense"));
$("concept-search").addEventListener("input", renderConcepts);
$("concept-family").addEventListener("change", renderConcepts);
$("concept-alignment").addEventListener("change", renderConcepts);
$("review-reads").addEventListener("click", showReads);
$("seek-read").addEventListener("click", () => {
  $("reads-dialog").close();
  if (!preview?.reads) return;
  seek(preview.reads.time);
  $("pitch").scrollIntoView({ block: "nearest" });
});
$("compare").addEventListener("click", compareOffenses);
$("compare-protections").addEventListener("click", compareProtections);
$("compare-defenses").addEventListener("click", compareDefenses);
$("compare-fronts").addEventListener("click", compareFronts);
$("compare-pressure").addEventListener("click", comparePressureLooks);
$("run-stats").addEventListener("click", runStats);
$("replay-rep").addEventListener("click", () => {
  boardShell.closeModal("film-dialog");
  replayRep();
});
for (const id of ["stats-dialog", "compare-dialog", "run-lab-dialog"]) {
  $(id).addEventListener("close", () => { if (!$(id).open) stopAnalysis(id); });
}
for (const button of document.querySelectorAll("[data-cancel-analysis]")) {
  button.addEventListener("click", () => {
    const id = button.dataset.cancelAnalysis;
    if (activeAnalysis?.id !== id) return;
    activeAnalysis.status.textContent = "Analysis canceled.";
    stopAnalysis(id);
    $(id).querySelector("[data-close]").focus();
  });
}

const callBook = mountCallLibrary({
  read: () => readStorage(bookKey, []),
  persist: entries => writeStorage(bookKey, entries),
  subject: () => film() || play,
  show: openDialog,
  load(entry) {
    changed(() => applyBookEntry(entry));
    notify("Loaded " + entry.name + ".");
  },
  onChange(renamed) {
    if (renamed && renamed.kind !== "matchup") {
      const label = play[renamed.kind + "Label"];
      if (label?.id === renamed.id) {
        play[renamed.kind + "Label"] = { ...label, name: renamed.name };
        saveDraft();
      }
    }
    updateMatchup();
  },
  notify,
  makeButton
});

$("open-playbook").addEventListener("click", () => {
  stopPlayback();
  updateTransport();
  callBook.open("all", true);
});
$("open-save").addEventListener("click", () => {
  stopPlayback();
  updateTransport();
  const current = film() || play;
  const named = current[side + "Label"];
  callBook.save(current, named && callBook.entries().some(entry => entry.kind === side && entry.id === named.id) ? side : "matchup");
});

function backupSnapshot() {
  const keys = [bookKey, practiceKey, gamePlanKey, draftKey, driveKey, gridKey, edgeKey];
  const expected = new Map(keys.map(key => [key, storedItem(key)]));
  const practiceState = parseStored(expected.get(practiceKey), {});
  const gamePlanState = parseStored(expected.get(gamePlanKey), {});
  const library = {
    edgeProfiles: readEdgeLibrary(parseStored(expected.get(edgeKey), [])),
    calls: readCallLibrary(parseStored(expected.get(bookKey), [])),
    scripts: readPracticeLibrary(practiceState.scripts),
    plans: readGamePlans(gamePlanState.plans)
  };
  return { expected, library, practiceState, gamePlanState };
}

mountPlaybookBackup({
  show: openDialog,
  notify,
  snapshot: backupSnapshot,
  workspace: () => ({ draft: play, drive, grid: gridSize }),
  restore({ library: { calls, scripts, plans, edgeProfiles }, additions }, imported, { expected, practiceState, gamePlanState }) {
    const updates = [];
    if (additions.edgeProfiles) updates.push([edgeKey, edgeProfiles]);
    if (additions.calls) updates.push([bookKey, calls]);
    if (additions.scripts) updates.push([practiceKey, { ...practiceState, scripts }]);
    if (additions.plans) updates.push([gamePlanKey, { ...gamePlanState, plans }]);
    const { draft, drive: nextDrive, grid } = imported ?? { draft: play, drive, grid: gridSize };
    for (const update of [[draftKey, draft], [driveKey, nextDrive], [gridKey, grid]]) {
      if (imported || pendingWorkspaceWrites.has(update[0])) updates.push(update);
    }
    return restoreLibraryStorage(localStorage, updates.map(([key, value]) => [key, value, expected.get(key)]));
  }
});

const practice = mountPractice({
  read: () => readStorage(practiceKey, {}),
  save: library => writeStorage(practiceKey, library),
  board: () => play,
  book: () => callBook.entries(),
  show: openDialog,
  openOnField(setup, context, autoplay) {
    if (gesture || seriesRun) return;
    $("practice-dialog").close();
    startFilm(setup, simulate(setup, context.replay || { seed: 0 }), { practiceRep: context, autoplay });
  },
  loadDrawing(setup, context) {
    practiceDrawing = context;
    $("practice-drawing-title").textContent = "Editing " + context.title;
    changed(() => loadBoardSetup(setup));
  }
});
$("pin-practice-rep").addEventListener("click", () => {
  if (isPreSnap() || !preview) return;
  stopPlayback();
  updateTransport();
  practice.pinFilm(film() || play, preview);
});
function openPractice(scriptID) {
  if (seriesRun || gesture) return;
  stopPlayback();
  updateTransport();
  practice.open(scriptID);
}
$("open-practice").addEventListener("click", () => openPractice());
$("return-practice").addEventListener("click", () => openPractice(previewPractice?.scriptID));
$("practice-prev").addEventListener("click", () => practice.step(previewPractice, -1));
$("practice-next").addEventListener("click", () => practice.step(previewPractice, 1));

const gamePlans = mountGamePlan({
  read: () => readStorage(gamePlanKey, {}),
  persist: plans => writeStorage(gamePlanKey, plans),
  board: () => play,
  book: () => callBook.entries(),
  show: openDialog,
  watch(setup, seed) {
    $("game-plan-dialog").close();
    startFilm(setup, simulate(setup, { seed }));
    previewGamePlan = true;
    updateTransport();
  },
  makePractice: practice.createFromLooks
});
function openGamePlan() {
  if (seriesRun || gesture) return;
  stopPlayback();
  updateTransport();
  gamePlans.open();
}
$("open-game-plan").addEventListener("click", openGamePlan);
$("return-game-plan").addEventListener("click", openGamePlan);

$("practice-drawing-back").addEventListener("click", () => {
  const context = practiceDrawing;
  if (!context) return;
  practiceDrawing = null;
  updateTransport();
  practice.open(context.scriptID);
});
$("practice-drawing-save").addEventListener("click", () => {
  const context = practiceDrawing;
  if (!context) return;
  stopPlayback();
  practiceDrawing = null;
  updateTransport();
  if (!practice.replaceDrawing(context, play)) notify("This rep is missing from the practice script.");
});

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
    return;
  }
  if (event.altKey || event.ctrlKey || event.metaKey || gesture) return;
  if (editingPoints() && pointIndex !== null) {
    if (event.key === "Delete" || event.key === "Backspace") {
      event.preventDefault();
      removeWaypoint();
      return;
    }
    const offset = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[event.key];
    if (offset) {
      const { player, points } = pointPath();
      const point = points[pointIndex];
      const step = gridSize || .5;
      const next = clampEditorPoint(snapToGrid(point.map((value, axis) => value + offset[axis] * step)));
      event.preventDefault();
      if (distance(point, next) > .02) {
        const path = [...points];
        path[pointIndex] = next;
        commitPath(side, player.id, path, playerOrigin(player));
      }
      return;
    }
  }
  if (["+", "=", "-", "0"].includes(event.key)) {
    event.preventDefault();
    setFieldZoom(event.key === "0" ? 0 : zoomIndex + (event.key === "-" ? -1 : 1));
  } else if (zoomIndex && event.key.startsWith("Arrow")) {
    const delta = { ArrowLeft: [40, 0], ArrowRight: [-40, 0], ArrowUp: [0, 40], ArrowDown: [0, -40] }[event.key];
    if (!delta) return;
    event.preventDefault();
    panField(delta);
  }
});
document.addEventListener("keydown", event => {
  if (!(event.metaKey || event.ctrlKey) || event.altKey || event.target.isContentEditable ||
      ["INPUT", "SELECT", "TEXTAREA"].includes(event.target.tagName) || document.querySelector("dialog[open]:not([data-docked])")) return;
  const key = event.key.toLowerCase();
  if (key === "z") {
    event.preventDefault();
    if (event.shiftKey) redo();
    else undo();
  } else if (key === "y" && event.ctrlKey && !event.metaKey) {
    event.preventDefault();
    redo();
  }
});

const observer = new ResizeObserver(resize);
observer.observe(canvas);
refresh();
resize();
