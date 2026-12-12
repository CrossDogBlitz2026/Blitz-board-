import { validEdgeSetup } from "./edge-profile.js?rev=87";
import { readManProfiles } from "./man-profile.js?rev=87";
import { OFFENSIVE_CALLS, DEFENSIVE_CALLS, GAPS, ZONES, PROTECTIONS, PERSONNEL, FORMATIONS,
  QB_RESPONSES, createPlay, changePersonnel } from "./simulation.js?rev=87";
import { HASHES, HASH_PROFILES, BLOCKING_VERSION, COVERAGE_VERSION, EXPERIMENTAL_PURSUIT_VERSION, RUN_FIT_VERSION, PLAY_VERSION, OBSERVED_QB_PLAY_VERSION, applyHash, gameSituation } from "./situation.js?rev=87";
import { MOTION_SPOTS } from "./motion.js?rev=87";
import { RUN_EDGES, RUN_FRONTS } from "./run-fits.js?rev=87";
import { callName } from "./call-library.js?rev=87";
import { RUN_BLOCK_TYPES } from "./run-action.js?rev=87";
import { RUN_COMBO_RULES } from "./run-blocking.js?rev=87";
import { PASS_HELP_RULES } from "./protection.js?rev=87";
import { DEFENDER_TYPES, DEFENSE_PACKAGES, setDefensePackage } from "./defense-personnel.js?rev=26";
import { CHIP_TIMINGS, PRESS_TECHNIQUES } from "./snap-contact.js?rev=87";
export { matchupName } from "./call-library.js?rev=87";

export const PRACTICE_LIMIT = 64;
export const PRACTICE_FILE_LIMIT = 6_000_000;
const PACK_FORMAT = "blitz-board-practice";
const ATTACK = ["X", "H", "LT", "LG", "C", "RG", "RT", "Y", "Z", "QB", "RB"];
const DEFEND = ["LE", "NT", "DT", "RE", "WILL", "MIKE", "NCB", "LCB", "RCB", "FS", "SS"];

const newID = () => crypto.randomUUID();

function text(value, limit) {
  return typeof value === "string" ? value.trim().slice(0, limit) : "";
}

export function makeScript(name) {
  return { id: newID(), name: text(name, 70) || "New practice script", hashProfile: "hs", reps: [] };
}

export function duplicatePracticeRep(rep) {
  return { ...structuredClone(rep), id: newID() };
}

export function duplicatePracticeScript(script, name) {
  return { ...makeScript(name), hashProfile: script.hashProfile, reps: script.reps.map(duplicatePracticeRep) };
}

export function practiceReplay(seed = 0) {
  return { seed, coverageVersion: COVERAGE_VERSION, runFitVersion: RUN_FIT_VERSION, blockingVersion: BLOCKING_VERSION, playVersion: PLAY_VERSION };
}

export function makePracticeRep(play, name = callName(play, "offense"), cue = "", replay = null) {
  const { ballOn, down, toGo, hash } = gameSituation(play);
  return { id: newID(), title: text(name, 70) || callName(play, "offense"),
    cue: text(cue, 240), ballOn, down, toGo, hash, play: structuredClone(play), ...(replay ? { replay: structuredClone(replay) } : {}) };
}

export function setupPracticeRep(script, rep) {
  if (!rep.play) return null;
  const play = structuredClone(rep.play);
  if (rep.replay) return play;
  applyHash(play, rep.hash, script.hashProfile);
  Object.assign(play, { ballOn: rep.ballOn, down: rep.down, toGo: rep.toGo });
  return play;
}

export function changePracticeRep(rep, edits) {
  const next = { ...rep, ...edits };
  if (["play", "ballOn", "down", "toGo", "hash"].some(key => next[key] !== rep[key])) delete next.replay;
  return next;
}

export function linkPracticeRep(rep, play) {
  if (!validPracticePlay(play)) return null;
  const defaults = gameSituation(play);
  const ballOn = rep.ballOn ?? defaults.ballOn;
  const linked = changePracticeRep(rep, {
    play: structuredClone(play), ballOn, down: rep.down ?? defaults.down,
    toGo: rep.toGo ?? Math.min(defaults.toGo, 100 - ballOn), hash: rep.hash ?? defaults.hash
  });
  return validPracticeSituation(linked) ? linked : null;
}

export function demoInstall() {
  const script = makeScript("Coach demo · One practice install");
  for (const [personnel, name] of [["even43", "Duo vs. 4–3 Over"], ["odd34", "Duo vs. 3–4 Odd"]]) {
    const play = createPlay("duo", "cover3");
    setDefensePackage(play, personnel);
    applyHash(play, "middle", "hs");
    script.reps.push(makePracticeRep(play, name, personnel === "even43"
      ? "Identify the down defender before the snap. Track the double and watch where the linebacker fits."
      : "Check the nose and both inside backers. Show who takes over the double and which blocker climbs.", practiceReplay()));
  }
  const pressure = createPlay("verts", "zero");
  applyHash(pressure, "middle", "hs");
  Object.assign(pressure, { ballOn: 49, down: 4, toGo: 10 });
  script.reps.push(makePracticeRep(pressure, "Fourth-and-10 vs. Cover 0",
    "When pressure forces the ball out, identify the available throw that can make the sticks.", practiceReplay(922480359)));
  return script;
}

export function exampleScript() {
  const script = makeScript("Situational team period");
  const examples = [
    ["inside", "quarters", "doubles", 30, 1, 10, "left", "Press the frontside A gap. Bend back if the linebacker overflows."],
    ["counter", "cover3", "tight", 48, 2, 5, "right", "Guard kicks out. Tackle wraps. The back stays behind both pullers."],
    ["stick", "cover2", "tripsRight", 83, 3, 4, "right", "QB keys the flat defender. Stick runner settles at the sticks."],
    ["flood", "ripLiz", "tripsLeft", 11, 3, 8, "left", "Defensive backs pass off the routes. Keep leverage at the first-down line."],
    ["power", "overload", "tight", 97, 4, 2, "middle", "Set the edge, then fit inside the force. The back presses the gap behind the guard."]
  ];
  for (const [offense, defense, formation, ballOn, down, toGo, hash, cue] of examples) {
    const play = createPlay(offense, defense);
    changePersonnel(play, "11", formation);
    Object.assign(play, { ballOn, down, toGo });
    applyHash(play, hash, "hs");
    script.reps.push(makePracticeRep(play, undefined, cue));
  }
  return script;
}

const validNumber = (value, low, high) => Number.isFinite(value) && value >= low && value <= high;
const known = (choices, value) => typeof value === "string" && Object.hasOwn(choices, value);
const optional = (choices, value) => value == null || known(choices, value);

function validPracticeSituation(rep, partial = false) {
  const canOmit = value => partial && value === null;
  return (canOmit(rep.ballOn) || validNumber(rep.ballOn, .05, 99.95))
    && (canOmit(rep.down) || Number.isInteger(rep.down) && rep.down >= 1 && rep.down <= 4)
    && (canOmit(rep.toGo) || validNumber(rep.toGo, .05, 100 - (rep.ballOn ?? .05) + .001))
    && (canOmit(rep.hash) || known(HASHES, rep.hash));
}

function cleanDetails(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const details = {};
  for (const key of ["period", "formation", "opponent", "wristband"]) {
    if (!Object.hasOwn(raw, key)) continue;
    if (typeof raw[key] !== "string" || raw[key].trim().length > 70) return null;
    if (raw[key].trim()) details[key] = raw[key].trim();
  }
  if (Object.hasOwn(raw, "repetitions")) {
    if (!Number.isSafeInteger(raw.repetitions) || raw.repetitions < 1) return null;
    details.repetitions = raw.repetitions;
  }
  return details;
}

function validPath(path) {
  return Array.isArray(path) && path.length <= 512 && path.every(point => Array.isArray(point) && point.length === 2
    && validNumber(point[0], -35, 35) && validNumber(point[1], -25, 45));
}

function validSide(roster, ids, defense) {
  if (!Array.isArray(roster) || roster.length !== ids.length || new Set(roster.map(player => player?.id)).size !== ids.length) return false;
  return roster.every(player => {
    if (!player || !ids.includes(player.id) || !validNumber(player.x, -27, 27) || !validNumber(player.y, -17, 33)
        || !validNumber(player.speed, 1, 15) || !text(player.name, 90) || !text(player.label, 14)
        || !validPath(player.path) || player.blockPath != null && !validPath(player.blockPath)) return false;
    if (!defense) return ["receiver", "line", "qb", "back"].includes(player.role) && ["route", "block"].includes(player.kind)
      && optional(RUN_BLOCK_TYPES, player.runBlock)
      && (player.chipTarget == null || player.chipTarget === "auto" || DEFEND.includes(player.chipTarget))
      && (player.chipTime == null || CHIP_TIMINGS.some(([seconds]) => seconds === player.chipTime));
    if (!["front", "linebacker", "corner", "safety"].includes(player.role) || !["zone", "man", "blitz", "spy"].includes(player.kind)) return false;
    if (player.kind === "man" && !ATTACK.includes(player.target)) return false;
    return optional(GAPS, player.gap) && optional(ZONES, player.zone) && optional(PRESS_TECHNIQUES, player.pressTechnique)
      && (player.greenDog == null || typeof player.greenDog === "boolean")
      && (player.chuckTarget == null || ["auto", "Y", "H"].includes(player.chuckTarget))
      && optional(DEFENDER_TYPES, player.defenderType) && optional(DEFENDER_TYPES, player.baseDefenderType);
  });
}

export function validPracticePlay(play) {
  const motion = play?.motion;
  const labels = [play?.offenseLabel, play?.defenseLabel];
  const progression = play?.qbProgression;
  return Boolean(play && known(OFFENSIVE_CALLS, play.offenseCall) && known(DEFENSIVE_CALLS, play.defenseCall)
    && optional(HASHES, play.hash) && optional(HASH_PROFILES, play.hashProfile)
    && optional(PROTECTIONS, play.protection) && optional(PERSONNEL, play.personnel) && optional(FORMATIONS, play.formation)
    && optional(QB_RESPONSES, play.qbResponse) && validEdgeSetup(play) && optional(RUN_EDGES, play.runEdge) && optional(RUN_FRONTS, play.runFront)
    && optional(DEFENSE_PACKAGES, play.defensePackage)
    && optional(RUN_COMBO_RULES, play.runComboRule) && optional(PASS_HELP_RULES, play.passHelp)
    && (play.runComboTag == null || typeof play.runComboTag === "string" && /^[A-Z]{1,2}:[A-Z]{1,2}:[A-Z]{2,4}$/.test(play.runComboTag))
    && labels.every(label => label == null || typeof label.name === "string" && typeof label.id === "string")
    && (progression == null || Array.isArray(progression) && progression.length <= 5
      && new Set(progression).size === progression.length && progression.every(id => ["X", "H", "Y", "Z", "RB"].includes(id)))
    && (!motion || typeof motion === "object" && (!motion.player || ATTACK.includes(motion.player)) && optional(MOTION_SPOTS, motion.spot))
    && validSide(play.offense, ATTACK, false) && validSide(play.defense, DEFEND, true));
}

export function readReplay(replay, play) {
  if (!replay || typeof replay !== "object") return null;
  const { seed, coverageVersion, runFitVersion, blockingVersion, playVersion, legacyCoverage, legacyRun, legacyRunTiming } = replay;
  const version = (value, current) => Number.isInteger(value) && value >= 0 && value <= current;
  const manProfiles = readManProfiles(play, replay.manProfiles, coverageVersion, legacyCoverage);
  if (!manProfiles && replay.manProfiles !== undefined) return null;
  const valid = Number.isInteger(seed) && seed >= 0 && seed <= 0xffffffff
    && (manProfiles || version(coverageVersion, COVERAGE_VERSION)) && version(runFitVersion, EXPERIMENTAL_PURSUIT_VERSION)
    && version(blockingVersion, BLOCKING_VERSION) && version(playVersion, OBSERVED_QB_PLAY_VERSION)
    && [legacyCoverage, legacyRun, legacyRunTiming].every(flag => flag === undefined || typeof flag === "boolean");
  return valid ? { ...(manProfiles ? { manProfiles } : {}), seed, coverageVersion, runFitVersion, blockingVersion, playVersion, legacyCoverage, legacyRun, legacyRunTiming } : null;
}

function cleanScript(raw, file) {
  if (!raw || !text(raw.name, 70) || !known(HASH_PROFILES, raw.hashProfile)
      || !Array.isArray(raw.reps) || raw.reps.length > PRACTICE_LIMIT) return null;
  const reps = [];
  const ids = new Set();
  for (const rep of raw.reps) {
    if (!rep || !text(rep.title, 70) || !validPracticeSituation(rep, rep.play === null)
        || rep.play !== null && !validPracticePlay(rep.play)) return null;
    const details = rep.details == null ? null : cleanDetails(rep.details);
    if (rep.details != null && !details) return null;
    let replay = null;
    if (rep.replay != null) {
      if (!rep.play) return null;
      const state = gameSituation(rep.play);
      replay = readReplay(rep.replay, rep.play);
      if (!replay || state.ballOn !== rep.ballOn || state.down !== rep.down || state.toGo !== rep.toGo || state.hash !== rep.hash) return null;
    }
    const id = file ? newID() : text(rep.id, 72);
    if (!id || ids.has(id)) return null;
    ids.add(id);
    reps.push({ id, title: text(rep.title, 70), cue: text(rep.cue, 240), ballOn: rep.ballOn,
      down: rep.down, toGo: rep.toGo, hash: rep.hash, play: rep.play, ...(replay ? { replay } : {}),
      ...(details && Object.keys(details).length ? { details } : {}) });
  }
  const id = file ? newID() : text(raw.id, 72);
  return id ? { id, name: text(raw.name, 70), hashProfile: raw.hashProfile, reps } : null;
}

export function readPracticeLibrary(raw) {
  return Array.isArray(raw) ? raw.map(item => cleanScript(item, false)).filter(Boolean) : [];
}

export function serializePractice(script) {
  const version = script.reps.some(rep => rep.play === null || rep.details) ? 2 : 1;
  return JSON.stringify({ format: PACK_FORMAT, version, script });
}

export function importPractice(raw) {
  if (raw?.format !== PACK_FORMAT || ![1, 2].includes(raw.version)) return null;
  return cleanScript(raw.script, true);
}
