// Coach diagnostics only. No simulation code consumes this report.
import { coveragePlan } from "./coverage.js?rev=87";
import { matchReceiver } from "./motion.js?rev=87";
import { protectionFront, PROTECTIONS } from "./protection.js?rev=87";
import { runFitPlan } from "./run-fits.js?rev=87";
import { FIELD, formationIssue, gameSituation, hashOffset, COVERAGE_VERSION, RUN_FIT_VERSION,
  BLOCKING_VERSION, PLAY_VERSION } from "./situation.js?rev=87";
import { ELIGIBLE, FORMATIONS, OFFENSIVE_CALLS, DEFENSIVE_CALLS, PERSONNEL } from "./simulation.js?rev=87";

const nominalHalf = 80 / 3;
const side = x => x < 0 ? "left" : x > 0 ? "right" : "middle";
const order = ["LT", "LG", "C", "RG", "RT"];
const defenseIDs = ["LE", "NT", "DT", "RE", "WILL", "MIKE", "NCB", "LCB", "RCB", "FS", "SS"];
const finite = n => Number.isFinite(n) && Math.abs(n) <= 120;
const point = p => Array.isArray(p) && p.length === 2 && finite(p[0]) && finite(p[1]);
const unavailable = reason => ({ available: false, reason, snap: null, selected: null });
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

function validLineup(players, ids) {
  if (!Array.isArray(players) || players.length !== ids.length) return false;
  const remaining = new Set(ids);
  for (const p of players) {
    if (!p || !remaining.delete(p.id) || !finite(p.x) || !finite(p.y) || typeof p.role !== "string"
        || !Array.isArray(p.path) || p.path.length > 512 || !Array.from(p.path).every(point)) return false;
    for (const key of ["coverageSlot", "zone", "runGap", "gap", "match", "matchRule", "position", "label", "runRole", "target", "zoneTechnique"]) {
      if (p[key] != null && typeof p[key] !== "string") return false;
    }
  }
  return true;
}

function validSnapshot(setup) {
  return validLineup(setup?.offense, [...ELIGIBLE, ...order, "QB"]) && validLineup(setup.defense, defenseIDs)
    && setup.offense.every(p => !ELIGIBLE.includes(p.id) || ["receiver", "back"].includes(p.role))
    && setup.offense.find(p => p.id === "QB").role === "qb";
}

function atFrame(setup, frame) {
  const valid = points => Array.isArray(points) && points.length === 11 && Array.from(points).every(point);
  if (!valid(frame?.offense) || !valid(frame?.defense) || (frame.ball != null && !point(frame.ball))) return null;
  const locate = team => setup[team].map((p, i) => ({ ...p, x: frame[team][i][0], y: frame[team][i][1] }));
  return { ...setup, offense: locate("offense"), defense: locate("defense") };
}

function fieldSpace(play, center, ballX) {
  const { hash, hashProfile } = gameSituation(play);
  const declaredX = hashOffset(hash, hashProfile);
  const left = nominalHalf + ballX, right = nominalHalf - ballX;
  return { ballX, center, declaredX, discrepancy: Math.abs(center - declaredX) > 1e-6 || Math.abs(ballX - center) > 1e-6,
    left, right, field: left === right ? null : left > right ? "left" : "right",
    boundary: left === right ? null : left < right ? "left" : "right",
    engineLeft: ballX - FIELD.left, engineRight: FIELD.right - ballX };
}

function splitGroup(group, center) {
  const receivers = group.map((p, index) => {
    const peers = group.filter(other => other !== p);
    return {
      id: p.id, label: p.label || p.id, position: p.position ?? null, number: index + 1,
      split: Math.abs(p.x - center), depth: -p.y, sideline: nominalHalf - Math.abs(p.x),
      nearest: peers.length ? Math.min(...peers.map(other => distance(other, p))) : null,
      tied: peers.some(other => other.x === p.x),
      gap: index ? Math.abs(p.x - group[index - 1].x) : null
    };
  });
  const span = group.length ? Math.abs(group[0].x - group.at(-1).x) : 0;
  const depths = receivers.map(p => p.depth);
  const stagger = depths.length ? Math.max(...depths) - Math.min(...depths) : 0;
  const stacks = [];
  for (const [i, outer] of receivers.entries()) {
    for (const inner of receivers.slice(i + 1)) {
      if (outer.split - inner.split <= 1 && Math.abs(outer.depth - inner.depth) >= 1) stacks.push([outer.id, inner.id]);
    }
  }
  return { receivers, span, stagger, bunch: group.length === 3 && span <= 7.25, stacks };
}

function protection(play) {
  const call = Object.hasOwn(OFFENSIVE_CALLS, play.offenseCall) && OFFENSIVE_CALLS[play.offenseCall];
  if (!call || call.run || (play.protectionPoint && play.protectionPoint !== "auto" && !defenseIDs.includes(play.protectionPoint))
      || !Object.hasOwn(PROTECTIONS, play.protection ?? "five")) return null;
  const { center, scheme, point, direction, load } = protectionFront(play);
  // Report the region used by protectionFront, never a count of committed rushers.
  const visible = play.defense.filter(p => p.y <= 7.5 && Math.abs(p.x - center) <= 14.5).map(p => p.id);
  return { scheme: scheme.name, fixed: Boolean(scheme.side), load, visible, direction: scheme.slide === "man" ? null : side(direction),
    declared: play.protectionPoint && play.protectionPoint !== "auto" ? play.protectionPoint : null,
    point: point?.id ?? null };
}

function backfield(offense, slots, split) {
  const qb = slots.QB;
  const backs = offense.filter(p => p.role === "back" || p.role === "qb").map(p => ({
    id: p.id, position: p.position ?? null, side: side(p.x - slots.C.x), depth: -p.y,
    split: split.has(p.id), distanceToQB: p === qb ? null : distance(p, qb)
  }));
  const remaining = backs.filter(p => p.id !== "QB" && !p.split);
  const inline = remaining.length && remaining.every(p => p.side === "middle" && p.depth > -qb.y);
  // Descriptive bins for existing alignments, never protection or ball-carrier rules.
  const base = qb.y >= -2 ? "Under center" : inline && qb.y >= -4.25 ? "Pistol" : "Shotgun";
  const shape = !remaining.length ? "Empty" : remaining.length > 1 ? (inline ? "I" : "Two backs")
    : inline ? "Singleback" : "Offset " + remaining[0].side;
  return { backs, base, shape, empty: !remaining.length };
}

function surfaces(play, slots, eligibility) {
  const center = slots.C.x;
  const skills = ELIGIBLE.map(id => {
    const p = slots[id];
    const tackle = Math.abs(p.x - slots.LT.x) <= Math.abs(p.x - slots.RT.x) ? slots.LT : slots.RT;
    const offset = (p.x - tackle.x) * (tackle.id === "LT" ? -1 : 1);
    // Keep the same coordinate comparisons as lineGeometry at the inclusive edge.
    const near = offset > 0 && (tackle.id === "LT" ? p.x >= tackle.x - 2.9 : p.x <= tackle.x + 2.9) && p.y > -2.8;
    const onLine = p.y >= -.71;
    const extended = p.position === "TE" && near;
    const alignment = !p.position ? "Position unknown" : near && !onLine ? "Wing" : extended ? "Attached TE" : p.position === "TE" ? "Detached TE"
      : p.position === "FB" && !onLine && Math.abs(offset) <= 2.9 && p.y > -4 ? "Possible H-back"
      : p.role === "back" ? "Back" : play.offense.some(other => other.role === "receiver" &&
        (other.x - p.x) * (p.x - center) > 0) ? "Slot" : "Wide";
    // Eligibility evidence, when supplied, belongs to this snapshot only.
    const status = eligibility && Object.hasOwn(eligibility, id) ? eligibility[id] : null;
    return { id, position: p.position ?? null, alignment, side: side(p.x - center), tackle: tackle.id,
      distance: distance(p, tackle), offset, onLine, extended,
      eligibility: ["eligible", "ineligible"].includes(status) ? status : "unknown" };
  });
  const attached = skills.filter(p => p.extended);
  const unsupported = [];
  if (skills.some(p => !p.position)) unsupported.push("Skill position unknown");
  if (order.some((id, i) => slots[id].role !== "line" || (i && slots[id].x <= slots[order[i - 1]].x))
      || play.offense.filter(p => p.role === "line").length !== 5) unsupported.push("Nonstandard line or tackle-over");
  if (new Set(attached.map(p => p.side)).size !== attached.length) unsupported.push("Multiple TE extensions on one side");
  if (unsupported.length) return { skills, attached, unsupported, gaps: null, surface: null, frontSide: null };
  const plan = runFitPlan(play, { prepared: true, readID: OFFENSIVE_CALLS[play.offenseCall]?.run?.read });
  const extension = key => attached.find(p => p.side === key)?.offset ?? 0;
  const left = extension("left"), right = extension("right");
  return { skills, attached: attached.map(({ id, side }) => ({ id, side })), unsupported, gaps: { ...plan.gaps }, front: plan.front, edge: plan.edge,
    surface: left > right + .15 ? "left" : right > left + .15 ? "right" : "tie", frontSide: side(plan.strength) };
}

function overrides(play) {
  return [...play.offense, ...play.defense].flatMap(p => {
    const settings = [p.fixedAlignment && "fixed alignment", p.kind === "man" && "man on " + p.target,
      p.matchRule && p.matchRule !== "call" && "match " + p.matchRule, p.match && "key " + p.match,
      p.runRole && p.runRole !== "auto" && p.runRole, p.runGap, p.rushGapOverride && "rush " + p.gap,
      p.blockPath?.length && "block path", defenseIDs.includes(p.id) && p.path.length && "movement path"].filter(Boolean);
    return settings.length ? [{ id: p.id, settings }] : [];
  });
}

function structure(play, ball, eligibility) {
  const { offense } = play;
  const slots = Object.fromEntries(offense.map(p => [p.id, p]));
  const { read } = coveragePlan(play);
  const split = new Set([...read.left, ...read.right].map(p => p.id));
  const count = [read.left.length, read.right.length];
  const distribution = Math.max(...count) + "×" + Math.min(...count);
  const surface = surfaces(play, slots, eligibility);
  const field = backfield(offense, slots, split);
  const space = fieldSpace(play, read.center, ball?.[0] ?? read.center);
  const left = splitGroup(read.left, read.center), right = splitGroup(read.right, read.center);
  const geometry = { space, backs: field.backs,
    splits: [...left.receivers, ...right.receivers].map(({ label, ...measurements }) => measurements),
    skills: surface.skills.map(({ eligibility, ...shape }) => shape),
    line: order.map(id => ({ id, x: slots[id].x, y: slots[id].y })) };
  return {
    geometry, count, distribution, standard: ["2×2", "3×1", "3×2", "4×1"].includes(distribution),
    left, right, space, ...field, ...surface,
    passing: count[0] === count[1] ? "tie" : read.strong, coverageSide: read.strong, check: read.text,
    matchSide: count[0] > count[1] ? "left" : "right", strong3: matchReceiver("strong3", read) ?? null,
    unnumbered: ELIGIBLE.filter(id => !split.has(id)), protection: protection(play),
    run: Boolean(OFFENSIVE_CALLS[play.offenseCall]?.run), issue: formationIssue(offense)
  };
}

function atMotion(setup, motion, time) {
  const frame = motion.frame(time);
  const play = atFrame(setup, frame);
  return play && structure(play, frame.ball);
}

// Read only existing samples. No simulation, interpolation to a desired spot or remapping onto a second hash.
export function inspectFormation(setup, options = {}) {
  const { motion, frame, replay, eligibility, stage = "snap", preparedSnap = false } = options ?? {};
  if (!["initial", "set", "snap"].includes(stage)) return unavailable("Unsupported inspection stage.");
  if (!validSnapshot(setup) || ["formation", "personnel", "offenseCall", "defenseCall", "protection", "protectionPoint",
    "runFront", "runEdge"].some(k => setup[k] != null && typeof setup[k] !== "string")) return unavailable("Check the center, player IDs and coordinates.");
  if (motion && (motion.player !== setup.motion?.player || !validSnapshot(motion) || !ELIGIBLE.includes(motion.player)
      || ["offense", "defense"].some(team => motion[team].some((p, i) => p.id !== setup[team][i].id))
      || !Array.isArray(motion.calls) || motion.calls.length > 64 || !Array.from(motion.calls).every(c => typeof c?.text === "string")
      || typeof motion.frame !== "function" || !finite(motion.duration)
      || !finite(motion.hold) || motion.hold < 0 || motion.duration < motion.hold)) return unavailable("Invalid motion snapshot.");
  if (setup.motion?.player && (!ELIGIBLE.includes(setup.motion.player) || typeof setup.motion.spot !== "string"
      || setup.motion.response != null && typeof setup.motion.response !== "string")) return unavailable("Invalid motion plan.");
  const { hash, hashProfile } = gameSituation(setup);
  const start = motion && motion.frame(-motion.duration);
  const initialPlay = motion ? atFrame(setup, start) : preparedSnap && setup.motion?.player ? null : setup;
  const initial = initialPlay && structure(initialPlay, start?.ball);
  if (!initial && motion) return unavailable("Initial alignment unavailable.");
  const set = motion?.hold ? atMotion(setup, motion, -motion.hold) : null;
  const final = frame ? atFrame(setup, frame) : motion ? { ...setup, offense: motion.offense, defense: motion.defense }
    : setup.motion?.player && !preparedSnap ? null : setup;
  if (frame && !final) return unavailable("Invalid snap frame.");
  const reuseInitial = final === setup && initial && !eligibility;
  const snap = reuseInitial ? initial : final ? structure(final, frame?.ball, eligibility) : null;
  const selected = { initial, set, snap }[stage];
  if (!selected) return unavailable("Requested alignment unavailable. No resolved " + stage + " sample.");
  const versions = { coverage: COVERAGE_VERSION, runFit: RUN_FIT_VERSION, blocking: BLOCKING_VERSION, play: PLAY_VERSION };
  const recorded = replay && Object.fromEntries(Object.keys(versions).map(k => {
    const n = replay[k + "Version"];
    return [k, Number.isSafeInteger(n) && n >= 0 ? n : null];
  }));
  const report = {
    available: true, stage, selected, initial, set, snap, versions, recorded,
    personnel: setup.personnel ?? null, personnelName: PERSONNEL[setup.personnel]?.name ?? null,
    formation: setup.formation ?? null, template: FORMATIONS[setup.formation]?.name ?? null, hash, hashProfile, coachStrength: null,
    defense: DEFENSIVE_CALLS[setup.defenseCall]?.name ?? null, assignments: overrides(setup),
    planned: setup.motion?.player ? { player: setup.motion.player, spot: setup.motion.spot, response: setup.motion.response } : null,
    motion: null
  };
  if (motion && final) {
    const changes = [];
    for (const [i, p] of final.defense.entries()) {
      const [x, y] = start.defense[i];
      const dx = p.x - x, dy = p.y - y;
      if (Math.hypot(dx, dy) > 1e-6) changes.push({ id: p.id, dx, dy });
    }
    report.motion = { id: motion.player, set: Boolean(motion.hold), response: setup.motion?.response ?? null,
      before: initial, changes, calls: motion.calls.map(event => event.text) };
  }
  return report;
}
