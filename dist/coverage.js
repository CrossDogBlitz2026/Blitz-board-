import { DEFENSIVE_CALLS, MATCH_RULES, ZONE_TECHNIQUES, zoneAnchor, zoneTechnique } from "./defense-book.js?rev=76";
import { canCarryBoxVertical, readZoneAssignments, startHookExchanges } from "./coverage-reads.js?rev=82";
import { matchReceiver, receiverDistribution } from "./motion.js?rev=82";
import { FIELD, gameSituation, shiftedPlayer } from "./situation.js?rev=82";

const clamp = (n, low, high) => Math.max(low, Math.min(high, n));
const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const sideOf = value => value < 0 ? "left" : "right";
const direction = side => side === "left" ? -1 : 1;
const namedSide = side => side === "left" ? "Left" : "Right";
const otherSide = side => side === "left" ? "right" : "left";
const wheelMatches = {
  palms: { index: 1, safety: "palmsSafety", trap: "palmsCorner", name: "Palms" },
  stubbie: { index: 2, safety: "specialSafety", trap: "specialApex", name: "Special" }
};

function formationRead(play) {
  const { left, right } = receiverDistribution(play.offense);
  const center = play.offense.find(player => player.id === "C").x;
  const strong = left.length > right.length ? "left" : right.length > left.length ? "right"
    : play.hash === "right" ? "left" : "right";
  const group = strong === "left" ? left : right;
  const weakCount = strong === "left" ? right.length : left.length;
  const trips = group.length === 3 && weakCount <= 1;
  const bunch = group.length === 3 && Math.abs(group[0].x - group[2].x) <= 7.25;
  const pattern = DEFENSIVE_CALLS[play.defenseCall]?.pattern;
  const checks = pattern === "box" ? bunch : pattern === "poach" || pattern === "stubbie" ? trips : false;
  return { left, right, strong, center, pattern, checks,
    text: pattern === "box" || pattern === "poach" || pattern === "stubbie"
      ? checks ? namedSide(strong) + (pattern === "box" ? " bunch · Box check" : " trips · " + (pattern === "poach" ? "Poach check" : "Special check"))
        : (pattern === "box" ? "Bunch absent" : "3×1 absent") + " · Quarters rules"
      : "" };
}

export function alignCoverage(play) {
  if (!["stubbie", "box"].includes(DEFENSIVE_CALLS[play.defenseCall]?.pattern)) return play.defense;
  const read = formationRead(play);
  const trips = read[read.strong];
  const sign = direction(read.strong);
  return play.defense.map(player => {
    if (!["apex", "inside", "weakHook"].includes(player.coverageSlot) || player.kind !== "zone"
      || (player.fixedAlignment ?? Boolean(player.path.length))) return player;
    const apex = player.coverageSlot === "apex";
    const x = player.coverageSlot === "weakHook" ? read.checks ? -sign * 5.2 : -4.0 : !read.checks ? (apex ? -6.8 : 3.1)
      : apex ? trips[1].x - read.center + sign * 1.35 : (trips[2].x - read.center) * .76;
    const aligned = clamp(read.center + x, FIELD.left + .55, FIELD.right - .55);
    return player.path.length ? shiftedPlayer(player, aligned - player.x) : { ...player, x: aligned };
  });
}

export function checkMotionCoverage(play, motion) {
  if (!motion?.hold || play.motion.response === "hold") return motion;
  const shifted = { ...play, offense: motion.offense, defense: motion.defense };
  const read = formationRead(shifted);
  if (!["box", "stubbie"].includes(read.pattern) || !read.checks && !formationRead(play).checks) return motion;

  const target = alignCoverage(shifted);
  const atSet = motion.frame(-motion.hold).defense;
  const starts = new Map();
  const defense = motion.defense.map((player, index) => {
    if (target[index] === player) return player;
    const [from] = atSet[index];
    const reach = player.speed * motion.hold;
    const snap = from + clamp(target[index].x - from, -reach, reach);
    if (from === snap && player.x === snap) return player;
    starts.set(index, from);
    return shiftedPlayer(player, snap - player.x);
  });
  if (!starts.size) return motion;

  // Move from the observed set position during the time remaining before the snap.
  const calls = [...motion.calls, {
    time: -motion.hold, text: "Underneath defenders adjusted after the set · " + read.text + "."
  }].sort((a, b) => a.time - b.time);
  return {
    ...motion, defense, calls,
    frame(time) {
      const frame = motion.frame(time);
      if (time <= -motion.hold) return frame;
      const remaining = clamp(-time / motion.hold, 0, 1);
      for (const [index, from] of starts) {
        const { x } = defense[index];
        frame.defense[index][0] = x + (from - x) * remaining;
      }
      return frame;
    }
  };
}

function bookJob(player, read) {
  const slot = player.coverageSlot;
  const side = slot?.startsWith("left") ? "left" : slot?.startsWith("right") ? "right"
    : slot === "apex" || slot === "inside" ? read.strong
      : slot === "weakHook" && read.checks ? otherSide(read.strong) : sideOf(player.x - read.center);
  const zone = player.zone;
  const roles = slot?.endsWith("Corner") ? "corner" : slot?.endsWith("Safety") ? "safety"
    : slot?.endsWith("Seam") ? "seam" : slot;
  const flank = zoneBase => zoneBase + namedSide(side);
  const role = (key, name, landmark = zone) => ({ key, name, side, zone: landmark });
  const matchKey = player.matchRule || (player.match ? "vertical" : "call");
  if (matchKey === "off") return role("zone", null);
  if (matchKey !== "call" && MATCH_RULES[matchKey]) return { ...role(matchKey, MATCH_RULES[matchKey].name), target: matchReceiver(player.match, read) };
  if (!slot) return role("zone", null);

  if (read.pattern === "palms") return role(roles === "corner" ? "palmsCorner" : "palmsSafety", roles === "corner" ? "No. 2 out or No. 1 up" : "No. 2 up or cap No. 1");
  if (read.pattern === "ripLiz") {
    if (slot === "post") return role("ripPost", "Deep post · protect inside seams");
    if (slot?.endsWith("Hook")) return role("ripHook", "Wall crossers · carry seam on fast No. 3");
    return role(roles === "seam" ? "ripSeam" : "ripCorner", roles === "seam" ? "Carry No. 2 · push fast No. 3" : "No. 1 up · replace on under");
  }
  if (slot === "weakHook" && read.checks) return role("zone", "Weak hook · back and crossers", flank("hook"));
  const onStrongSide = side === read.strong;
  if (read.checks && read.pattern === "poach" && !onStrongSide) {
    return roles === "safety" ? role("poach", "Poach trips No. 3 vertical") : role("quarterLock", "Lock backside No. 1");
  }
  if (read.checks && read.pattern === "stubbie" && onStrongSide) {
    if (roles === "corner") return role("quarterLock", "Lock trips No. 1");
    if (roles === "safety") return role("specialSafety", "Top No. 3 or exchange to No. 2");
    if (roles === "apex") return role("specialApex", "Read No. 3 out · carry No. 2", flank("curl"));
    if (roles === "inside") return role("zone", "Wall the trips crossers", flank("hook"));
  }
  if (read.checks && read.pattern === "box" && onStrongSide) {
    if (roles === "corner") return role("boxOutside", "Box · outside vertical");
    if (roles === "safety") return role("boxInside", "Box · inside vertical");
    if (roles === "apex") return role("boxOut", "Box · first short out", flank("flat"));
    if (roles === "inside") return role("boxIn", "Box · first short in", flank("hook"));
  }
  if (roles === "corner") return role("quarterCorner", "Carry No. 1 vertical");
  if (roles === "safety") return role("quarterSafety", "Carry No. 2 vertical · help over No. 1");
  return role("zone", null);
}

export function coveragePlan(play) {
  const read = formationRead(play);
  const jobs = new Map(play.defense.filter(player => player.kind === "zone").map(player => {
    const job = bookJob(player, read);
    const technique = zoneTechnique(player, job.zone);
    return [player.id, { ...job, technique, name: job.name || ZONE_TECHNIQUES[technique].name }];
  }));
  return { read, jobs };
}

export function startCoverage(play, offense, defense, events, label,
  { legacyReads = false, coordinatedCaps = true, matchExchanges = coordinatedCaps && !legacyReads,
    boxCarryNeedsLeverage = matchExchanges, readPoachWheels = matchExchanges, holdRipCrossers = matchExchanges,
    hookExchanges = holdRipCrossers, onHookExchange,
    readPalmsWheels = matchExchanges, readSpecialWheel = matchExchanges, readRipWheel = matchExchanges } = {}) {
  const { read, jobs } = coveragePlan(play);
  const tracks = new Map(offense.filter(athlete => ["receiver", "back"].includes(athlete.player.role)).map(athlete =>
    [athlete.player.id, { athlete, at: [...athlete.pos], vx: 0, vy: 0, branch: null }]));
  for (const athlete of defense) {
    const job = jobs.get(athlete.player.id);
    if (job) athlete.coverage = legacyReads ? { ...job, peak: 0, target: null, last: "" }
      : { ...job, focus: null, goal: null, last: "" };
  }
  const notes = [];
  if (read.text) emit({ notes, events }, 0, read.text + ".", []);
  const { front, goal } = gameSituation(play);
  const poachWheel = readPoachWheels && read.pattern === "poach" && read.checks ? read[read.strong][2].id : null;
  const ripWheel = readRipWheel && read.pattern === "ripLiz" && read[read.strong].length === 3 ? read[read.strong][2].id : null;
  const wheelMatch = (readPalmsWheels && read.pattern === "palms" || readSpecialWheel && read.pattern === "stubbie" && read.checks)
    ? wheelMatches[read.pattern] : null;
  const wheelRoutes = wheelMatch && new Set([read.left[wheelMatch.index]?.id, read.right[wheelMatch.index]?.id]);
  return { read, tracks, defense, units: defense.filter(athlete => athlete.coverage), notes, events, label, clock: 0,
    front, goal, legacyReads, coordinatedCaps, matchExchanges, boxCarryNeedsLeverage, poachWheel, ripWheel, wheelMatch, wheelRoutes,
    hooks: hookExchanges && holdRipCrossers && read.pattern === "ripLiz" ? startHookExchanges(defense, onHookExchange) : null,
    holdRipCrossers: holdRipCrossers && read.pattern === "ripLiz", releases: new Set() };
}

function emit(unit, time, text, links) {
  const event = { time, text, links };
  unit.notes.push(event);
  unit.events.push(event);
}

function declare(unit, track, elapsed, threshold, time) {
  const { athlete } = track;
  const [x, y] = athlete.pos;
  track.vx = track.vx * .32 + (x - track.at[0]) / elapsed * .68;
  track.vy = track.vy * .32 + (y - track.at[1]) / elapsed * .68;
  track.at = [x, y];
  if (athlete.isBlocking || !athlete.player.path.length || time < athlete.routeHeldUntil) return;
  const from = athlete.player.x;
  const side = direction(sideOf(from - unit.read.center));
  const shift = (x - from) * side;
  const lateral = track.vx * side;
  if (!track.branch && y <= 5.65 && Math.abs(lateral) > 2.65 && Math.abs(lateral) > track.vy * 1.05) {
    if (shift >= .77 && lateral > 0) track.branch = "out";
    if (shift <= -.85 && lateral < 0 && y > .1) track.branch = "under";
  }
  if (!track.branch && y >= threshold && (unit.legacyReads || track.vy > Math.max(1.3, Math.abs(track.vx) * .62))) track.branch = "up";
  if (!track.branch && y >= 1.8 && Math.hypot(track.vx, track.vy) < 1.3) track.branch = "sit";
  // Keep the out release and observe the turn as a separate read.
  if (track.turnedUp || track.branch !== "out" || athlete.chip
    || !(y >= Math.min(3.6, threshold) && track.vy > Math.max(3, Math.abs(track.vx) * 1.25))) return;
  const { id } = athlete.player;
  const wheelMatch = unit.wheelRoutes?.has(id) && unit.wheelMatch;
  const seam = id === unit.ripWheel && unit.units.find(defender => defender.coverage.key === "ripSeam"
    && defender.coverage.side === unit.read.strong && defender.coverage.fastThree && defender.matched === id);
  if (id !== unit.poachWheel && !wheelMatch && !seam) return;
  track.turnedUp = true;
  const defender = seam || (wheelMatch && unit.units.find(p => p.coverage.key === wheelMatch.trap && p.matched === id));
  if (defender) {
    const read = seam ? "fast No. 3 push" : wheelMatch.name + " trap";
    emit(unit, time, unit.label(defender.player) + " turns with " + athlete.player.label + " after the " + read + ".",
      [[defender.player.id, id]]);
  }
}

function receiver(unit, id) {
  const track = unit.tracks.get(id);
  return track && !track.athlete.isBlocking && track.athlete.player.path.length ? track : null;
}

const short = track => ["out", "under", "sit"].includes(track?.branch);
const targetLabel = track => track.athlete.player.label;

function commit(unit, defender, track, time, why) {
  if (!track || defender.matched) return;
  const id = track.athlete.player.id;
  defender.matched = id;
  defender.coverage.last = why + " · " + targetLabel(track);
  emit(unit, time, unit.label(defender.player) + " on " + targetLabel(track) + " · " + why + ".", [[defender.player.id, id]]);
}

function receiveFastThree(unit, side, third, time) {
  if (time > 1.47) return null;
  if (third?.branch === "out") return third;
  const back = receiver(unit, "RB");
  if (!back || back.athlete.player.role !== "back") return null;
  const sign = direction(side);
  const [x, y] = back.athlete.pos;
  return (x - unit.read.center) * sign > 6.1 && back.vx * sign >= 3.4 && y <= 4.8 ? back : null;
}

function matchPlayCall(unit, defender, time) {
  const job = defender.coverage;
  const { side, key } = job;
  const group = unit.read[side];
  const [one, two, three] = group.map(player => receiver(unit, player.id));
  const match = (track, reason) => commit(unit, defender, track, time, reason);
  const staysUp = track => track && (track.branch === "up" || unit.legacyReads && !track.branch && track.athlete.pos[1] >= 6.8);
  switch (key) {
    case "quarterLock":
      match(one, "man lock on No. 1");
      break;
    case "quarterCorner":
      if (staysUp(one)) match(one, "No. 1 vertical carry");
      break;
    case "quarterSafety":
      if (unit.matchExchanges && job.technique === "cap" && unit.read.pattern === "poach" && unit.read.checks) break;
      if (staysUp(two)) match(two, "No. 2 vertical carry");
      else if (unit.legacyReads && (!two || short(two)) && staysUp(one)) match(one, "deep help on No. 1 after No. 2 went short");
      break;
    case "poach": {
      const inside = receiver(unit, unit.read[unit.read.strong][2]?.id);
      if (inside?.turnedUp) match(inside, "Poach No. 3 after the wheel turned up");
      else if (staysUp(inside)) match(inside, "backside Poach on No. 3");
      break;
    }
    case "palmsCorner": {
      const safety = unit.units.find(player => player.coverage.key === "palmsSafety" && player.coverage.side === side);
      if (two?.branch === "out" && safety && (!one || safety.matched === one.athlete.player.id || !unit.legacyReads && !safety.matched)) {
        match(two, "Palms trap on No. 2 out");
      }
      else if ((!two || two.branch) && two?.branch !== "out" && staysUp(one)) match(one, "No. 1 vertical off the No. 2 read");
      break;
    }
    case "palmsSafety":
      if (two?.branch === "out" && (unit.legacyReads || staysUp(one))) match(one, "Palms exchange to No. 1");
      else if (staysUp(two)) match(two, "No. 2 vertical carry");
      else if (unit.legacyReads && (!two || short(two)) && staysUp(one)) match(one, "deep help on No. 1");
      break;
    case "ripCorner":
      if (staysUp(one) || one?.branch === "out") match(one, "No. 1 match");
      else if (one?.branch === "under" && staysUp(two) && !receiveFastThree(unit, side, three, time)
        && !unit.units.some(player => player.coverage.key === "ripSeam" && player.matched === two.athlete.player.id)) match(two, "No. 2 replacement after No. 1 went under");
      break;
    case "ripSeam": {
      const fast = receiveFastThree(unit, side, three, time);
      const corner = unit.units.find(player => player.coverage.key === "ripCorner" && player.coverage.side === side);
      if (fast) {
        job.fastThree = true;
        match(fast, "push to fast No. 3");
      }
      else if (corner?.matched && two && corner.matched === two.athlete.player.id && one?.branch === "under") {
        match(one, "replaced the corner underneath");
      } else if (staysUp(two) || two?.branch === "out") match(two, "No. 2 seam or out match");
      break;
    }
    case "ripHook": {
      const seam = unit.units.find(player => player.coverage.key === "ripSeam" && player.coverage.side === side);
      if (seam?.coverage.fastThree && staysUp(two)) match(two, "seam carry after the fast No. 3 push");
      break;
    }
    case "specialSafety":
      if (three?.branch === "out" && (unit.legacyReads || staysUp(two))) match(two, "Special exchange to No. 2");
      else if (staysUp(three)) match(three, "trips No. 3 vertical carry");
      else if ((!three || short(three)) && staysUp(two)) match(two, "capped No. 2 vertical");
      break;
    case "specialApex": {
      const high = unit.units.find(player => player.coverage.key === "specialSafety" && player.coverage.side === side);
      if (three?.branch === "out" && high && (!two || high.matched === two.athlete.player.id || !unit.legacyReads && !high.matched)) {
        match(three, "Special trap on No. 3 out");
      }
      else if ((staysUp(three) || short(three) && three.branch !== "out") && (staysUp(two) || two?.branch === "out")) match(two, "matched trips No. 2");
      break;
    }
    case "boxOutside":
    case "boxInside":
    case "boxOut":
    case "boxIn": {
      if (key === "boxInside" && unit.matchExchanges && job.technique === "cap") break;
      const sameSide = group.map(player => receiver(unit, player.id)).filter(Boolean);
      const open = sameSide.filter(track => !unit.units.some(player => player.matched === track.athlete.player.id));
      const verticals = open.filter(staysUp).sort((a, b) => direction(side) * (b.athlete.pos[0] - a.athlete.pos[0]));
      if (key === "boxOutside") match(verticals[0], "Box outside vertical");
      else if (key === "boxInside") {
        // Give the outside defender first choice if both are reading the same vertical.
        const outside = unit.units.find(player => player.coverage.key === "boxOutside" && player.coverage.side === side);
        if (outside?.matched || !outside || verticals.length >= 2) match(verticals.at(-1), "Box inside vertical");
      } else {
        const branch = key === "boxOut" ? "out" : "under";
        match(open.find(track => track.branch === branch && track.athlete.pos[1] < 6.9), branch === "out" ? "Box first out" : "Box first in");
        if (!defender.matched && time >= 1.22 && verticals.length && unit.units.filter(player => ["boxInside", "boxOutside"].includes(player.coverage.key) && player.matched).length === 2) {
          const extra = unit.boxCarryNeedsLeverage ? verticals.find(track => canCarryBoxVertical(defender, track)) : verticals[0];
          match(extra, "Box extra vertical");
        }
      }
      break;
    }
    case "firstOut":
    case "firstIn": {
      const branch = key === "firstOut" ? "out" : "under";
      match(group.map(player => receiver(unit, player.id)).find(track => track?.branch === branch), branch === "out" ? "first out match" : "first in match");
      break;
    }
    case "lock":
      match(receiver(unit, job.target), "man lock");
      break;
    case "vertical":
    case "seam": {
      const target = receiver(unit, job.target);
      if (staysUp(target) || key === "seam" && target?.branch === "out") match(target, "carried the assigned match key");
      break;
    }
    default:
      break;
  }
}

export function readCoverage(unit, time, goal) {
  if (time < .12 || time - unit.clock < .073) return;
  const elapsed = time - unit.clock;
  unit.clock = time;
  const threshold = Math.min(6.15, goal + 3.25);
  for (const track of unit.tracks.values()) declare(unit, track, elapsed, threshold, time);
  // Top defenders declare first, so a low defender sees the exchange before jumping a flat.
  for (const defender of unit.units) {
    if (!defender.matched && ["palmsSafety", "specialSafety", "ripCorner", "boxOutside"].includes(defender.coverage.key)) matchPlayCall(unit, defender, time);
  }
  for (const defender of unit.units) {
    if (!defender.matched) matchPlayCall(unit, defender, time);
  }
  if (!unit.legacyReads) readZoneAssignments(unit, time, emit, commit);
}

function legacyCapDepth(unit, defender, base, time) {
  const state = defender.coverage;
  const range = state.zone?.startsWith("half") ? 15.8 : state.zone?.startsWith("third") ? 10.6 : 8.9;
  const cutoff = Math.min(6.0, unit.front - 3.4);
  const eligible = [...unit.tracks.values()].filter(track => !track.athlete.isBlocking
    && track.athlete.pos[1] >= cutoff && Math.abs(track.athlete.pos[0] - base[0]) <= range);
  const remaining = eligible.filter(track => !unit.units.some(player => player !== defender && player.matched === track.athlete.player.id));
  const ordered = (remaining.length ? remaining : eligible).sort((a, b) =>
    (b.athlete.pos[1] - Math.abs(b.athlete.pos[0] - base[0]) * .27) - (a.athlete.pos[1] - Math.abs(a.athlete.pos[0] - base[0]) * .27));
  let top = receiver(unit, state.target);
  if (top && Math.abs(top.athlete.pos[0] - base[0]) > range + .55) {
    const arriving = unit.units.find(player => player !== defender && (player.matched === state.target
      || player.coverage.technique === "cap" && player.coverage.target === state.target)
      && player.pos[1] >= top.athlete.pos[1] + .1 && Math.abs(player.pos[0] - top.athlete.pos[0]) <= 4.5);
    if (arriving) {
      emit(unit, time, unit.label(defender.player) + " passed " + targetLabel(top) + " to " + unit.label(arriving.player) + " over the top.",
        [[arriving.player.id, state.target]]);
      state.target = null;
      top = null;
    }
  }
  if (!top) {
    top = ordered[0];
    state.target = top?.athlete.player.id || null;
  }
  const y = Math.min(unit.front, Math.max(base[1] - 1.35, state.peak, (top?.athlete.pos[1] || 0) + 1.5));
  state.peak = y;
  if (!top) return [base[0], y];
  const other = ordered.find(track => track !== top);
  const ahead = Math.max(-1.1, Math.min(1.1, top.vx * .15));
  const shade = other && other.athlete.pos[1] > top.athlete.pos[1] + 2.7 ? .24 : 0;
  return [clamp((top.athlete.pos[0] + ahead) * (.86 - shade) + base[0] * (.14 + shade), FIELD.left + .65, FIELD.right - .65), y];
}

function legacyUnderneath(unit, defender, base, time) {
  const { coverage: job } = defender;
  const sign = direction(job.side);
  const byDistance = (a, b) => distance(a.athlete.pos, base) - distance(b.athlete.pos, base);
  const tracks = [...unit.tracks.values()].filter(track => !track.athlete.isBlocking && track.athlete.player.path.length);
  const flats = tracks.filter(track => track.athlete.pos[1] <= 6.2 && (track.athlete.pos[0] - unit.read.center) * sign > 6.3).sort(byDistance);
  if (job.technique === "hardFlat" || job.technique === "curlFlat") {
    const first = flats.find(track => track.branch === "out" || (track.athlete.pos[0] - unit.read.center) * sign > 15.8);
    if (!first) return base;
    const [x, y] = first.athlete.pos;
    const weight = job.technique === "hardFlat" ? .84 : .67;
    return [x * weight + base[0] * (1 - weight), Math.max(1.2, y + (job.technique === "hardFlat" ? .65 : 2.8))];
  }
  if (job.technique === "robber") {
    const breaker = tracks.filter(track => track.athlete.pos[1] >= 3.25 && track.athlete.pos[1] <= 15.6
      && Math.abs(track.athlete.pos[0] - base[0]) <= 12 && (track.athlete.pos[0] - unit.read.center) * track.vx < -2
      && Math.abs(track.vx) >= 2.5).sort(byDistance)[0];
    if (!breaker) return base;
    return [breaker.athlete.pos[0] + breaker.vx * .19, Math.max(3.1, breaker.athlete.pos[1] - .62)];
  }
  let crosser = receiver(unit, job.target);
  if (crosser && Math.abs(crosser.athlete.pos[0] - base[0]) > 6.8) {
    const handoff = unit.units.find(player => player !== defender && player.coverage.technique === "wall" && !player.matched
      && !player.coverage.target && distance(player.pos, crosser.athlete.pos) <= 4.4
      && Math.abs(zoneAnchor(player.player, player.coverage.zone)[0] - crosser.athlete.pos[0]) <= 5.2);
    if (handoff) {
      const key = defender.player.id + ":" + handoff.player.id + ":" + job.target;
      if (!unit.releases.has(key)) {
        unit.releases.add(key);
        handoff.coverage.target = job.target;
        emit(unit, time, unit.label(defender.player) + " passed the crosser " + targetLabel(crosser) + " to " + unit.label(handoff.player) + ".",
          [[handoff.player.id, job.target]]);
      }
      crosser = null;
      job.target = null;
    }
  }
  if (!crosser || crosser.athlete.pos[1] > 13.4) {
    crosser = tracks.filter(track => track.athlete.pos[1] >= 2.15 && track.athlete.pos[1] < 10.3
      && Math.abs(track.athlete.pos[0] - base[0]) <= 5.4
      && !unit.units.some(player => player !== defender && (player.matched || player.coverage.target) === track.athlete.player.id)).sort(byDistance)[0];
    job.target = crosser?.athlete.player.id || null;
  }
  if (!crosser) return base;
  const [x, y] = crosser.athlete.pos;
  return [x + Math.sign(unit.read.center - x) * .65, Math.max(3.8, y + .68)];
}

function wheelLeverageGoal(unit, defender, matched, help) {
  const [x, y] = matched.athlete.pos;
  const shade = help ? clamp((help.athlete.pos[0] - x) * .30, -2.65, 2.65) : 0;
  const depth = help ? Math.max(y, help.athlete.pos[1]) : y;
  const pace = Math.max(0, matched.vy, help?.vy ?? 0);
  const aim = x + Math.sign(unit.read.center - x) * .5 + matched.vx * .061 + shade;
  return [clamp(aim, FIELD.left + .55, FIELD.right - .55),
    Math.min(unit.front, Math.max(defender.pos[1] - .16, depth + 1.14 + Math.min(1.9, pace * .19)))];
}

function wheelCoverageGoal(unit, defender, matched) {
  const job = defender.coverage;
  if (matched.turnedUp && defender.matched === unit.ripWheel && job.key === "ripSeam" && job.fastThree) {
    return wheelLeverageGoal(unit, defender, matched);
  }
  if (!unit.wheelMatch) return null;
  const { index, safety, trap } = unit.wheelMatch;
  if (job.key !== trap && job.key !== safety) return null;
  const group = unit.read[job.side];
  const wheel = receiver(unit, group[index]?.id);
  if (!wheel?.turnedUp) return null;
  const capPrimary = job.key === safety && job.technique === "cap" && defender.matched === group[index - 1]?.id;
  if (!capPrimary && !(job.key === trap && matched === wheel)) return null;
  return wheelLeverageGoal(unit, defender, matched, job.wheelHelp === wheel.athlete.player.id ? wheel : null);
}

export function coverageGoal(unit, defender, time) {
  const job = defender.coverage;
  const base = zoneAnchor(defender.player, job.zone);
  const matched = receiver(unit, defender.matched);
  if (matched) {
    const wheel = wheelCoverageGoal(unit, defender, matched);
    if (wheel) return wheel;
    const [x, y] = matched.athlete.pos;
    const deep = job.technique === "cap" || job.key === "poach" || job.key === "specialSafety";
    return [x + Math.sign(unit.read.center - x) * .5 + matched.vx * .061, y + (deep ? 1.08 : .66) + Math.max(0, matched.vy) * .048];
  }
  if (job.key === "palmsCorner" && time <= 1.5) {
    const one = receiver(unit, unit.read[job.side][0]?.id);
    if (one) return [defender.player.x * .7 + one.athlete.pos[0] * .3, Math.max(defender.player.y, one.athlete.pos[1] + 1.7)];
  }
  if (!unit.legacyReads) return job.goal || base;
  if (job.technique === "pole") {
    const seam = [...unit.tracks.values()].find(track => !track.athlete.isBlocking
      && (track.branch === "up" || !track.branch && track.athlete.pos[1] >= 6.8)
      && Math.abs(track.athlete.pos[0] - unit.read.center) < 10.8);
    if (seam) {
      commit(unit, defender, seam, time, "middle pole carry");
      return [seam.athlete.pos[0], Math.max(13.5, seam.athlete.pos[1] + 1.3)];
    }
    return [unit.read.center, Math.min(17.5, unit.front)];
  }
  if (job.technique === "cap") return legacyCapDepth(unit, defender, base, time);
  if (job.technique === "drop") return base;
  return legacyUnderneath(unit, defender, base, time);
}

export function coverageLinks(unit) {
  return unit.units.filter(player => player.matched).map(player => [player.player.id, player.matched]);
}

export function zoneLinks(unit) {
  const links = [];
  const ripWheel = unit.tracks.get(unit.ripWheel)?.turnedUp && unit.ripWheel;
  for (const { player, matched, coverage } of unit.units) {
    const target = coverage.wheelHelp || !matched && coverage.focus;
    if (!target) continue;
    links.push([player.id, target, coverage.technique]);
    if (ripWheel && coverage.key === "ripPost" && coverage.split && (target === ripWheel || coverage.split === ripWheel)) {
      links.push([player.id, coverage.split, coverage.technique]);
    }
  }
  return links;
}

export function coverageReview(unit) {
  return {
    check: unit.read.text,
    notes: unit.notes,
    carries: unit.units.filter(player => player.coverage.last).map(player => ({ id: player.player.id, assignment: player.coverage.last }))
  };
}
