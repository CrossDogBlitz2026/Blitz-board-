// Coverage 19 is a synthetic, per-replay experiment. No roster lookup or RNG.
import { DEFENSE_LINEUP } from "./defense-personnel.js?rev=26";
import { EXPERIMENTAL_MAN_VERSION } from "./situation.js?rev=84";

const slots = new Set(DEFENSE_LINEUP.map(([id]) => id));
const fields = ["slot", "athleteId", "revision", "alias", "speedFactor", "delayTicks"];
const snapshotFields = [...fields, "schema", "side", "scope", "source", "resolvedSpeed", "resolvedDelay"];
const bounds = (n, low, high) => Number.isFinite(n) && n >= low && n <= high;
const optional = (value, check) => value === undefined || check(value);
const anonymous = id => typeof id === "string" && /^sim-[0-9]{1,8}$/.test(id);
const alias = label => typeof label === "string" && /^[A-Z]{1,3}[0-9]{1,4}$/.test(label);

export function manDelay(player, step) {
  return Math.round((player.role === "linebacker" ? .19 : .12) / step);
}

// Bind by slot once. Only bounded primitive values can cross the replay boundary.
// A missing trait inherits the saved play's speed or the v17 role delay.
function snapshots(play, rows, saved) {
  if (!Array.isArray(rows) || !rows.length || rows.length > slots.size) return null;
  const ids = new Set();
  const bound = new Set();
  const result = [];
  for (const row of rows) {
    if (!row || typeof row !== "object" || Array.isArray(row)
      || !Object.keys(row).every(key => (saved ? snapshotFields : fields).includes(key))) return null;
    const { slot, athleteId, revision, speedFactor, delayTicks } = row;
    if (!slots.has(slot) || bound.has(slot) || !anonymous(athleteId) || ids.has(athleteId)
      || !Number.isSafeInteger(revision) || revision < 1 || !optional(row.alias, alias)
      || !optional(speedFactor, n => bounds(n, .75, 1.25))
      || !optional(delayTicks, n => Number.isInteger(n) && bounds(n, 1, 30))) return null;
    const player = play.defense.find(p => p.id === slot);
    if (!player || !bounds(player.speed, 1, 15)) return null;
    const snapshot = { ...row, schema: 1, side: "defense", scope: "ordinary-man", source: "synthetic",
      resolvedSpeed: player.speed * (speedFactor ?? 1), resolvedDelay: delayTicks ?? manDelay(player, 1 / 60) };
    if (saved && !snapshotFields.every(key => row[key] === snapshot[key])) return null;
    result.push(Object.freeze(snapshot));
    ids.add(athleteId);
    bound.add(slot);
  }
  return Object.freeze(result.sort((a, b) => a.slot < b.slot ? -1 : 1));
}

export function manExperiment(play, profiles) {
  const manProfiles = snapshots(play, profiles, false);
  if (!manProfiles) throw new TypeError("Invalid synthetic man profile or duplicate athlete binding.");
  return { coverageVersion: EXPERIMENTAL_MAN_VERSION, manProfiles };
}

export function readManProfiles(play, rows, version, legacy) {
  return version === EXPERIMENTAL_MAN_VERSION && !legacy ? snapshots(play, rows, true) : null;
}

function exclusion(defender, context, screen) {
  const p = defender.player;
  if (context.isRun || screen) return "run, option or screen";
  if (p.greenDog) return "green dog";
  if (p.chuckTarget || p.pressTechnique) return "chuck or press";
  if (p.kind !== "man") return "other assignment";
  if (p.path.length || p.drawnManSteps) return "drawn movement";
  if (defender.backKey) return "special back key";
  if (context.tightEndManLinks?.some(([id]) => id === p.id)) return "edge on tight end";
  if (context.off.get(p.target)?.player.role !== "receiver") return "unsupported receiver";
  return null;
}

export function startManExperiment(profiles, defense, context, screen) {
  const delays = new Map();
  const actors = new Map();
  const review = [];
  for (const profile of profiles) {
    const defender = defense.find(d => d.player.id === profile.slot);
    const reason = exclusion(defender, context, screen);
    const row = { ...profile, role: defender.player.role, target: defender.player.target, exclusion: reason,
      baseSpeed: defender.player.speed, seededSpeed: defender.speed,
      manSpeed: defender.speed * (profile.speedFactor ?? 1), transitions: [] };
    review.push(row);
    if (reason) continue;
    delays.set(profile.slot, profile.resolvedDelay);
    actors.set(defender, row);
  }
  return { delays, actors, review };
}

// Only an actual ordinary-man goal can spend the experimental travel budget.
// The seeded actor speed remains untouched for contact, pursuit and QB estimates.
export function manOverride(defender, context, time) {
  if (context.takeaway) return "return";
  if (context.catchRun) return "pursuit";
  if (context.scramble) return "scramble";
  if (defender.blocked || defender.press || defender.chuck
    || defender.chipHit && time < defender.chipHit.end + .14) return "contact";
  return null;
}

export function recordManStep(row, reason, read, tick, goal, from, to, budget, report) {
  const active = !reason;
  const changes = row.transitions;
  if (!changes.length || changes.at(-1).reason !== reason) {
    if (changes.length < 16) changes.push({ tick, active, reason });
    else row.truncated = true;
  }
  // One bookmark for Coverage review, separate from the gameplay event stream.
  if (active && tick === 60 && read.point) {
    row.sample = { tick, observedTick: read.observedTick, point: [...read.point], goal: [...goal], to: [...to] };
  }
  if (!report) return;
  const { slot, athleteId, revision, scope, target, baseSpeed, resolvedSpeed, seededSpeed, manSpeed, resolvedDelay } = row;
  report({ slot, athleteId, revision, scope, target, baseSpeed, resolvedSpeed, seededSpeed, manSpeed,
    delayTicks: resolvedDelay, tick, active, reason,
    observedTick: active ? read.observedTick : null, availableTick: active ? read.availableTick : null,
    observedPosition: active && read.point ? [...read.point] : null,
    goal: [...goal], from: [...from], to: [...to], budget,
    limitation: reason || (!read.point ? "unknown" : Math.hypot(goal[0] - from[0], goal[1] - from[1]) > budget ? "speed" : "at goal") });
}
