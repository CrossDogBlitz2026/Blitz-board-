import { readEdgeLibrary } from "./edge-profile.js?rev=87";
import { readManProfiles } from "./man-profile.js?rev=87";
import { readCallLibrary } from "./call-library.js?rev=87";
import { readGamePlans } from "./game-plan.js?rev=87";
import { readPracticeLibrary, validPracticePlay } from "./practice.js?rev=87";
import { SERIES_CALLERS } from "./series.js?rev=87";
import { BLOCKING_VERSION, COVERAGE_VERSION, HASHES, HASH_PROFILES, OBSERVED_QB_PLAY_VERSION, EXPERIMENTAL_PURSUIT_VERSION } from "./situation.js?rev=87";

const format = "blitz-board-backup";
export const BACKUP_FILE_LIMIT = 32_000_000;
const text = value => typeof value === "string" && value.trim().length > 0;
const inRange = (value, min, max) => Number.isFinite(value) && value >= min && value <= max;
const isSeed = value => Number.isInteger(value) && inRange(value, 0, 0xffffffff);
const optionalKey = (dictionary, value) => value == null || typeof value === "string" && Object.hasOwn(dictionary, value);
const optionalFlag = value => value == null || typeof value === "boolean";
const optionalVersion = (value, max) => value == null || Number.isInteger(value) && inRange(value, 0, max);

function validSituation(state, allowDefaults = false) {
  if (!state) return false;
  const { ballOn, down, toGo, hash, hashProfile } = state;
  const omitted = value => allowDefaults && value == null;
  return (omitted(ballOn) || inRange(ballOn, .05, 99.95))
    && (omitted(down) || Number.isInteger(down) && inRange(down, 1, 4))
    && (omitted(toGo) || inRange(toGo, .05, 100))
    && optionalKey(HASHES, hash) && optionalKey(HASH_PROFILES, hashProfile);
}

function validSetup(setup) {
  return validPracticePlay(setup) && validSituation(setup, true);
}

function validDriveSnap(snap) {
  if (!validSituation(snap) || !text(snap.offense) || !text(snap.defense) || !text(snap.result)
      || !inRange(snap.yards, -100, 100) || snap.spotY != null && !inRange(snap.spotY, -100, 100)
      || snap.end != null && !inRange(snap.end, 0, 100) || !optionalFlag(snap.converted)) return false;
  if (snap.setup == null) return snap.manProfiles === undefined && optionalVersion(snap.coverageVersion, COVERAGE_VERSION)
    && (snap.seed == null || isSeed(snap.seed));
  // Older snaps rely on driveReplayOptions for the default versions and legacy flags.
  return validSetup(snap.setup) && isSeed(snap.seed)
    && (snap.manProfiles === undefined ? optionalVersion(snap.coverageVersion, COVERAGE_VERSION)
      : readManProfiles(snap.setup, snap.manProfiles, snap.coverageVersion, !snap.coverageRules))
    && optionalFlag(snap.coverageRules)
    && optionalVersion(snap.runFitVersion, EXPERIMENTAL_PURSUIT_VERSION) && optionalFlag(snap.runFitRules) && optionalFlag(snap.runTimingRules)
    && optionalVersion(snap.blockingVersion, BLOCKING_VERSION) && optionalVersion(snap.playVersion, OBSERVED_QB_PLAY_VERSION);
}

function validDrive(drive) {
  if (!drive || !validSituation(drive.start) || !text(drive.status) || !Array.isArray(drive.entries)
      || !optionalKey(SERIES_CALLERS, drive.caller) || drive.seed != null && !isSeed(drive.seed)
      || drive.end != null && !inRange(drive.end, 0, 100) || !drive.entries.every(validDriveSnap)) return false;
  const calls = drive.scoutCalls;
  if (drive.caller === "scout" && (!Array.isArray(calls) || !calls.length || !drive.seed)) return false;
  return calls == null || Array.isArray(calls) && calls.every(call =>
    call?.kind === "offense" && text(call.id) && text(call.name) && validSetup(call.play));
}

function validWorkspace(workspace) {
  return workspace && validSetup(workspace.draft) && [0, .5, 1].includes(workspace.grid)
    && (workspace.drive === null || validDrive(workspace.drive));
}

export function serializePlaybookBackup({ calls, scripts, plans, edgeProfiles }, workspace) {
  const backup = { format, version: workspace === undefined ? 1 : 2, calls, scripts, plans };
  if (edgeProfiles?.length) backup.edgeProfiles = edgeProfiles;
  if (workspace !== undefined) backup.workspace = workspace;
  return JSON.stringify(backup);
}

export function mergePlaybookBackup(raw, current) {
  if (raw?.format !== format || ![1, 2].includes(raw.version) || ![raw.calls, raw.scripts, raw.plans].every(Array.isArray)) return null;
  if (raw.version === 2 && !validWorkspace(raw.workspace)) return null;
  const calls = readCallLibrary(raw.calls).filter(entry => validPracticePlay(entry.play));
  const scripts = readPracticeLibrary(raw.scripts);
  const plans = readGamePlans(raw.plans);
  if (calls.length !== raw.calls.length || scripts.length !== raw.scripts.length || plans.length !== raw.plans.length
      || plans.some((plan, index) => plan.looks.length !== raw.plans[index].looks.length)) return null;

  const additions = {};
  const merge = (kind, incoming) => {
    const saved = current[kind] ?? [];
    const ids = new Set(saved.map(item => item.id));
    const missing = [];
    for (const item of incoming) {
      if (ids.has(item.id)) continue;
      ids.add(item.id);
      missing.push(item);
    }
    additions[kind] = missing.length;
    return [...saved, ...missing];
  };
  const library = { calls: merge("calls", calls), scripts: merge("scripts", scripts), plans: merge("plans", plans) };
  if (Object.hasOwn(raw, "edgeProfiles") || current.edgeProfiles?.length) {
    const incoming = readEdgeLibrary(Object.hasOwn(raw, "edgeProfiles") ? raw.edgeProfiles : []);
    if (!incoming) return null;
    library.edgeProfiles = readEdgeLibrary(merge("edgeProfiles", incoming));
    if (!library.edgeProfiles) return null;
  }
  const added = Object.values(additions).reduce((sum, n) => sum + n, 0);
  return { library, added, additions, ...(raw.version === 2 ? { workspace: raw.workspace } : {}) };
}

export class BackupRollbackError extends Error {
  constructor() {
    super("The browser interrupted the restore and blocked part of the recovery.");
  }
}

export function restoreLibraryStorage(storage, updates) {
  const applied = [];
  try {
    const pending = updates.map(([key, value, previous = storage.getItem(key)]) => ({ key, previous, value: JSON.stringify(value) }));
    for (const change of pending) {
      const { key, previous, value } = change;
      if (value === previous) continue;
      if (storage.getItem(key) !== previous) throw new Error("Workspace changed during restore.");
      storage.setItem(key, value);
      applied.push(change);
    }
    return true;
  } catch {
    let recovered = true;
    for (const { key, previous, value } of applied.reverse()) {
      try {
        if (storage.getItem(key) !== value) continue;
        if (previous === null) storage.removeItem(key);
        else storage.setItem(key, previous);
      } catch {
        recovered = false;
      }
    }
    if (!recovered) throw new BackupRollbackError();
    return false;
  }
}
