import { installName } from "./formation-library.js?rev=61";
import { DEFENSIVE_CALLS, OFFENSIVE_CALLS, createPlay, stockDefense, simulate } from "./simulation.js?rev=61";
import { QUICK_PRESSURE_TIME, dropbackPressure } from "./rep-stats.js?rev=23";
import { bookMatchup, callName } from "./call-library.js?rev=61";
import { applyHash, playSucceeded } from "./situation.js?rev=61";
import { csvRows, csvKey, csvHash, csvSpot } from "./csv.js?rev=29";

export const LOOK_LIMIT = 120;
export const TEST_LIMIT = 16;
export const LOOK_REPS = 12;
export const CHART_LIMIT = 240_000;
export const DOWN_DISTANCE = [
  ["first", "1st down", 1, 0, Infinity],
  ["secondShort", "2nd & short", 2, 0, 3],
  ["secondMedium", "2nd & medium", 2, 3, 6],
  ["secondLong", "2nd & long", 2, 6, Infinity],
  ["thirdShort", "3rd & short", 3, 0, 3],
  ["thirdMedium", "3rd & medium", 3, 3, 6],
  ["thirdLong", "3rd & long", 3, 6, Infinity],
  ["fourth", "4th down", 4, 0, Infinity]
];
export const SCOUT_SCOPES = {
  all: "All looks",
  early: "1st and 2nd down",
  money: "3rd and 4th down",
  red: "Red zone",
  backed: "Backed up",
  runs: "Designed runs",
  passes: "Pass calls",
  ...Object.fromEntries(DOWN_DISTANCE.map(([id, name]) => [id, name]))
};

function label(value, limit = 70) {
  return typeof value === "string" ? value.trim().slice(0, limit) : "";
}

export function gamePlan(name = "New game plan", source = "film") {
  return { id: crypto.randomUUID(), name, source, hashProfile: "hs", baseline: "board", alternate: "stock:cover3", scope: "all", looks: [] };
}

export function readGamePlans(raw) {
  if (!Array.isArray(raw)) return [];
  return raw.filter(plan => plan && label(plan.id) && label(plan.name) && Array.isArray(plan.looks))
    .map(plan => ({
      ...plan, name: label(plan.name), source: plan.source === "example" ? "example" : "film",
      hashProfile: plan.hashProfile === "nfl" ? "nfl" : "hs",
      baseline: label(plan.baseline, 160) || "board", alternate: label(plan.alternate, 160) || "stock:cover3",
      scope: Object.hasOwn(SCOUT_SCOPES, plan.scope) ? plan.scope : "all",
      looks: plan.looks.filter(look => look && label(look.id) && label(look.offense, 160) && label(look.name)
        && ["run", "pass"].includes(look.type) && knownSituation(look) && validSnaps(look.snaps)).slice(0, LOOK_LIMIT)
    }));
}

export function planChoices(board, entries) {
  const make = (side, builtIns) => [
    ...entries.filter(entry => entry.kind === side).map(entry => ({
      key: "book:" + entry.id, name: entry.name, type: side === "offense" ? OFFENSIVE_CALLS[entry.play.offenseCall].type : "",
      entry, group: "Saved calls"
    })),
    ...Object.entries(builtIns).filter(([id]) => id !== "blank").map(([id, call]) => ({
      key: "stock:" + id, name: call.name, type: call.type, id,
      group: installName(side, side === "offense" ? call.formation : call.install) || "General concepts"
    }))
  ];
  return {
    offenses: make("offense", OFFENSIVE_CALLS),
    defenses: [{ key: "board", name: callName(board, "defense") + " · on board" }, ...make("defense", DEFENSIVE_CALLS)]
  };
}

function validSnaps(n) {
  return Number.isInteger(n) && n >= 1 && n <= 10000;
}

function knownSituation({ down, toGo, ballOn, hash }) {
  return Number.isInteger(down) && down >= 1 && down <= 4
    && Number.isFinite(ballOn) && ballOn >= .05 && ballOn <= 99.95
    && Number.isFinite(toGo) && toGo >= .05 && toGo <= 100 - ballOn + .0001
    && ["left", "middle", "right"].includes(hash);
}

export function scoutLook(choice, fields, id = crypto.randomUUID()) {
  const { down, toGo, ballOn, hash, snaps } = fields;
  const look = { id, offense: choice?.key, name: choice?.name, type: choice?.type,
    down: Number(down), toGo: Number(toGo), ballOn: Number(ballOn), hash, snaps: Number(snaps) };
  if (!choice?.type) throw new Error("Choose a saved or built-in offensive call.");
  if (!knownSituation(look)) throw new Error("Use downs 1–4, a ball spot between the goal lines, and a distance that fits before the goal line.");
  if (!validSnaps(look.snaps)) throw new Error("Enter a whole-number snap count from 1 to 10,000.");
  return look;
}

const lookKey = look => [look.offense, look.down, look.toGo, look.ballOn, look.hash].join("|");

export function unavailableScoutCalls(looks, offenses) {
  const types = new Map(offenses.map(choice => [choice.key, choice.type]));
  const calls = new Map();
  for (const look of looks) {
    if (types.get(look.offense) === look.type) continue;
    const id = JSON.stringify([look.offense, look.type]);
    if (!calls.has(id)) {
      calls.set(id, { id, offense: look.offense, type: look.type, name: look.name, count: 0, snaps: 0 });
    }
    const call = calls.get(id);
    call.count++;
    call.snaps += look.snaps;
  }
  return [...calls.values()];
}

export function replaceScoutCall(looks, source, choice) {
  if (!choice || choice.type !== source.type || choice.key === source.offense) {
    throw new Error("Choose a different " + source.type + " call.");
  }
  const next = [...looks];
  const targets = new Map();
  for (const [index, look] of looks.entries()) {
    if (look.offense === choice.key && look.type === choice.type) targets.set(lookKey(look), index);
  }
  let combined = 0;
  for (const [index, look] of looks.entries()) {
    if (look.offense !== source.offense || look.type !== source.type) continue;
    const replacement = { ...look, offense: choice.key, name: choice.name };
    const key = lookKey(replacement);
    const target = targets.get(key);
    if (target === undefined) {
      next[index] = replacement;
      targets.set(key, index);
      continue;
    }
    const snaps = next[target].snaps + look.snaps;
    if (!validSnaps(snaps)) throw new Error("A matching situation would exceed 10,000 snaps. Choose a different replacement.");
    next[target] = { ...next[target], name: choice.name, snaps };
    next[index] = null;
    combined++;
  }
  return { looks: next.filter(Boolean), combined };
}

export function sampleGamePlan(offenses) {
  const plan = gamePlan("Example opponent plan", "example");
  const rows = [
    ["inside", 1, 10, 30, "left", 12], ["power", 2, 4, 48, "right", 7],
    ["mesh", 3, 6, 54, "left", 6], ["flood", 3, 9, 75, "right", 4],
    ["trap", 3, 2, 88, "middle", 3], ["slants", 2, 7, 85, "right", 5]
  ];
  plan.looks = rows.map(([id, down, toGo, ballOn, hash, snaps]) =>
    scoutLook(offenses.find(choice => choice.key === "stock:" + id), { down, toGo, ballOn, hash, snaps }));
  return plan;
}

function chartOffense(raw, choices) {
  const name = raw.toLowerCase();
  const key = choices.find(choice => choice.key.toLowerCase() === name || choice.id?.toLowerCase() === name);
  if (key) return key;
  const matches = choices.filter(choice => choice.name.toLowerCase() === name);
  if (matches.length === 1) return matches[0];
  if (matches.length > 1) throw new Error('"' + raw + '" matches several calls. Use a built-in call key or a unique saved name.');
  throw new Error('"' + raw + '" does not match a built-in or saved offense. Save the call as an offense first or use a built-in name.');
}

export function parseScoutChart(text, choices) {
  if (!text || text.length > CHART_LIMIT) throw new Error("Choose a CSV of scout looks up to 240 KB.");
  const [head, ...rows] = csvRows(text);
  const columns = head?.fields.map(csvKey) || [];
  const required = ["offense", "down", "togo", "ballon", "hash"];
  if (!rows.length || required.some(column => !columns.includes(column))
      || [...required, "snaps"].some(column => columns.indexOf(column) !== columns.lastIndexOf(column))) {
    throw new Error("Use one header row with offense, down, to_go, ball_on, hash and optional snaps.");
  }
  const looks = new Map();
  for (const row of rows) {
    const get = key => row.fields[columns.indexOf(key)] || "";
    try {
      const offense = chartOffense(get("offense"), choices);
      const look = scoutLook(offense, {
        down: get("down"), toGo: get("togo"), ballOn: csvSpot(get("ballon")),
        hash: csvHash(get("hash")), snaps: get("snaps") || 1
      });
      const key = lookKey(look);
      look.snaps += looks.get(key)?.snaps || 0;
      if (!validSnaps(look.snaps)) throw new Error("A combined look exceeds 10,000 snaps.");
      looks.set(key, look);
      if (looks.size > LOOK_LIMIT) throw new Error("This plan exceeds 120 distinct looks. Split the chart into more than one plan.");
    } catch (error) {
      throw new Error("Line " + row.line + " · " + error.message);
    }
  }
  return [...looks.values()];
}

export function sortedLooks(looks) {
  return [...looks].sort((a, b) => b.snaps - a.snaps || a.down - b.down || a.toGo - b.toGo || a.name.localeCompare(b.name));
}

export function scopeLooks(looks, scope) {
  const situation = DOWN_DISTANCE.find(([id]) => id === scope);
  if (situation) {
    const [, , down, min, max] = situation;
    return looks.filter(look => look.down === down && look.toGo > min && look.toGo <= max);
  }
  switch (scope) {
    case "early": return looks.filter(look => look.down < 3);
    case "money": return looks.filter(look => look.down >= 3);
    case "red": return looks.filter(look => look.ballOn >= 80);
    case "backed": return looks.filter(look => look.ballOn <= 10);
    case "runs": return looks.filter(look => look.type === "run");
    case "passes": return looks.filter(look => look.type === "pass");
    default: return looks;
  }
}

export function filmCounts(looks) {
  return looks.reduce((counts, look) => {
    counts[look.type] += look.snaps;
    counts.snaps += look.snaps;
    return counts;
  }, { run: 0, pass: 0, snaps: 0 });
}

function setupOffense(look, choice, board, profile) {
  if (!choice || choice.type !== look.type) throw new Error("Replace the unavailable scout call " + look.name + ".");
  const { ballOn, down, toGo, hash } = look;
  const setup = { ...structuredClone(board), ballOn, down, toGo };
  applyHash(setup, hash, profile);
  const entry = choice.entry || {
    kind: "offense", id: choice.key, name: choice.name, play: createPlay(choice.id, board.defenseCall)
  };
  const matchup = bookMatchup(setup, entry);
  if (!choice.entry) delete matchup.offenseLabel;
  return matchup;
}

function setupDefense(setup, choice) {
  if (choice.key === "board") return setup;
  if (choice.entry) return bookMatchup(setup, choice.entry);
  return stockDefense(setup, choice.id, { resetFront: true });
}

export function prepareGamePlan(board, plan, choices, tested) {
  const baseline = choices.defenses.find(choice => choice.key === plan.baseline);
  const alternate = choices.defenses.find(choice => choice.key === plan.alternate);
  if (!baseline || !alternate || baseline.key === alternate.key) throw new Error("Choose two different defensive calls.");
  const offenseMap = new Map(choices.offenses.map(choice => [choice.key, choice]));
  return { names: { a: baseline.name, b: alternate.name }, rows: tested.map(look => {
    const setup = setupOffense(look, offenseMap.get(look.offense), board, plan.hashProfile);
    return { look, setup: { a: setupDefense(setup, baseline), b: setupDefense(setup, alternate) } };
  }) };
}

export function repEvidence(rep, setup) {
  const result = rep.result;
  const yards = result.spotY ?? result.yards;
  const dropback = !rep.isRun;
  const pressure = dropbackPressure(rep);
  const run = result.code === "run" || result.code === "scramble";
  const stop = !playSucceeded(result, setup);
  return {
    reps: 1, yards, stop: Number(stop), explosive: Number(run && yards >= 10 || result.code === "complete" && yards >= 20),
    money: Number(setup.down >= 3), moneyStop: Number(setup.down >= 3 && stop),
    dropback: Number(dropback), pressure: Number(Boolean(pressure)), quick: Number(Boolean(pressure && pressure.time <= QUICK_PRESSURE_TIME)),
    free: Number(Boolean(pressure && rep.pressure.free)), sack: Number(result.code === "sack"),
    run: Number(rep.isRun), stuff: Number(rep.isRun && yards <= 0), interception: Number(result.code === "interception"),
    title: result.title
  };
}

const totals = () => Object.fromEntries([
  "reps", "yards", "stop", "explosive", "money", "moneyStop", "dropback",
  "pressure", "quick", "free", "sack", "run", "stuff", "interception"
].map(key => [key, 0]));

function addEvidence(sum, rep, weight = 1) {
  for (const key of Object.keys(sum)) sum[key] += rep[key] * weight;
}

export async function testGamePlan(rows, { running, onProgress, yieldToUI }) {
  const results = [];
  for (const [index, row] of rows.entries()) {
    if (!running()) return null;
    const a = totals(), b = totals();
    let replay = null;
    for (let i = 0; i < LOOK_REPS; i++) {
      const seed = Math.imul(i + 1, 0x9e3779b1) >>> 0;
      const first = repEvidence(simulate(row.setup.a, { seed, recordFrames: false }), row.setup.a);
      const other = repEvidence(simulate(row.setup.b, { seed, recordFrames: false }), row.setup.b);
      addEvidence(a, first);
      addEvidence(b, other);
      const delta = Math.abs(first.explosive - other.explosive) * 60 + Math.abs(first.stop - other.stop) * 40
        + Math.abs(first.yards - other.yards);
      if (!replay || delta > replay.delta) replay = { seed, delta, a: first.title, b: other.title };
      if ((i + 1) % 4 === 0) onProgress(index, i + 1);
      const wait = yieldToUI?.();
      if (wait) await wait;
      if (!running()) return null;
    }
    results.push({ ...row, a, b, replay });
  }
  return results;
}

export function weightedEvidence(rows, side) {
  const sum = totals();
  for (const row of rows) addEvidence(sum, row[side], row.look.snaps / row[side].reps);
  return sum;
}

export function practicePriority(row, side) {
  const metrics = row[side];
  return row.look.snaps * (1 + (metrics.reps - metrics.stop + metrics.explosive) / metrics.reps);
}
