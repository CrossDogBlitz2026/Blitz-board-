export const FIELD = { left: -26.65, right: 26.65, back: -13, front: 31 };
export const HASHES = {
  left: { name: "Left hash", x: -3.0833 },
  middle: { name: "Middle", x: 0 },
  right: { name: "Right hash", x: 3.0833 }
};

const bound = (value, min, max) => Math.max(min, Math.min(max, value));

export function gameSituation(play) {
  const ballOn = Number.isFinite(play.ballOn) ? bound(play.ballOn, .05, 99.95) : 30;
  const goal = 100 - ballOn;
  const ownGoal = -ballOn;
  return {
    ballOn, goal, ownGoal, down: bound(Number(play.down) || 1, 1, 4),
    toGo: bound(Number(play.toGo) || 10, .05, goal),
    hash: HASHES[play.hash] ? play.hash : "middle",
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

export function applyHash(play, hash) {
  const before = gameSituation(play).hash;
  const shift = HASHES[hash].x - HASHES[before].x;
  play.hash = hash;
  play.offense = play.offense.map(player => shiftedPlayer(player, shift));
  play.defense = play.defense.map(player => shiftedPlayer(player, shift));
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

export function newDrive(play, { caller = "manual", seed = 0 } = {}) {
  const { ballOn, down, toGo, hash } = gameSituation(play);
  return { start: { ballOn, down, toGo, hash }, status: "active", caller, seed, entries: [] };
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

export function applyDriveSnap(drive, play, result, seed) {
  if (!drive || drive.status !== "active") return null;
  const state = gameSituation(play);
  const next = nextDown(play, result);
  const entry = {
    ballOn: state.ballOn, down: state.down, toGo: state.toGo,
    offense: play.offenseCall, defense: play.defenseCall, result: result.title, yards: result.yards,
    spotY: result.spotY ?? result.yards, end: next.ballOn, converted: next.status === "active" && next.down === 1,
    ...(Number.isInteger(seed) ? { setup: structuredClone(play), seed, coverageRules: true, runFitRules: true, runTimingRules: true } : {})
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
