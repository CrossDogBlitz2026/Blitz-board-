import { manDelay } from "./man-profile.js?rev=88";
import { defaultDefenderType } from "./defense-personnel.js?rev=26";
import { isTightEnd } from "./snap-contact.js?rev=88";

export function edgeTightEndTarget(player, play) {
  if (player.kind !== "man") return;
  const type = player.defenderType || player.baseDefenderType || defaultDefenderType(play, player);
  if (!["LE", "RE"].includes(player.id) && !["DE", "OLB"].includes(type)) return;
  return play.offense.find(receiver => receiver.id === player.target && receiver.role === "receiver" && isTightEnd(play, receiver));
}

export function inheritedTightEndRush(player, play, target = edgeTightEndTarget(player, play)) {
  const finish = player.path.at(-1);
  if (!target || !finish || player.drawnManSteps === true || finish[1] > -3) return false;
  // Older boards can carry the rush waypoints into man coverage. Look for a path into the pocket.
  const quarterback = play.offense.find(receiver => receiver.id === "QB");
  return quarterback && Math.abs(finish[0] - quarterback.x) < Math.abs(target.x - quarterback.x);
}

// Movements after press, chuck and chip are observed in this ring. One route can
// be shared by multiple man defenders with different recognition delays.
export function startManReads(defense, offense, step, { delayedBlocks = true, situation, onManRead, delays } = {}) {
  const assignments = new Map();
  const game = situation && Object.freeze({ down: situation.down, toGo: situation.toGo,
    ballOn: situation.ballOn, hash: situation.hash, hashProfile: situation.hashProfile });
  // Retain the preceding sample too, for causal displacement diagnostics.
  let maxDelay = Math.round(.19 / step);
  if (delays) for (const lag of delays.values()) {
    if (!Number.isInteger(lag) || lag < 1 || lag > 30) throw new RangeError("Invalid man observation delay");
    maxDelay = Math.max(maxDelay, lag);
  }
  const size = maxDelay + 2;
  const capture = [];
  const links = [];
  const tracks = new Map();
  for (const defender of defense) {
    const { id, kind, target } = defender.player;
    const athlete = offense.get(target);
    if (kind !== "man" || defender.backKey || !athlete) continue;
    links.push([id, target]);
    const baseLag = manDelay(defender.player, step);
    assignments.set(id, { id, target, baseLag, lag: delays?.get(id) ?? baseLag, previous: "aligned" });
    if (tracks.has(target)) continue;
    const positions = Array.from({ length: size }, () => [athlete.pos?.[0], athlete.pos?.[1]]);
    tracks.set(target, { positions, legacySource: delayedBlocks ? null : athlete });
    capture.push(cursor => {
      positions[cursor][0] = athlete.pos?.[0];
      positions[cursor][1] = athlete.pos?.[1];
    });
  }
  return tracks.size ? { size, step, cursor: 0, tick: 0, links, capture, tracks, assignments, delays, delayedBlocks, game, onManRead } : null;
}

export function observeManReleases(unit) {
  if (!unit) return;
  unit.tick++;
  unit.cursor = (unit.cursor + 1) % unit.size;
  for (const capture of unit.capture) capture(unit.cursor);
}

// Read only a delivered point. The caller owns the ring and never exposes an athlete to this rule.
export function insideLeverage(x, y, center) {
  if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(center)) return null;
  const inside = Math.max(-.35, Math.min(.35, (center - x) * .45));
  return [x + inside, y + .65];
}

export function manLeverage(unit, defender, center, override = false) {
  const assignment = unit?.assignments.get(defender.player.id);
  if (!assignment) return null;
  const { id, target, previous } = assignment;
  const lag = override ? assignment.baseLag : assignment.lag;
  const track = unit.tracks.get(target);
  const slot = (unit.cursor + unit.size - lag) % unit.size;
  // Coverage 5–16 read a blocking target immediately. Preserve that timing on saved film.
  const legacy = track.legacySource;
  const [x, y] = legacy && legacy.isBlocking ? legacy.pos : track.positions[slot];
  const intent = insideLeverage(x, y, center);
  // An unavailable sample must not fall through to the old route sampler.
  const goal = intent ?? [...defender.pos];
  if (unit.delays?.has(id)) {
    const observed = Math.max(0, unit.tick - lag);
    assignment.goal = goal;
    assignment.point = intent ? track.positions[slot] : null;
    assignment.observedTick = intent ? observed : null;
    assignment.availableTick = intent ? (observed ? observed + lag : 0) : null;
  }
  if (unit.delayedBlocks && unit.onManRead) {
    const tick = Math.max(0, unit.tick - lag);
    const state = !intent ? "unknown" : tick ? "tracking" : "aligned";
    const prior = track.positions[(slot + unit.size - 1) % unit.size];
    const movement = intent && tick && Number.isFinite(prior[0]) && Number.isFinite(prior[1])
      ? [x - prior[0], y - prior[1]] : null;
    unit.onManRead({ id, assignment: "man", target, rule: "inside leverage", game: unit.game,
      time: unit.tick * unit.step, observedAt: tick * unit.step, availableAt: tick ? (tick + lag) * unit.step : 0,
      position: intent ? [x, y] : null, movement, previous, state, intent: [...goal],
      reason: intent ? "Shade the last delivered position toward the center" : "Hold until a valid position arrives" });
    assignment.previous = state;
  }
  return goal;
}
