import { OFFENSIVE_CALLS, callFitsPersonnel, makeOffense, simulate } from "./simulation.js?rev=9";
import { repRoll } from "./rep-stats.js";
import { applyDriveSnap, gameSituation } from "./situation.js?rev=9";

export const SERIES_CALLERS = {
  manual: "Call each play myself",
  balanced: "Random · situational mix",
  pass: "Random · pass leaning",
  run: "Random · run leaning"
};

function passShare({ down, toGo, goal }, caller) {
  const row = [
    [],
    [.47, .54, .64],
    [.46, .62, .76],
    [.44, .72, .87],
    [.43, .73, .89]
  ][down];
  const distance = toGo <= 2 ? 0 : toGo <= 6 ? 1 : 2;
  const lean = caller === "pass" ? .21 : caller === "run" ? -.21 : 0;
  return Math.min(.96, Math.max(.12, row[distance] + lean - (goal <= 2 ? .07 : 0)));
}

function conceptWeight(id, call, state, recent) {
  const { down, toGo, goal, ballOn } = state;
  let weight = recent.at(-1) === id ? .05 : recent.at(-2) === id ? .40 : 1;
  if (call.group === "shot") weight *= goal < 10 ? .095 : goal < 18 ? .38 : down >= 3 && toGo >= 8 ? 1.34 : .76;
  if (call.group === "quick") weight *= goal < 12 || ballOn < 8 ? 1.62 : 1.05;
  if (call.group === "action") weight *= down >= 3 && toGo > 5 ? .34 : down <= 2 && toGo <= 6 ? 1.38 : .91;
  if (call.group === "screen") weight *= goal <= 5 ? .44 : down >= 2 && toGo >= 9 ? 1.52 : .73;
  if (id === "spot" || id === "whip") weight *= goal <= 12 ? 1.9 : id === "spot" ? .30 : .87;
  if (call.type === "run" && toGo <= 2) {
    if (["inside", "duo", "power", "qbPower", "trap"].includes(id)) weight *= 1.55;
    if (["rbDraw", "qbDraw", "toss"].includes(id)) weight *= .51;
  }
  return weight;
}

export function randomOffensiveCall(play, caller, recent, seed) {
  const state = gameSituation(play);
  const available = Object.entries(OFFENSIVE_CALLS).filter(([id, call]) =>
    call.group !== "custom" && callFitsPersonnel(id, play.personnel));
  const pass = repRoll(seed, "run or pass") < passShare(state, caller);
  const preferred = available.filter(([, call]) => call.type === (pass ? "pass" : "run"));
  const pool = preferred.length ? preferred : available;
  const weighted = pool.map(([id, call]) => ({ id, weight: conceptWeight(id, call, state, recent) }));
  let draw = repRoll(seed, "offensive concept") * weighted.reduce((sum, option) => sum + option.weight, 0);
  for (const option of weighted) {
    draw -= option.weight;
    if (draw < 0) return option.id;
  }
  return weighted.at(-1).id;
}

export function nextSeriesSnap(editor, drive, { recordFrames = false } = {}) {
  if (drive.status !== "active" || !drive.seed || drive.caller === "manual") return null;
  const seed = (drive.seed + Math.imul(drive.entries.length + 1, 0x9e3779b1)) >>> 0 || 1;
  const recent = drive.entries.slice(-2).map(entry => entry.offense);
  const offenseCall = randomOffensiveCall(editor, drive.caller, recent, seed);
  const setup = {
    ...editor, offenseCall, customOffense: false, qbRead: "auto", motion: null, runTempo: undefined,
    offense: makeOffense(offenseCall, editor.personnel, editor.formation, editor.hash, editor.hashProfile)
  };
  const rep = simulate(setup, { seed, recordFrames });
  const advance = applyDriveSnap(drive, setup, rep.result, seed);
  const { status, ballOn, down, toGo } = advance.next;
  const nextEditor = status === "active" ? { ...editor, ballOn, down, toGo } : editor;
  return { ...advance, editor: nextEditor, setup, rep };
}
