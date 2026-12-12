export const FIELD = { left: -26.65, right: 26.65, back: -13, front: 31 };
export const PALMS_WHEEL_COVERAGE_VERSION = 12;
export const SPECIAL_WHEEL_COVERAGE_VERSION = 13;
export const RIP_WHEEL_COVERAGE_VERSION = 14;
export const EDGE_TIGHT_END_COVERAGE_VERSION = 15;
export const GREEN_DOG_CHECK_COVERAGE_VERSION = 16;
export const MAN_OBSERVATION_VERSION = 17;
export const HOOK_EXCHANGE_VERSION = 18;
export const COVERAGE_VERSION = HOOK_EXCHANGE_VERSION;
// Requires resolved, synthetic ordinary-man profiles on the replay.
export const EXPERIMENTAL_MAN_VERSION = 19;
export const SPILL_SUPPORT_RUN_FIT_VERSION = 5;
export const OPTION_EXCHANGE_RUN_FIT_VERSION = 6;
export const JET_MOTION_RUN_FIT_VERSION = 7;
export const TWO_TE_RUN_FIT_VERSION = 8;
export const RUN_PURSUIT_VERSION = 9;
export const FORCE_RECOVERY_RUN_FIT_VERSION = 10;
export const PERIMETER_SUPPORT_RUN_FIT_VERSION = 11;
export const RUN_FIT_VERSION = PERIMETER_SUPPORT_RUN_FIT_VERSION;
// Only explicit pins may opt in. Stock snaps and unpinned practice keep v11.
export const EXPERIMENTAL_PURSUIT_VERSION = 12;
export const LATE_PICKUP_BLOCKING_VERSION = 2;
export const FULL_SLIDE_BLOCKING_VERSION = 3;
export const DUO_BLOCKING_VERSION = 4;
export const COUNTER_BLOCKING_VERSION = 5;
export const DELAYED_RUN_FIT_BLOCKING_VERSION = 6;
export const TWIST_PICKUP_BLOCKING_VERSION = 7;
export const CHECK_RELEASE_BLOCKING_VERSION = 8;
export const BLOCKING_VERSION = CHECK_RELEASE_BLOCKING_VERSION;
export const RPO_PLAY_VERSION = 2;
export const HOT_READ_PLAY_VERSION = 3;
export const THIRD_DOWN_PLAY_VERSION = 4;
export const RPO_KEEP_PLAY_VERSION = 5;
export const GLANCE_RPO_PLAY_VERSION = 6;
export const PLAY_VERSION = GLANCE_RPO_PLAY_VERSION;
// Explicit replay pins only. Unpinned plays keep the hybrid policy.
export const STRICT_QB_PLAY_VERSION = 7;
export const OBSERVED_QB_PLAY_VERSION = 8;
export const MESH_PLAY_VERSION = 9; // Pinned strict-delivered QB + installed H Mesh choice.
export const HASHES = {
  left: { name: "Left hash", x: -3.0833 },
  middle: { name: "Middle", x: 0 },
  right: { name: "Right hash", x: 3.0833 }
};
export const HASH_PROFILES = {
  hs: { name: "High school", offset: 80 / 9 },
  nfl: { name: "NFL", offset: 3.0833 }
};
const stockReceiverSplits = {
  bunchLeft: ["X", "H", "Y"],
  bunchRight: ["Z", "H", "Y"],
  emptyBunchLeft: ["X", "RB", "Y"],
  emptyBunchRight: ["Z", "RB", "Y"],
  emptyLeft: ["X"],
  emptyRight: ["Z"]
};

function fixedSplit(player, formation) {
  // Preserve stock bunch splits and the wide side of stock Empty's trips spacing.
  return stockReceiverSplits[formation]?.includes(player.id) ? 15 : 9;
}

export function hashOffset(hash, profile) {
  const offset = HASH_PROFILES[profile]?.offset ?? HASH_PROFILES.nfl.offset;
  return hash === "left" ? -offset : hash === "right" ? offset : 0;
}

const bound = (value, min, max) => Math.max(min, Math.min(max, value));

export function gameSituation(play) {
  const ballOn = Number.isFinite(play.ballOn) ? bound(play.ballOn, .05, 99.95) : 30;
  const goal = 100 - ballOn;
  const ownGoal = -ballOn;
  return {
    ballOn, goal, ownGoal, down: bound(Number(play.down) || 1, 1, 4),
    toGo: bound(Number(play.toGo) || 10, .05, goal),
    hash: HASHES[play.hash] ? play.hash : "middle",
    hashProfile: play.hashProfile === "hs" ? "hs" : "nfl",
    front: Math.min(FIELD.front, goal + 9.9),
    back: Math.max(FIELD.back, ownGoal - 9.9)
  };
}

function yardText(value) {
  return value.toFixed(1).replace(/\.0$/, "");
}

export function fieldPosition(ballOn) {
  if (ballOn <= .049) return "Own goal line";
  if (ballOn >= 99.951) return "Opp goal line";
  if (Math.abs(ballOn - 50) < .049) return "50";
  return (ballOn < 50 ? "Own " : "Opp ") + yardText(ballOn < 50 ? ballOn : 100 - ballOn);
}

export function fieldSpotChoices(current) {
  const spots = Array.from({ length: 99 }, (_, index) => index + 1);
  if (!spots.includes(current)) spots.push(current);
  return spots.sort((a, b) => a - b).map(spot => [spot, fieldPosition(spot)]);
}

export function downAndDistance(situation) {
  const ordinals = ["", "1st", "2nd", "3rd", "4th"];
  const distance = situation.toGo >= situation.goal - .04 ? "goal"
    : situation.toGo < 1 ? "inches" : yardText(situation.toGo);
  return ordinals[situation.down] + " & " + distance;
}

export function shiftedPlayer(player, shift) {
  if (!shift) return player;
  const move = ([x, y]) => [bound(x + shift, FIELD.left + .45, FIELD.right - .45), y];
  return {
    ...player, x: move([player.x, player.y])[0], path: player.path.map(move),
    ...(player.blockPath ? { blockPath: player.blockPath.map(move) } : {})
  };
}

function remapPlayer(player, from, to, split) {
  if (from === to) return player;
  const map = x => {
    const offset = x - from;
    const direction = Math.sign(offset);
    const sideline = FIELD.right - .45;
    if (Math.abs(offset) <= split) return to + offset;
    const before = sideline - from * direction - split;
    const after = sideline - to * direction - split;
    return bound(to + direction * (split + (Math.abs(offset) - split) * (after / before)), -sideline, sideline);
  };
  const path = points => points.map(([x, y]) => [map(x), y]);
  return { ...player, x: map(player.x), path: path(player.path), ...(player.blockPath ? { blockPath: path(player.blockPath) } : {}) };
}

export function putPlayerOnHash(player, hash, profile, formation) {
  const offset = hashOffset(hash, profile);
  return profile === "hs" ? remapPlayer(player, 0, offset, fixedSplit(player, formation)) : shiftedPlayer(player, offset);
}

export function applyHash(play, hash, profile = play.hashProfile) {
  const before = gameSituation(play);
  const from = hashOffset(before.hash, before.hashProfile);
  const to = hashOffset(hash, profile);
  const move = (player, formation) => profile === "hs" || before.hashProfile === "hs"
    ? remapPlayer(player, from, to, fixedSplit(player, formation)) : shiftedPlayer(player, to - from);
  play.hash = Object.hasOwn(HASHES, hash) ? hash : "middle";
  if (profile === "hs") play.hashProfile = "hs";
  else delete play.hashProfile;
  const formation = play.customOffense ? undefined : play.formation;
  play.offense = play.offense.map(player => move(player, formation));
  play.defense = play.defense.map(player => move(player));
}

export function spotResult(result, relativeY, situation, canScore = true) {
  let score = null;
  if (canScore && relativeY >= situation.goal - .0001) score = "touchdown";
  if (canScore && relativeY <= situation.ownGoal) score = "safety";
  const cappedY = score === "touchdown" ? situation.goal : score === "safety" ? situation.ownGoal : relativeY;
  const spotY = Math.round(cappedY * 100) / 100;
  if (score === "touchdown") return { ...result, score, spotY, yards: Math.round(cappedY), kind: "offense", title: "Touchdown" + (result.scorer ? " · " + result.scorer : "") };
  if (score === "safety") return { ...result, score, spotY, yards: Math.round(cappedY), kind: "defense", title: "Safety" };
  return { ...result, spotY, yards: Math.round(cappedY) };
}

export function newDrive(play, { caller = "manual", seed = 0, scoutCalls = [] } = {}) {
  const { ballOn, down, toGo, hash, hashProfile } = gameSituation(play);
  return { start: { ballOn, down, toGo, hash, hashProfile }, status: "active", caller, seed, entries: [],
    ...(caller === "scout" ? { scoutCalls: structuredClone(scoutCalls) } : {}) };
}

export function nextDown(play, result) {
  const state = gameSituation(play);
  const yards = result.spotY ?? result.yards;
  const newBall = bound(Math.round((state.ballOn + yards) * 100) / 100, .05, 99.95);

  if (result.score === "touchdown") return { status: "Touchdown", ballOn: 100, down: state.down, toGo: 0 };
  if (result.score === "safety") return { status: "Safety", ballOn: 0, down: state.down, toGo: 0 };
  if (result.code === "interception") {
    const turnover = result.interceptSpot;
    const endSpot = turnover === undefined ? state.ballOn : bound(state.ballOn + turnover, 0, 100);
    return { status: result.score === "pickSix" ? "Pick-six" : "Interception", ballOn: endSpot, down: state.down, toGo: 0 };
  }

  if (yards >= state.toGo - .005) {
    return { status: "active", ballOn: newBall, down: 1, toGo: Math.min(10, 100 - newBall) };
  }
  if (state.down === 4) return { status: "Turnover on downs", ballOn: newBall, down: 4, toGo: 0 };
  return { status: "active", ballOn: newBall, down: state.down + 1, toGo: Math.max(.05, Math.round((state.toGo - yards) * 100) / 100) };
}

export function driveReplayOptions(entry) {
  return {
    ...(entry.manProfiles !== undefined ? { manProfiles: structuredClone(entry.manProfiles) } : {}),
    seed: entry.seed, legacyCoverage: !entry.coverageRules, coverageVersion: entry.coverageVersion ?? 1,
    legacyRun: !entry.runFitRules, legacyRunTiming: !entry.runTimingRules, runFitVersion: entry.runFitVersion ?? 1,
    blockingVersion: entry.blockingVersion ?? 0, playVersion: entry.playVersion ?? 0
  };
}

export function applyDriveSnap(drive, play, result, seedOrReplay) {
  if (!drive || drive.status !== "active") return null;
  const state = gameSituation(play);
  const next = nextDown(play, result);
  const replay = typeof seedOrReplay === "number" ? { seed: seedOrReplay } : seedOrReplay;
  const entry = {
    ballOn: state.ballOn, down: state.down, toGo: state.toGo,
    offense: play.offenseCall, defense: play.defenseCall, result: result.title, yards: result.yards,
    spotY: result.spotY ?? result.yards, end: next.ballOn, converted: next.status === "active" && next.down === 1,
    ...(Number.isInteger(replay?.seed) ? {
      setup: structuredClone(play), seed: replay.seed,
      ...(replay.manProfiles !== undefined ? { manProfiles: structuredClone(replay.manProfiles) } : {}),
      coverageRules: !replay.legacyCoverage, coverageVersion: replay.coverageVersion ?? COVERAGE_VERSION,
      runFitRules: !replay.legacyRun, runTimingRules: !replay.legacyRunTiming, runFitVersion: replay.runFitVersion ?? RUN_FIT_VERSION,
      blockingVersion: replay.blockingVersion ?? BLOCKING_VERSION, playVersion: replay.playVersion ?? PLAY_VERSION
    } : {})
  };
  return {
    drive: { ...drive, status: next.status, entries: [...drive.entries, entry], end: next.ballOn },
    next
  };
}

export function formationIssue(offense) {
  const onLine = offense.filter(p => p.y >= -.71).sort((a, b) => a.x - b.x);
  if (onLine.length < 7) return onLine.length + " on the line. Set at least seven.";
  const ends = [onLine[0], onLine.at(-1)];
  const covered = onLine.slice(1, -1).filter(p => p.role !== "line");
  if (ends.some(p => p.role === "line")) return "Put an eligible receiver at each end of the line.";
  if (covered.length) return "Covered on the line · " + covered.map(p => p.label).join(", ") + ".";
  const loose = offense.filter(p => p.y < -.71 && p.y > -.99);
  if (loose.length) return "Set these players fully back or on the line · " + loose.map(p => p.label).join(", ") + ".";
  return "";
}

export function gainsNeeded(play) {
  const { down, toGo } = gameSituation(play);
  return toGo * (down === 1 ? .4 : down === 2 ? .6 : 1);
}

export function playSucceeded(result, play) {
  return result.score === "touchdown" || result.code !== "interception" && (result.spotY ?? result.yards) >= gainsNeeded(play) - .005;
}
