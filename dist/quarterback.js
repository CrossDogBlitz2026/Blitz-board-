import { scanStrict, finishStrict } from "./strict-progression.js?rev=88";
import { expectedCompletion } from "./rep-stats.js?rev=23";
import { FIELD, HOT_READ_PLAY_VERSION, THIRD_DOWN_PLAY_VERSION } from "./situation.js?rev=88";

const clamp = (n, low, high) => Math.max(low, Math.min(high, n));
const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

export function readOrder(play, concept, available) {
  const tagged = Array.isArray(play.qbProgression) ? play.qbProgression.filter(id => available.includes(id)) : [];
  const reads = [...new Set([...tagged, ...concept.reads, ...available])].filter(id => available.includes(id));
  const primary = tagged[0] || play.qbRead;
  const designed = concept.screen?.target;
  const first = reads.includes(designed) ? designed : reads.includes(primary) ? primary : reads[0];
  return first ? [first, ...reads.filter(id => id !== first)] : reads;
}

export function buildReadPlan(play, concept, offense, eligible, variation) {
  const available = [...new Set([...concept.reads, ...eligible])]
    .filter(id => offense.get(id)?.player.kind === "route" && offense.get(id).player.path.length);
  const order = readOrder(play, concept, available);
  const designed = concept.screen?.target;
  const quick = play.qbResponse === "quick";
  const settle = designed ? 0 : quick ? -.07 : concept.group === "shot" ? .23 : .15;
  const ready = Math.max(.55, concept.ready + settle + variation("eyes") * (quick ? .18 : .36));
  return {
    order, ready, nextLook: ready, nextScan: 0, index: 0, screen: designed,
    taggedPrimary: Array.isArray(play.qbProgression) && play.qbProgression.includes(order[0]) || play.qbRead !== "auto",
    hotLogged: false, review: null
  };
}

function keyedTo(defender, receiver) {
  return !defender.greenDog && (defender.matched === receiver.player.id ||
    defender.player.kind === "man" && defender.player.target === receiver.player.id ||
    defender.coverage?.focus === receiver.player.id || defender.coverage?.wheelHelp === receiver.player.id);
}

function throwReaction(defender) {
  return defender.player.kind === "man" || defender.matched ? .28 : defender.player.role === "safety" ? .23 : .20;
}

const BREAK_RANGE = 5.85;
const OBSTRUCTED_LANE = .47;
const MARKER_TOLERANCE = .10;
const RPO_MIN_SEPARATION = 2.15;
const RPO_MAX_LANE = .38;

function holdingCoverage(defender, receiver, depth) {
  const job = defender.coverage;
  if (!job) return false;
  const target = receiver.player.id;
  if (defender.matched) return defender.matched !== target && job.wheelHelp !== target;
  // A zone shade guides the drop. Once the ball is in flight, a reachable throw is its new key.
  if ("focus" in job) return false;
  return job.technique === "cap" && job.target && job.target !== target && depth < defender.pos[1] - 2.5;
}

export function breaksOnPass(defender, pass, time) {
  if (holdingCoverage(defender, pass.receiver, pass.targetPoint[1])) return false;
  return time >= pass.start + throwReaction(defender) &&
    (keyedTo(defender, pass.receiver) || distance(defender.pos, pass.targetPoint) < BREAK_RANGE);
}

function flightWindow(quarterback, receiver, route, time) {
  let flight = clamp(distance(quarterback, receiver) / 29, .23, 1.63);
  for (let step = 0; step < 3; step++) flight = clamp(distance(quarterback, route(time + flight)) / 29, .23, 1.63);
  const targetPoint = route(time + flight);
  return { targetPoint, airTime: flight, airDistance: distance(quarterback, targetPoint) };
}

function windowCoverage(defense, receiver, origin, targetPoint, airTime, observedOnly) {
  const x = targetPoint[0] - origin[0];
  const y = targetPoint[1] - origin[1];
  const span = x * x + y * y || 1;
  let separation = 8;
  let lane = 0;
  let nearest, obstruction;
  for (const defender of defense) {
    if (!observedOnly && defender.blocked) continue;
    const [dx, dy] = defender.velocity || [0, 0];
    const reaction = observedOnly ? .20 : throwReaction(defender);
    const drift = Math.min(airTime * .52, reaction + .13);
    const atReaction = [defender.pos[0] + dx * drift, defender.pos[1] + dy * drift];
    const range = distance(targetPoint, atReaction);
    const canBreak = observedOnly ? range < BREAK_RANGE
      : !holdingCoverage(defender, receiver, targetPoint[1]) && defender.player.kind !== "blitz" && !defender.greenDog && (range < BREAK_RANGE || keyedTo(defender, receiver));
    const closing = canBreak ? clamp((airTime - reaction) * defender.speed * .56, 0, 3.25) : 0;
    const gap = Math.max(.12, range - closing);
    if (gap < separation) {
      separation = gap;
      nearest = defender.player;
    }

    const fraction = ((atReaction[0] - origin[0]) * x + (atReaction[1] - origin[1]) * y) / span;
    const withinReach = targetPoint[1] <= 6.5 ? fraction >= .27 : fraction >= (targetPoint[1] > 15 ? .74 : .54);
    if (!withinReach || fraction > .92) continue;
    const inLane = distance(atReaction, [origin[0] + x * fraction, origin[1] + y * fraction]);
    const risk = clamp((1.55 - inLane) / 1.55, 0, 1);
    if (risk > lane) {
      lane = risk;
      obstruction = observedOnly ? defender.id : defender.player;
    }
  }
  return { separation, lane, nearest, obstruction };
}

function scoutWindows(context, defense, time, hot, ids = context.qbPlan.order, delivered) {
  const { play, quarterback, off, snapped } = context;
  const atMarker = play.toGo;
  const needsConversion = play.down >= 3 || play.goal <= 3;
  const options = [];
  for (const id of ids) {
    const receiver = delivered ?? off.get(id);
    const held = delivered ? delivered.held : time < receiver.routeHeldUntil;
    if (receiver.isBlocking || held) {
      const blockNote = receiver.chip ? "Still helping in protection"
        : held ? "Release delayed by a chuck" : undefined;
      options.push({ id, name: receiver.player.label, blocked: true, blockNote });
      continue;
    }
    const flight = flightWindow(quarterback.pos, receiver.pos, delivered ? delivered.sample : snapped.get(id), time);
    const [x, depth] = flight.targetPoint;
    const { separation, lane, nearest, obstruction } = windowCoverage(defense, receiver, quarterback.pos, flight.targetPoint, flight.airTime, context.qbPlan.strict);
    if (context.rpo?.route === "glance") {
      if (separation < RPO_MIN_SEPARATION) flight.closedBy = nearest;
      else if (lane > RPO_MAX_LANE) flight.closedBy = obstruction;
    }
    const boundary = Math.min(x - FIELD.left, FIELD.right - x, play.goal + 10 - depth, depth - play.ownGoal + 10);
    const [lateral, retreat] = quarterback.velocity || [0, 0];
    const onMove = Math.hypot(lateral, retreat) > 1.6;
    const acrossBody = Math.abs(lateral) > 1.65 && (x - quarterback.pos[0]) * lateral < -17;
    const expected = clamp(expectedCompletion(flight.airDistance, separation, hot, boundary)
      - lane * .17 - (onMove ? .035 : 0) - (acrossBody ? .055 : 0), .05, .97);
    const availableYac = Math.min(5, Math.max(0, separation - 1.15) * 1.05);
    const canConvert = depth >= atMarker - MARKER_TOLERANCE || depth + availableYac >= atMarker + .25;
    const clear = separation >= 3.65 && lane < .32 && expected >= .62;
    const isHot = depth <= 13.5 && depth >= -8.5 && flight.airTime <= 1.03;
    const value = expected + clamp((depth - 3) * .007, -.075, .125)
      + (needsConversion ? (canConvert ? .16 : -.18) : 0);
    options.push({ ...flight, ...(delivered && { obstruction }), id, name: receiver.player.label, receiver, separation, lane, expected, clear, isHot, canConvert, value, onMove, acrossBody });
  }
  return options;
}

function noteFor(window, winner, reason, needsConversion) {
  if (window.blocked) return window.blockNote || "In protection";
  if (window.id === winner) return reason;
  if (needsConversion && !window.canConvert) return "Short of the marker";
  if (window.lane >= OBSTRUCTED_LANE) return "Defender in the throwing lane";
  if (window.separation < 1.85) return "Tight coverage";
  if (window.acrossBody) return "Across the QB’s body";
  if (window.clear) return winner ? "Another window won the read" : "Open when the play ended";
  return "Smaller window";
}

function recordRead(context, options, time, window, reason) {
  const needsConversion = context.play.down >= 3 || context.play.goal <= 3;
  context.qbPlan.review = {
    time, target: window?.id, reason, reads: options.map(option => ({
      id: option.id, name: option.name, depth: option.targetPoint?.[1], separation: option.separation,
      expected: option.expected, note: noteFor(option, window?.id, reason, needsConversion)
    }))
  };
}

export function finishRead(context, defense, time, reason) {
  if (context.qbPlan?.strict) {
    if (!context.qbPlan.review) context.qbPlan.review = finishStrict(context.qbPlan.strict, time, reason, context.onQBDecision);
    return;
  }
  if (!context.qbPlan?.review) recordRead(context, scoutWindows(context, defense, time, true), time, null, reason);
}

function releasePass(window, options, context, time, hot, reason, behindLine = false) {
  const { receiver, separation, expected, airDistance, targetPoint, id, onMove, acrossBody } = window;
  const { quarterback, variation, roll } = context;
  const accuracy = .42 + airDistance * .022 + (hot ? .48 : 0) + (onMove ? .13 : 0) + (acrossBody ? .17 : 0);
  const point = [
    targetPoint[0] + variation("placement:x:" + id) * accuracy * 2,
    targetPoint[1] + variation("placement:y:" + id) * accuracy * 2
  ];
  if (behindLine) point[1] = clamp(point[1], quarterback.pos[1] + .08, -.12);
  const label = receiver.player.label;
  if (context.qbPlan.strict) {
    context.qbPlan.review = finishStrict(context.qbPlan.strict, time, reason, context.onQBDecision, id);
  } else recordRead(context, options, time, window, reason);
  context.events.push({ time, text: "QB " + (hot ? "threw hot" : "released") + " to " + label + " · " + reason + " · " + Math.round(expected * 100) + "% model xComp." });
  return { ...window, targetPoint: point, expectedGap: separation, hot, start: time, end: time + window.airTime,
    origin: [...quarterback.pos], catchRoll: roll("catch:" + id), turnoverRoll: roll("pick:" + id) };
}

export function rpoBubbleWindow(context, defense, time, hot = false) {
  const [window] = scoutWindows(context, defense, time, hot);
  if (!window?.targetPoint || context.quarterback.pos[1] >= -.55) return null;
  const [x, depth] = window.targetPoint;
  return Math.abs(x) < FIELD.right - .35 && depth <= -.35 && depth >= context.quarterback.pos[1] + .35 ? window : null;
}

export function rpoGlanceWindow(context, defense, time, hot = false) {
  const [window] = scoutWindows(context, defense, time, hot);
  if (!window?.targetPoint || context.quarterback.pos[1] >= -.55) return null;
  const { side, tackleX, key } = context.rpo;
  const [x, depth] = window.targetPoint;
  if ((window.receiver.player.x - tackleX) * side <= 0 || Math.abs(x) >= FIELD.right - .35
      || depth < 4 || depth > 12 || depth <= key.pos[1]) return null;
  // The receiver must actually be breaking inside at the projected catch, including on an edited route.
  const prior = context.snapped.get(window.id)(time + window.airTime - .12);
  const inside = (prior[0] - x) * side;
  return inside >= .25 && depth > prior[1] ? window : null;
}

export function rpoWindowOpen(window) {
  return Boolean(window && window.separation >= RPO_MIN_SEPARATION && window.lane <= RPO_MAX_LANE && window.expected >= .48);
}

export function releaseRpoGlance(context, defense, time, hot) {
  if (context.rpo.downfield) return null;
  const window = rpoGlanceWindow(context, defense, time, hot);
  if (!rpoWindowOpen(window)) return null;
  return releasePass(window, [window], context, time, hot, "RPO glance after the mesh");
}

export function releaseRpoBubble(context, defense, time, hot) {
  const window = rpoBubbleWindow(context, defense, time, hot);
  return window ? releasePass(window, [window], context, time, hot, "RPO bubble after the mesh", true) : null;
}

// Keep the physical pass object outside the selector. One scan can request
// only the authorized outlet and the current normal read, once each.
function strictPass(context, defense, time, pressure) {
  const { qbPlan, variation, off, snapped, events, onQBDecision } = context;
  const state = qbPlan.strict;
  let visible, sample;
  let window;
  const point = p => Number.isFinite(p?.[0]) && Number.isFinite(p?.[1]);
  const observe = (id, hot) => {
    sample ??= context.qbView?.();
    const delivered = sample?.routes?.[id];
    if (context.qbView) {
      if (delivered?.unresolved) return { name: delivered.player.label, unresolved: true,
        cueTick: sample.cueTick, availableTick: sample.availableTick, receiver: [...delivered.pos] };
      if (!delivered || (!delivered.isBlocking && !delivered.held && typeof delivered.sample !== "function")) return null;
      visible = sample.defenders;
    } else {
      const receiver = off.get(id);
      if (!receiver || typeof snapped.get(id) !== "function" || !point(receiver.pos)) return null;
    }
    // Strip match ownership, rush jobs, coverage keys and true athlete
    // ratings. Use a common closing-speed estimate for visible movement.
    if (!visible) {
      if (!defense.length || defense.some(d => !point(d.pos) || !point(d.velocity))) return null;
      visible = defense.filter(d => !d.blocked).map(d => ({
        pos: d.pos, velocity: d.velocity, speed: 8.2
      }));
    }
    [window] = scoutWindows(context, visible, time, hot, [id], delivered);
    const { name, blocked, blockNote, lane, separation, expected, isHot, clear, canConvert, targetPoint } = window;
    return { ...(delivered?.recognition && { recognition: delivered.recognition }), name, blocked, blockNote, lane, separation, expected, isHot, clear, canConvert, depth: targetPoint?.[1],
      ...(sample && { cueTick: sample.cueTick, availableTick: sample.availableTick, obstruction: window.obstruction,
        launch: [...context.quarterback.pos], receiver: [...delivered.pos], targetPoint, airTime: window.airTime }) };
  };
  const decision = scanStrict(state, Math.round(time / state.step), pressure, observe, variation, onQBDecision);
  if (!decision) return null;
  if (decision.hotNote) events.push({ time, text: decision.hotNote });
  if (decision.action === "throw") {
    // Bind the real receiver only after commitment for physical pass resolution.
    if (context.qbView) window.receiver = off.get(decision.id);
    return releasePass(window, [], context, time, decision.hot, decision.reason);
  }
  if (decision.action === "advance") events.push({ time, text: "Strict QB checked " + decision.name + " · " + decision.reason + "." });
  return null;
}

export function choosePass(context, defense, time, pressure) {
  if (context.qbPlan.strict) return strictPass(context, defense, time, pressure);
  const { hot, closing, late, rusher } = pressure;
  const { qbPlan: plan, variation, play, events } = context;
  if (time < plan.nextScan && !late || !plan.order.length) return null;
  const quick = play.qbResponse === "quick";
  const aggressive = play.qbResponse === "aggressive";
  const early = time < plan.ready;
  const thirdDown = context.playVersion >= THIRD_DOWN_PLAY_VERSION && play.down === 3;
  const fourthDown = context.playVersion >= 1 && play.down === 4;
  const screenTime = plan.screen && time >= plan.ready - .08;
  if (early && !hot && !screenTime && time < plan.ready - .20) return null;
  if (time < (hot ? .52 : .47)) return null;
  plan.nextScan = time + .105;

  const options = scoutWindows(context, defense, time, hot);
  const live = options.filter(window => !window.blocked);
  if (!live.length) return null;
  const laneAwareHot = hot && context.playVersion >= HOT_READ_PLAY_VERSION;
  const available = laneAwareHot || thirdDown ? live.filter(window => window.lane < OBSTRUCTED_LANE) : live;
  const top = candidates => candidates.reduce((best, option) => !best || option.value > best.value ? option : best, null);
  const screen = screenTime ? live.find(option => option.id === plan.screen && option.targetPoint[1] <= .05) : null;
  if (screen && screen.expected >= (hot ? .28 : .37) && (!fourthDown || screen.canConvert)) {
    return releasePass(screen, options, context, time, hot, "Designed screen");
  }
  if (plan.screen && time < plan.ready + .28 && !hot) return null;

  const release = (window, why) => {
    if (thirdDown && window.canConvert) {
      why = window.targetPoint[1] >= play.toGo - MARKER_TOLERANCE
        ? "Third-down conversion window" : "Room to reach the marker after the catch";
    } else if (thirdDown) {
      why = closing ? "Short outlet as pressure closed" : "Short outlet at the end of the progression";
    }
    return releasePass(window, options, context, time, hot, why);
  };
  if (hot) {
    if (!plan.hotLogged) {
      plan.hotLogged = true;
      if (laneAwareHot && rusher) {
        const action = rusher.hasBeenBlocked ? " beat the block" : " come free";
        events.push({ time, text: "QB saw " + context.label(rusher.player) + action + " and checked the hot outlets.",
          links: [[rusher.player.id, "QB"]] });
      } else events.push({ time, text: "QB checked the hot outlets." });
    }
    if (fourthDown) {
      const conversion = top(available.filter(option => option.canConvert && option.expected >= (closing || late ? .24 : .39)));
      if (conversion) return release(conversion, "Fourth-down conversion window under pressure");
      if (!closing && !late && time < 2.53) return null;
    }
    const hotFloor = aggressive ? .36 : .45;
    const quickOutlets = fourthDown ? [] : available.filter(option => option.isHot && option.expected >= hotFloor);
    let bestHot = null;
    if (thirdDown) {
      bestHot = top(quickOutlets.filter(option => option.canConvert))
        || top(available.filter(option => option.canConvert && option.expected >= hotFloor && (!early || option.clear)));
    }
    if (!bestHot && (!thirdDown || closing || late)) bestHot = top(quickOutlets);
    if (bestHot) return release(bestHot, "Hot answer under pressure");
    if (early && !late) return null;
  }

  const atMarker = play.down >= 3 || play.goal <= 3;
  const current = available.find(option => option.id === plan.order[plan.index]);
  const bestClear = top(available.filter(option => option.clear && (!atMarker || option.canConvert)));
  const priority = plan.index === 0 ? plan.taggedPrimary ? .27 : .23 : .12;
  const better = bestClear && bestClear.id !== current?.id
    && (!current || bestClear.value > current.value + priority)
    && (!early || bestClear.separation >= 5.35 && bestClear.expected >= .79);
  if (better) return release(bestClear, "Clear window off the progression");
  if (early && !late) return null;

  const movingOn = closing || late || plan.index >= plan.order.length || time >= (quick ? 2.05 : 2.53);
  if (movingOn) {
    const threshold = late || closing ? (aggressive || play.down === 4 ? .27 : .34) : .49;
    const viable = available.filter(window => window.expected >= threshold && (!fourthDown || window.canConvert));
    const best = (thirdDown && top(viable.filter(window => window.canConvert))) || top(viable);
    if (best) return release(best, fourthDown ? "Fourth-down conversion window" : best.clear ? "Clearest late window" : closing ? "Outlet before pressure" : "Best available outlet");
    if (fourthDown && (closing || late)) {
      // On the last down, a forced conversion throw can still be better than taking a sack.
      const downfield = top(live.filter(window => window.canConvert && window.expected >= .16))
        || top(live.filter(window => window.targetPoint[1] >= play.toGo - 3.5 && window.expected >= .28));
      if (downfield) return release(downfield, "Fourth-down throw at the marker");
    }
  }
  if (time < plan.nextLook || plan.index >= plan.order.length) return null;

  const read = plan.order[plan.index++];
  plan.nextLook = time + (quick ? .17 : .25) + variation("read:" + read) * .085;
  const floor = (aggressive ? .48 : quick ? .53 : .59) + variation("decision:" + read) * .09;
  const fitsSituation = !atMarker || current?.canConvert
    || !thirdDown && !fourthDown && !available.some(option => option.canConvert && option.expected >= .46) && time >= 1.75;
  if (current && fitsSituation && (current.clear || current.expected >= floor)) {
    return release(current, plan.index === 1 ? "Took the first read" : "Took the next read");
  }
  const label = context.off.get(read).player.label;
  const observed = current || options.find(option => option.id === read);
  let why = "coverage held";
  if (!observed || observed.blocked) why = observed?.blockNote?.toLowerCase() || "stayed in protection";
  else if (current && !fitsSituation) why = "short of the marker";
  else if (observed.lane >= OBSTRUCTED_LANE) why = "throwing lane closed";
  events.push({ time, text: "QB checked " + label + " · " + why + "." });
  return null;
}
