// Read-only coach report. Nothing in the simulation or saved setup depends on this module.
import { coveragePlan } from "./coverage.js?rev=84";
import { protectionFront } from "./protection.js?rev=84";
import { runFitPlan } from "./run-fits.js?rev=84";
import { FIELD, formationIssue, gameSituation } from "./situation.js?rev=84";
import { ELIGIBLE, FORMATIONS, OFFENSIVE_CALLS, PERSONNEL } from "./simulation.js?rev=84";

const nominalHalf = 80 / 3; // Half of a regulation 160 ft field, in yards.
const side = x => x < 0 ? "left" : x > 0 ? "right" : "middle";
const player = (players, id) => players.find(p => p.id === id);

function fieldSpace(x) {
  const left = nominalHalf + x, right = nominalHalf - x;
  return { ballX: x, left, right, field: left === right ? null : left > right ? "left" : "right",
    boundary: left === right ? null : left < right ? "left" : "right",
    engineLeft: x - FIELD.left, engineRight: FIELD.right - x };
}

function splitGroup(group, center) {
  const receivers = group.map((p, index) => ({
    id: p.id, label: p.label, position: p.position ?? null, number: index + 1,
    split: Math.abs(p.x - center), depth: -p.y,
    gap: index ? Math.abs(p.x - group[index - 1].x) : null
  }));
  const span = group.length ? Math.abs(group[0].x - group.at(-1).x) : 0;
  // Inspection heuristic only. Keep the coverage reader's outside-in order, including equal splits.
  const stacks = [];
  for (const [i, outer] of receivers.entries()) {
    for (const inner of receivers.slice(i + 1)) {
      if (outer.split - inner.split <= 1 && Math.abs(outer.depth - inner.depth) >= 1) {
        stacks.push([outer.id, inner.id]);
      }
    }
  }
  return { receivers, span, bunch: group.length === 3 && span <= 7.25, stacks };
}

function protection(play) {
  const call = OFFENSIVE_CALLS[play.offenseCall];
  if (!call || call.run) return null;
  const { scheme, point, direction, load } = protectionFront(play);
  return { scheme: scheme.name, fixed: Boolean(scheme.side), load, direction: scheme.slide === "man" ? null : side(direction),
    declared: play.protectionPoint && play.protectionPoint !== "auto" ? play.protectionPoint : null,
    point: point?.id ?? null };
}

function structure(play) {
  const { offense } = play;
  const { read } = coveragePlan(play);
  const { center, left, right, strength } = runFitPlan(play, { prepared: true });
  const split = new Set([...read.left, ...read.right].map(p => p.id));
  const other = offense.filter(p => ELIGIBLE.includes(p.id) && !split.has(p.id));
  // Mirror lineGeometry's TE window for the labels. The actual front key comes from the planner.
  const attached = offense.filter(p => p.position === "TE" && p.y > -2.8 &&
    ((p.x < left && p.x >= left - 2.9) || (p.x > right && p.x <= right + 2.9)));
  const leftEdge = Math.min(left, ...attached.map(p => p.x));
  const rightEdge = Math.max(right, ...attached.map(p => p.x));
  const count = [read.left.length, read.right.length];
  const widthDifference = (rightEdge - right) - (left - leftEdge);
  return {
    count, distribution: Math.max(...count) + "×" + Math.min(...count),
    left: splitGroup(read.left, center), right: splitGroup(read.right, center),
    passing: count[0] === count[1] ? "tie" : read.strong, coverageSide: read.strong, check: read.text,
    surface: Math.abs(widthDifference) <= .15 ? "tie" : side(widthDifference), frontSide: side(strength),
    attached: attached.map(p => ({ id: p.id, side: side(p.x - center) })),
    empty: ELIGIBLE.every(id => split.has(id)),
    unnumbered: other.map(p => p.id),
    backs: offense.filter(p => p.role === "back" || p.role === "qb").map(p => ({
      id: p.id, position: p.position ?? null, side: side(p.x - center), depth: -p.y, split: split.has(p.id)
    })),
    space: fieldSpace(center), protection: protection(play), issue: formationIssue(offense)
  };
}

function located(players, positions) {
  return players.map((p, index) => ({ ...p, x: positions[index][0], y: positions[index][1] }));
}

// The board supplies its already prepared alignment. Film supplies its own tick-zero frame.
// Use motion's actual starting spots, since a defender can already be aligned away from his stock spot.
export function inspectFormation(setup, { motion = null, frame = null } = {}) {
  const offense = frame ? located(setup.offense, frame.offense) : motion?.offense ?? setup.offense;
  const defense = frame ? located(setup.defense, frame.defense) : motion?.defense ?? setup.defense;
  const { hash, hashProfile } = gameSituation(setup);
  const snap = structure({ ...setup, offense, defense });
  const report = {
    personnel: setup.personnel ?? null, personnelName: PERSONNEL[setup.personnel]?.name ?? null,
    template: FORMATIONS[setup.formation]?.name ?? null, hash, hashProfile, coachStrength: null,
    snap, motion: null
  };
  if (motion) {
    const start = motion.frame(-motion.duration);
    const standing = { ...setup, offense: located(setup.offense, start.offense), defense: located(setup.defense, start.defense) };
    const changes = [];
    for (const p of defense) {
      const prior = player(standing.defense, p.id);
      const dx = p.x - prior.x, dy = p.y - prior.y;
      if (Math.hypot(dx, dy) > 1e-6) changes.push({ id: p.id, dx, dy });
    }
    report.motion = { id: motion.player, set: Boolean(motion.hold), response: setup.motion?.response ?? null,
      before: structure(standing), changes };
  }
  return report;
}
