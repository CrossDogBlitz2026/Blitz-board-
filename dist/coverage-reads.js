import { ZONES, zoneAnchor } from "./defense-book.js?rev=76";
import { FIELD, HOOK_EXCHANGE_VERSION } from "./situation.js?rev=83";

const clamp = (n, low, high) => Math.min(high, Math.max(low, n));
const third = FIELD.right / 3;
const quarter = FIELD.right / 2;
const lanes = {
  deep: [-third, third],
  thirdLeft: [FIELD.left, -third], thirdRight: [third, FIELD.right],
  halfLeft: [FIELD.left, 0], halfRight: [0, FIELD.right],
  quarterLO: [FIELD.left, -quarter], quarterLI: [-quarter, 0],
  quarterRI: [0, quarter], quarterRO: [quarter, FIELD.right]
};

const outside = (x, [left, right]) => Math.max(left - x, x - right, 0);
const stepAhead = (value, speed) => value + clamp(speed * .33, -3.1, 3.1);
const range = ([x, y], threat) => Math.hypot(x - threat.x, y - threat.y);
const crossing = threat => Math.abs(threat.vx) >= Math.max(2.25, Math.max(0, threat.vy) * .68);
const inPhase = (defender, threat) => !defender.blocked && Math.abs(defender.pos[0] - threat.x) <= 4.4
  && defender.pos[1] >= threat.y + .12;
const deepJob = job => job?.technique === "cap" || job?.technique === "pole";
const trueMatch = defender => defender.matched || (defender.player.kind === "man" ? defender.player.target : null);

function readThreats(unit, time) {
  const threats = [];
  for (const [id, { athlete, vx, vy, branch, turnedUp }] of unit.tracks) {
    if (athlete.isBlocking || athlete.chip || !athlete.player.path.length || time < athlete.routeHeldUntil) continue;
    const [x, y] = athlete.pos;
    const aheadY = clamp(stepAhead(y, vy), FIELD.back, unit.front);
    const rising = vy > Math.max(2.4, Math.abs(vx) * .72);
    const vertical = y >= -.95 && aheadY >= Math.min(4.35, Math.max(1.7, unit.goal * .5 + 1)) && rising;
    const carryDepth = id === unit.ripWheel && turnedUp ? 3.6 : 5.25;
    const carrying = unit.coordinatedCaps && (branch === "up" || turnedUp === true) && vy >= -1.25
      && y >= Math.min(carryDepth, unit.goal + 1.25);
    const deep = vertical || carrying || y >= Math.min(10.4, unit.goal + 4.75);
    threats.push({ id, label: athlete.player.label, x, y, vx, vy, branch, deep, vertical, carrying,
      aheadX: stepAhead(x, vx), aheadY });
  }
  return threats;
}

function capRead(unit, defender, threats, decisions) {
  const job = defender.coverage;
  const base = zoneAnchor(defender.player, job.zone);
  const pole = job.technique === "pole";
  const post = job.zone === "deep" && !pole;
  const lane = lanes[job.zone];
  const [left, right] = lane && !outside(base[0], lane) ? lane : [base[0] - third, base[0] + third];
  const key = unit.read[job.side][job.key === "specialSafety" ? 2 : 1]?.id;
  const inside = unit.tracks.get(key);
  const shortKey = !inside || inside.athlete.isBlocking || !inside.athlete.player.path.length
    || ["out", "under", "sit"].includes(inside.branch);
  const flankHelp = shortKey && ["quarterSafety", "palmsSafety", "specialSafety"].includes(job.key);
  const center = base[0];
  const candidates = [];
  for (const threat of threats) {
    if (!threat.deep) continue;
    const edge = outside(threat.aheadX, [left, right]);
    const helpOverTop = flankHelp && outside(threat.x, [left, right]) < 10.5
      && (threat.x - center) * (job.side === "left" ? -1 : 1) > 0;
    const limit = pole ? 1.4 : helpOverTop ? 10.5 : 2.8;
    const protectingRelease = unit.coordinatedCaps && job.focus === threat.id
      && (threat.vertical || threat.branch === "up");
    if (edge > (protectingRelease ? Math.max(limit, 4.15) : limit)) continue;
    const held = unit.defense.some(other => {
      if (other === defender) return false;
      if (trueMatch(other) === threat.id) return inPhase(other, threat);
      const cap = decisions?.get(other);
      return cap?.focus?.id === threat.id && deepJob(other.coverage) && inPhase(other, threat);
    });
    if (held && edge > limit) continue;
    const width = Math.abs(threat.aheadX - center);
    const seamPriority = unit.coordinatedCaps && (post || pole) && !held && edge <= 1.15
      && width <= third * .82 && (threat.vertical || threat.branch === "up");
    // Protect the part of the field you own first, especially if a teammate is already on top of the wider route.
    const grade = threat.aheadY * .36 + (threat.vertical ? 1.15 : 0)
      - edge * (pole ? 2.8 : 2.25) - width * (post ? .76 : pole ? .54 : .29)
      - (held ? 4.2 : 0) + (job.focus === threat.id ? .80 : 0)
      + (seamPriority ? 3.8 : 0) + (protectingRelease && !held ? 1.15 : 0);
    candidates.push({ threat, grade, edge, held, seamPriority });
  }
  candidates.sort((a, b) => b.grade - a.grade);
  const best = candidates[0]?.held ? candidates.find(candidate => candidate.seamPriority) || candidates[0] : candidates[0];
  const next = best && candidates.find(option => option !== best && !option.held && option.edge <= 1.5
    && best.grade - option.grade < 3.4 && Math.abs(option.threat.aheadX - best.threat.aheadX) >= 3.1);
  const focus = best?.threat;
  const split = next?.threat;
  const margin = .9 + Math.min(1.9, Math.max(0, (focus?.vy || 0) * .19));
  const drop = pole ? Math.min(17.5, base[1] - 1.35) : base[1] - 1.35;
  const y = Math.min(unit.front, Math.max(drop, defender.pos[1] - .16,
    focus ? Math.max(focus.y, split?.y ?? focus.y) + margin : 0));
  if (!focus) return { goal: [center, y] };
  const weight = split ? clamp(.55 + (best.grade - next.grade) * .045, .55, .70) : 1;
  const midpoint = focus.aheadX * weight + (split || focus).aheadX * (1 - weight);
  const helpingWide = post && Math.abs(midpoint - center) > third * .64;
  const shade = helpingWide ? .46 : best.edge > 1.2 || best.held ? .58 : .88;
  const x = clamp(center + (midpoint - center) * shade,
    Math.max(FIELD.left + .55, left - 1.25), Math.min(FIELD.right - .55, right + 1.25));
  return { goal: [x, y], focus, split };
}

function matchCap(unit, defender, focus, next, keepSplit = false) {
  const base = zoneAnchor(defender.player, defender.coverage.zone);
  const split = next && (keepSplit || Math.abs(next.aheadX - focus.aheadX) >= 3.1) ? next : undefined;
  const x = focus.aheadX + (split ? clamp((split.aheadX - focus.aheadX) * .30, -2.65, 2.65) : 0);
  const margin = .9 + Math.min(1.9, Math.max(0, focus.vy * .19));
  const y = Math.min(unit.front, Math.max(base[1] - 1.35, defender.pos[1] - .16,
    Math.max(focus.y, split?.y ?? focus.y) + margin));
  return { focus, split, goal: [clamp(x, FIELD.left + .55, FIELD.right - .55), y] };
}

const takingVertical = (defender, threat) => defender?.matched === threat.id && inPhase(defender, threat);
// An accelerating receiver can get past a defender who is only briefly ahead.
const takingWheel = (defender, threat) => takingVertical(defender, threat)
  && defender.pos[1] - threat.y + ((defender.velocity?.[1] || 0) - threat.vy) * .16 >= .12;

function readPoach(unit, safety, two, three, threats) {
  const helper = unit.units.find(other => other.coverage.key === "poach");
  const taking = three && takingVertical(helper, three);
  const release = unit.tracks.get(unit.poachWheel);
  const out = release?.branch === "out";
  const waiting = release?.athlete.player.path.length && !release.athlete.isBlocking && (!release.branch || out);
  if (three && !taking) {
    // Retain the seam the safety was already capping while shading the new wheel.
    if (out && two && safety.coverage.focus === two.id) return matchCap(unit, safety, two, three);
    return matchCap(unit, safety, three, two);
  }
  if (!two && !three) return;
  let decision;
  if (two?.branch === "up" && (!waiting || taking)) decision = { match: two, reason: "No. 2 vertical carry" };
  else if (two) decision = matchCap(unit, safety, two);
  else decision = capRead(unit, safety, threats.filter(threat => threat !== three));
  if (taking && (safety.coverage.focus === three.id || out && safety.coverage.split === three.id)) {
    decision.handoffs = [{ helper, threat: three }];
  }
  return decision;
}

function readBoxSafety(unit, safety, verticals, threats) {
  if (!verticals.length) return;
  const corner = unit.units.find(other => other.coverage.key === "boxOutside" && other.coverage.side === safety.coverage.side);
  const sign = safety.coverage.side === "left" ? -1 : 1;
  const inside = verticals.filter(threat => threat.id !== corner?.matched)
    .sort((a, b) => sign * (a.aheadX - b.aheadX))[0];
  const previous = verticals.find(threat => threat.id === safety.coverage.focus);
  const exchanged = previous && takingVertical(corner, previous);
  // A corner can declare the route before reaching it. Keep the safety on top during that overlap.
  const focus = previous && !exchanged ? previous : inside || verticals.find(threat => !takingVertical(corner, threat));
  let decision;
  if (focus?.branch === "up" && focus === inside && (!corner || corner.matched)) {
    decision = { match: focus, reason: "Box inside vertical" };
  } else if (focus) decision = matchCap(unit, safety, focus, inside);
  else decision = capRead(unit, safety, threats.filter(threat => !takingVertical(corner, threat)));
  if (exchanged) decision.handoffs = [{ helper: corner, threat: previous }];
  return decision;
}

function readRipPost(unit, safety, keys, threats) {
  if (!keys.length) return;
  const { focus: priorFocus, split: priorSplit } = safety.coverage;
  const wheel = unit.tracks.get(unit.ripWheel)?.turnedUp && keys.find(threat => threat.id === unit.ripWheel);
  const reads = keys.map(threat => ({ threat, helper: unit.units.find(other => threat === wheel
    ? other.coverage.key === "ripSeam" && other.coverage.side === unit.read.strong && other.coverage.fastThree && takingWheel(other, threat)
    : ["ripCorner", "ripSeam", "ripHook"].includes(other.coverage.key) && takingVertical(other, threat)) }));
  const open = reads.filter(read => !read.helper).map(read => read.threat);
  const focus = open.find(threat => threat.id === priorFocus) || open[0];
  const decision = focus ? matchCap(unit, safety, focus, open.find(threat => threat !== focus), Boolean(wheel))
    : capRead(unit, safety, threats.filter(threat => !keys.includes(threat)));
  decision.handoffs = reads.filter(({ threat, helper }) => helper && (threat.id === priorFocus || wheel && threat.id === priorSplit));
  return decision;
}

function readMatchCap(unit, defender, threats) {
  const { pattern, checks, strong } = unit.read;
  const { key, side } = defender.coverage;
  // These are the trips and bunch checks. Other formations retain their normal zone landmarks.
  const group = unit.read[strong];
  if (group.length !== 3 || !["poach", "stubbie", "box", "ripLiz", "palms"].includes(pattern)
    || side !== strong && !["poach", "ripPost"].includes(key)) return;
  const verticals = threats.filter(threat => (threat.vertical || threat.carrying) && group.some(player => player.id === threat.id));
  const two = verticals.find(threat => threat.id === group[1].id);
  const three = verticals.find(threat => threat.id === group[2].id);
  if (key === "poach" && three) return matchCap(unit, defender, three);
  if (key === "quarterSafety" && pattern === "poach" && checks) return readPoach(unit, defender, two, three, threats);
  if (key === "boxInside") return readBoxSafety(unit, defender, verticals, threats);
  if (key === "ripPost") return readRipPost(unit, defender, [three, two].filter(Boolean), threats);
  if (key === "specialSafety" && (three || two)) return matchCap(unit, defender, three || two, two);
  if (key === "palmsSafety" && two) return matchCap(unit, defender, two);
}

function zoneSide(job) {
  return job.zone?.endsWith("Left") ? "left" : job.zone?.endsWith("Right") ? "right" : job.side;
}

function flatRead(unit, defender, threats) {
  const { coverage: job } = defender;
  const base = zoneAnchor(defender.player, job.zone);
  const sideName = zoneSide(job);
  const sign = sideName === "left" ? -1 : 1;
  const side = threats.filter(threat => (threat.aheadX - unit.read.center) * sign > 6.15
    && Math.abs(threat.x - base[0]) < 12.4);
  const flat = side.filter(threat => threat.y >= -2.0 && threat.y <= 6
    && (threat.vx * sign > 1.5 || threat.branch === "out" || !threat.vertical && threat.y >= 2 && Math.abs(threat.x - base[0]) < 5.2))
    .sort((a, b) => range(base, a) - range(base, b))[0];
  if (job.technique === "hardFlat" || job.technique === "cloud") {
    if (flat) return { focus: flat, goal: [base[0] * .19 + flat.aheadX * .81, Math.max(1.0, flat.y + .7)] };
    const first = unit.read[sideName][0]?.id;
    const outsideRelease = side.find(threat => threat.vertical && Math.abs(threat.x - base[0]) <= 6.5
      && (job.technique !== "cloud" || threat.id === first));
    if (job.technique === "cloud" && outsideRelease) {
      return { focus: outsideRelease, goal: [base[0] * .42 + outsideRelease.x * .58,
        Math.min(8.2, Math.max(base[1], outsideRelease.y - .58))] };
    }
    return { goal: outsideRelease ? [base[0] * .65 + outsideRelease.x * .35, Math.min(7.3, Math.max(base[1], outsideRelease.y + .75))] : base };
  }
  const curl = side.filter(threat => threat.y >= 5.25 && threat.y <= 12.5 && Math.abs(threat.x - base[0]) < 7.4
    && !(threat.branch === "out" && threat === flat))
    .sort((a, b) => range(base, a) - range(base, b))[0];
  if (curl) {
    const width = flat ? curl.aheadX * .68 + flat.aheadX * .32 : curl.aheadX;
    return { focus: curl, goal: [width * .68 + base[0] * .32, Math.max(4.3, Math.min(10.8, curl.y - .75))] };
  }
  return flat ? { focus: flat, goal: [flat.aheadX * .72 + base[0] * .28, Math.max(2.2, flat.y + 2.55)] } : { goal: base };
}

function underneathCarry(unit, defender, threats, decisions) {
  const job = defender.coverage;
  const side = zoneSide(job);
  const id = unit.read[side][1]?.id;
  const sign = side === "left" ? -1 : 1;
  const key = threats.find(threat => threat.id === id && threat.vertical
    && (threat.aheadX - unit.read.center) * sign >= 1.6 && Math.abs(threat.aheadX - unit.read.center) < 17.7);
  if (!key || key.id === job.seamPassed) return flatRead(unit, defender, threats);
  const help = key.y >= 9.5 && unit.units.find(other => other !== defender && deepJob(other.coverage)
    && (decisions.get(other)?.focus?.id === id || trueMatch(other) === id) && inPhase(other, key));
  if (help) {
    job.seamPassed = id;
    return flatRead(unit, defender, threats.filter(threat => threat.id !== id));
  }
  return { focus: key, carry: true, goal: [key.aheadX - sign * .56, Math.max(4.65, key.y - .62)] };
}

function robberRead(unit, defender, threats) {
  const base = zoneAnchor(defender.player, defender.coverage.zone);
  const breaker = threats.filter(threat => threat.y >= 3.25 && threat.y <= 15.6 && Math.abs(threat.x - base[0]) <= 11
    && Math.abs(threat.vx) >= 2.6 && (threat.branch === "under" || (threat.x - unit.read.center) * threat.vx < -1.8))
    .sort((a, b) => range(base, a) - range(base, b))[0];
  return breaker ? { focus: breaker, goal: [breaker.aheadX, Math.max(3.05, breaker.y - .65)] } : { goal: base };
}

function wallCanTake(wall, threat) {
  return !wall.blocked && Math.abs(wall.pos[0] - threat.x) <= 3.8 && Math.abs(wall.pos[1] - threat.y) <= 3.6;
}

export function canCarryBoxVertical(defender, track) {
  const [x, y] = track.athlete.pos;
  const [zoneX] = zoneAnchor(defender.player, defender.coverage.zone);
  return Math.abs(x - zoneX) <= 5.65 && wallCanTake(defender, { x, y });
}

const byID = (a, b) => a < b ? -1 : a > b ? 1 : 0;
const installedHook = wall => wall.coverage?.key === "ripHook" && wall.coverage.technique === "wall";
const homeOf = wall => zoneAnchor(wall.player, wall.coverage.zone);

export function startHookExchanges(defense, onHookExchange) {
  const hooks = defense.filter(installedHook).sort((a, b) => byID(a.player.id, b.player.id));
  return hooks.length ? { hooks, last: new Map(), onHookExchange } : null;
}

// Both hooks run the same installed rule on the previous distribution and this
// sample. A new focus in decisions is a reservation, never evidence of leverage.
function hookReason(helper, threat, dx, decisions) {
  if (!helper) return "no compatible hook";
  if (helper.matched) return "locked";
  if (helper.blocked) return "blocked";
  if (helper.coverage.focus && helper.coverage.focus !== threat.id) return "occupied";
  if (decisions.has(helper)) return "reserved";
  if (!wallCanTake(helper, threat)) return "out of reach";
  const offset = Math.abs(threat.aheadX - homeOf(helper)[0]);
  return offset < 4.6 && offset < Math.abs(dx) ? "ready" : "outside overlap";
}

function reportHook(unit, event, decisions, time, emit) {
  const { source, helper, threat, state, reason } = event;
  const from = source.player.id;
  const to = helper?.player.id ?? null;
  const id = source.coverage.focus;
  const inRange = threat ? wallCanTake(source, threat) : null;
  const key = [id, to, state, reason, inRange].join(":");
  const { last, onHookExchange } = unit.hooks;
  if (last.get(from) === key) return;
  last.set(from, key);
  const name = unit.label(source.player);
  const help = helper ? unit.label(helper.player) : null;
  if (state === "committed") {
    emit(unit, time, name + " passed the crosser " + threat.label + " to " + help + " in range.", [[to, id]]);
  } else if (state === "retained") {
    const detail = help ? help + " is " + reason : "No opposite hook on this check";
    emit(unit, time, name + " stayed with crosser " + threat.label + ". " + detail + "."
      + (inRange ? "" : " The crosser is beyond his reach."), [[from, id]]);
  } else if (state === "released") {
    // A focused Film link to the old carrier would show a responsibility that just ended.
    const other = decisions.get(helper)?.focus;
    const detail = other ? " " + help + " is on " + other.label + "." : "";
    emit(unit, time, name + " reached the carry limit on " + threat.label + ". No handoff." + detail,
      other ? [[to, other.id]] : []);
  }
  if (!onHookExchange) return;
  const tick = Math.round(time * 60);
  const after = wall => decisions.get(wall)?.focus?.id ?? wall?.matched ?? null;
  onHookExchange({
    exchangeID: [from, to, id, tick].join(":"), source: from, recipient: to, receiver: id,
    rule: "ripLiz", version: HOOK_EXCHANGE_VERSION, tick, observedTick: threat ? tick : null,
    availableTick: threat ? tick : null, state, reason, sourceInRange: inRange,
    recipientInRange: helper && threat ? wallCanTake(helper, threat) : null,
    before: [id, helper?.matched ?? helper?.coverage.focus ?? null], after: [after(source), after(helper)],
    position: threat ? [threat.x, threat.y] : null, velocity: threat ? [threat.vx, threat.vy] : null,
    sourcePosition: [...source.pos], recipientPosition: helper ? [...helper.pos] : null,
    goals: [source, helper].map(wall => decisions.get(wall)?.goal?.slice() ?? null)
  });
}

function planHooks(unit, threats, decisions, claimed, matchedInReach, take) {
  const { hooks } = unit.hooks;
  const changes = [];
  for (const source of hooks) {
    const job = source.coverage;
    const threat = threats.find(t => t.id === job.focus);
    const helper = hooks.find(other => other.coverage.side !== job.side);
    if (!source.matched && job.focus && !threat) {
      changes.push({ source, helper, state: "unknown", reason: "no current threat sample" });
      continue;
    }
    if (!threat || source.matched || decisions.has(source) || claimed.has(threat.id)
      || threat.y > 11.8 || !crossing(threat) || matchedInReach(threat)) continue;
    const base = homeOf(source);
    const dx = threat.x - base[0];
    const leaving = Math.abs(dx) > 5.7 && dx * threat.vx > 1.8;
    const reason = leaving && hookReason(helper, threat, dx, decisions);
    const inward = threat.vx * (job.side === "left" ? 1 : -1) > 0;
    const carry = inward && threat.y >= 1.9 && Math.abs(dx) <= 13.2;
    if (reason === "ready") take(helper, threat, homeOf(helper));
    else if (carry) take(source, threat, base, leaving);
    if (leaving && (inward || reason === "ready")) changes.push({ source, helper, threat, reason,
      state: reason === "ready" ? "committed" : carry ? "retained" : "released" });
  }
  for (const hook of hooks) {
    if (!changes.some(event => event.source === hook)) unit.hooks.last.delete(hook.player.id);
  }
  return changes;
}

function assignWalls(unit, walls, threats, decisions, time, emit) {
  const claimed = new Set();
  const matchedInReach = threat => unit.defense.some(other => trueMatch(other) === threat.id && wallCanTake(other, threat));
  const take = (wall, threat, base, waitingForHook = false) => {
    if (!threat) {
      decisions.set(wall, { goal: base });
      return;
    }
    claimed.add(threat.id);
    const hip = Math.sign(unit.read.center - threat.x) * .58;
    const width = waitingForHook ? 10.75 : 7.15;
    decisions.set(wall, { focus: threat, waitingForHook, goal: [
      clamp(threat.aheadX + hip, base[0] - width, base[0] + width),
      Math.max(3.45, Math.min(12.25, threat.y + (threat.vertical ? -.65 : .43)))
    ] });
  };
  const changes = unit.hooks && planHooks(unit, threats, decisions, claimed, matchedInReach, take);
  for (const wall of walls) {
    if (decisions.has(wall) || unit.hooks && installedHook(wall)) continue;
    const previous = threats.find(threat => threat.id === wall.coverage.focus);
    if (!previous || claimed.has(previous.id)) continue;
    const base = zoneAnchor(wall.player, wall.coverage.zone);
    const dx = previous.x - base[0];
    if (previous.y > 11.8 || !crossing(previous)) continue;
    const ripHook = unit.holdRipCrossers && wall.coverage.key === "ripHook";
    if (ripHook && matchedInReach(previous)) continue;
    const leaving = Math.abs(dx) > 5.7 && dx * previous.vx > 1.8;
    const handoff = leaving && walls.find(other => {
      if (unit.hooks && installedHook(other)) return false;
      if (other === wall || decisions.has(other) || !wallCanTake(other, previous)) return false;
      const home = zoneAnchor(other.player, other.coverage.zone);
      const busy = other.coverage.focus && other.coverage.focus !== previous.id;
      return !busy && Math.abs(previous.aheadX - home[0]) < 4.6 && Math.abs(previous.aheadX - home[0]) < Math.abs(dx);
    });
    if (handoff) take(handoff, previous, zoneAnchor(handoff.player, handoff.coverage.zone));
    else if (ripHook && previous.y >= 1.9 && Math.abs(dx) <= 13.2
      && previous.vx * (wall.coverage.side === "left" ? 1 : -1) > 0) {
      // Keep ownership through the overlap while the receiving hook is occupied or out of reach.
      take(wall, previous, base, leaving);
    }
  }
  // Resolve overlapping Rip/Liz landmarks with the existing wall score.
  // Historical film and other calls still allocate in their original order.
  const bids = unit.hooks && [];
  for (const wall of walls) {
    if (decisions.has(wall)) continue;
    const job = wall.coverage;
    const base = zoneAnchor(wall.player, job.zone);
    const candidates = threats.filter(threat => {
      const staying = threat.id === job.focus;
      const ceiling = staying ? 12.1 : 10.3;
      const lateral = Math.abs((staying ? threat.x : threat.aheadX) - base[0]);
      return !claimed.has(threat.id) && threat.y >= 1.9 && threat.y < ceiling && lateral <= (staying ? 7.85 : 5.65)
        && !matchedInReach(threat);
    });
    const score = threat => Math.abs(threat.aheadX - base[0]) + Math.abs(threat.y - base[1]) * .36 - (job.focus === threat.id ? 1.35 : 0);
    if (bids) {
      for (const threat of candidates) bids.push({ wall, threat, base, score: score(threat) });
    } else {
      candidates.sort((a, b) => score(a) - score(b));
      take(wall, candidates[0], base);
    }
  }
  if (!bids) return;
  bids.sort((a, b) => a.score - b.score || byID(a.wall.player.id, b.wall.player.id) || byID(a.threat.id, b.threat.id));
  for (const { wall, threat, base } of bids) {
    if (!decisions.has(wall) && !claimed.has(threat.id)) take(wall, threat, base);
  }
  for (const wall of walls) if (!decisions.has(wall)) take(wall, null, homeOf(wall));
  for (const event of changes) reportHook(unit, event, decisions, time, emit);
}

function recordPass(unit, defender, support, released, time, emit, deep) {
  const key = defender.player.id + ":" + support.player.id + ":" + released.id;
  if (unit.releases.has(key)) return;
  unit.releases.add(key);
  emit(unit, time, unit.label(defender.player) + " passed " + (deep ? released.label + " over the top" : "the crosser " + released.label)
    + " to " + unit.label(support.player) + ".", [[support.player.id, released.id]]);
}

function readWheelHelp(unit, threats, time, emit) {
  const { index, safety: safetyKey, trap } = unit.wheelMatch;
  for (const safety of unit.units) {
    const job = safety.coverage;
    if (job.key !== safetyKey || job.technique !== "cap") continue;
    const group = unit.read[job.side];
    const primary = group[index - 1];
    const wheelID = group[index]?.id;
    const wheel = unit.tracks.get(wheelID)?.turnedUp && threats.find(threat => threat.id === wheelID && (threat.vertical || threat.carrying));
    if (!wheel || safety.matched !== primary?.id) {
      job.wheelHelp = null;
      continue;
    }
    const teammate = unit.units.find(other => other.coverage.key === trap && other.coverage.side === job.side);
    if (takingWheel(teammate, wheel)) {
      if (job.wheelHelp === wheel.id) recordPass(unit, safety, teammate, wheel, time, emit, true);
      job.wheelHelp = null;
    } else {
      job.wheelHelp = wheel.id;
      const key = safety.player.id + ":wheel:" + wheel.id;
      if (unit.releases.has(key)) continue;
      unit.releases.add(key);
      emit(unit, time, unit.label(safety.player) + " shades " + wheel.label + "'s wheel while carrying " + primary.label + ".",
        [[safety.player.id, primary.id], [safety.player.id, wheel.id]]);
    }
  }
}

function recordRead(unit, defender, decision, decisions, threats, time, emit) {
  const job = defender.coverage;
  const { focus, split } = decision;
  const previous = job.focus;
  job.focus = focus?.id || null;
  job.split = split?.id || null;
  job.goal = decision.goal;
  if (decision.waitingForHook && !unit.hooks) {
    const note = defender.player.id + ":wall:" + focus.id;
    if (!unit.releases.has(note)) {
      unit.releases.add(note);
      emit(unit, time, unit.label(defender.player) + " stayed with crosser " + focus.label + " while waiting for hook help.",
        [[defender.player.id, focus.id]]);
    }
  }
  if (decision.carry) {
    job.last = "Underneath carry · " + focus.label;
    const key = defender.player.id + ":underneath:" + focus.id;
    if (!unit.releases.has(key)) {
      unit.releases.add(key);
      emit(unit, time, unit.label(defender.player) + " carried " + focus.label + " underneath.", [[defender.player.id, focus.id]]);
    }
  } else if (job.technique === "seamCarry") job.last = "";
  if (!decision.calledMatch && previous && previous !== job.focus) {
    const released = threats.find(threat => threat.id === previous);
    const support = released && unit.defense.find(other => {
      if (other === defender) return false;
      const taking = decisions.get(other)?.focus?.id === previous || trueMatch(other) === previous;
      if (!taking) return false;
      if (deepJob(job) || deepJob(other.coverage)) {
        return (deepJob(other.coverage) || trueMatch(other) === previous) && released.deep && inPhase(other, released);
      }
      if (unit.hooks && (installedHook(defender) || installedHook(other))) return false;
      return job.technique === "wall" && other.coverage?.technique === "wall" && crossing(released) && wallCanTake(other, released);
    });
    if (support) recordPass(unit, defender, support, released, time, emit, deepJob(support.coverage) || deepJob(job));
  }
  if (!deepJob(job) || !focus) return;
  const label = unit.label(defender.player);
  const middle = job.technique === "pole";
  const landmark = ZONES[job.zone]?.name?.toLowerCase() || "deep zone";
  job.last = split ? "Midpoint · " + focus.label + " and " + split.label
    : (middle ? "Middle pole · " : "Deep cap · ") + focus.label;
  // Keep one review clip per read. A close pair can trade priority from sample to sample.
  const note = defender.player.id + ":" + [focus.id, split?.id].filter(Boolean).sort().join(",");
  if (unit.releases.has(note)) return;
  unit.releases.add(note);
  const links = [[defender.player.id, focus.id]];
  if (split) links.push([defender.player.id, split.id]);
  const read = split ? " stayed over " + focus.label + " and " + split.label : " capped " + focus.label;
  const text = label + read + (middle ? " from the middle pole." : " in the " + landmark + ".");
  emit(unit, time, text, links);
}

export function readZoneAssignments(unit, time, emit, commit) {
  const threats = readThreats(unit, time);
  if (unit.wheelMatch) readWheelHelp(unit, threats, time, emit);
  const decisions = new Map();
  const walls = [];
  const seams = [];
  const middle = [];
  for (const defender of unit.units) {
    if (defender.matched) continue;
    const job = defender.coverage;
    const exchange = unit.matchExchanges && job.technique === "cap" && readMatchCap(unit, defender, threats);
    for (const { helper, threat } of exchange?.handoffs || []) recordPass(unit, defender, helper, threat, time, emit, true);
    if (exchange?.match) {
      commit(unit, defender, unit.tracks.get(exchange.match.id), time, exchange.reason);
      continue;
    }
    if (exchange) decisions.set(defender, { ...exchange, calledMatch: true });
    else if (unit.coordinatedCaps && (job.technique === "pole" || job.technique === "cap" && job.zone === "deep")) middle.push(defender);
    else if (deepJob(job)) decisions.set(defender, capRead(unit, defender, threats));
    else if (job.technique === "wall") walls.push(defender);
    else if (job.technique === "seamCarry") seams.push(defender);
    else if (job.technique === "robber") decisions.set(defender, robberRead(unit, defender, threats));
    else if (["hardFlat", "curlFlat", "cloud"].includes(job.technique)) decisions.set(defender, flatRead(unit, defender, threats));
  }
  for (const defender of middle) decisions.set(defender, capRead(unit, defender, threats, decisions));
  assignWalls(unit, walls, threats, decisions, time, emit);
  for (const defender of seams) decisions.set(defender, underneathCarry(unit, defender, threats, decisions));
  for (const [defender, decision] of decisions) recordRead(unit, defender, decision, decisions, threats, time, emit);
}
