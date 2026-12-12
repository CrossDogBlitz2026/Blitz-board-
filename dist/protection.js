import { FULL_SLIDE_BLOCKING_VERSION, LATE_PICKUP_BLOCKING_VERSION, TWIST_PICKUP_BLOCKING_VERSION } from "./situation.js?rev=80";

export const PROTECTIONS = {
  five: { name: "Auto half-slide (5)", slide: "half" },
  back: { name: "Half-slide + RB scan (6)", slide: "half", back: "block" },
  check: { name: "RB check-release", slide: "half", back: "check" },
  max: { name: "Max protect (7)", slide: "half", back: "block", tightEnd: true },
  left: { name: "Half-slide left (5)", slide: "half", side: -1 },
  right: { name: "Half-slide right (5)", slide: "half", side: 1 },
  fullLeft: { name: "Full slide left", slide: "full", side: -1, back: "block" },
  fullRight: { name: "Full slide right", slide: "full", side: 1, back: "block" },
  man: { name: "5-0 man protection", slide: "man" }
};

export const PASS_HELP_RULES = {
  scan: { name: "Scan, then help" },
  off: { name: "Single blocks" }
};

const flank = value => value < 0 ? -1 : 1;
const clamp = (n, low, high) => Math.max(low, Math.min(high, n));
const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const LATE_RUSH_DELAY = .35;
const CONTACT_REACH = 1.35;
const PROTECTION_THREAT_DEPTH = 10.5;
const BACK_FIT_WIDTH = 6.25;

export function rushActive(athlete, time) {
  return Boolean(athlete.greenDog) || athlete.player.kind === "blitz" && !athlete.chuck && time >= (athlete.player.delay || 0);
}

export function protectionFront(play) {
  const center = play.offense.find(player => player.id === "C").x;
  const scheme = PROTECTIONS[play.protection] || PROTECTIONS.five;
  const visible = play.defense.filter(player => player.y <= 7.5 && Math.abs(player.x - center) <= 14.5);
  const load = visible.reduce((total, player) => {
    const lean = clamp((player.x - center) / 2.2, -1, 1);
    const weight = clamp(1.43 - player.y * .17, .2, 1.3);
    return total + lean * weight;
  }, 0);
  const declared = play.defense.find(player => player.id === play.protectionPoint);
  const direction = scheme.side || (declared ? flank(declared.x - center) : flank(load));
  const candidates = visible.filter(player => player.role === "linebacker");
  const ranked = candidates.sort((a, b) => pointScore(a) - pointScore(b));
  const point = declared || ranked[0] || null;

  function pointScore(player) {
    const dx = player.x - center;
    return Math.abs(dx - direction * 2.1) + player.y * .37;
  }
  return { center, scheme, direction, point, load };
}

export function passSet(player, play, front = protectionFront(play)) {
  const { scheme, direction, center } = front;
  const dx = player.x - center;
  const side = flank(dx);
  const wide = Math.abs(dx) >= 4;
  const quarterback = play.offense.find(player => player.id === "QB");
  if (player.role === "back") {
    const offset = scheme.slide === "full" ? -direction * 4.2 : direction * .55;
    return [quarterback.x + offset, Math.min(-2.9, quarterback.y + 1.15)];
  }
  if (player.role !== "line") return [player.x - side * (wide ? 1.65 : .35), -1.65];

  const slides = scheme.slide === "full" || (scheme.slide === "half" && (Math.abs(dx) < 1 || side === direction));
  const shift = slides ? direction * (scheme.slide === "full" ? 1.78 : 1.1) : 0;
  const kick = wide ? side * .32 : 0;
  return [player.x + shift + kick, wide ? -2.18 : -1.36];
}

function liveThreats(defense, time, passer, front) {
  const threats = [];
  for (const defender of defense) {
    if (!rushActive(defender, time)) continue;
    const [x, y] = defender.pos;
    if (y > PROTECTION_THREAT_DEPTH || Math.abs(x - passer[0]) > 17) continue;
    const intent = defender.intent || passer;
    const anticipate = clamp((intent[0] - x) * .33, -1.35, 1.35);
    const lane = x + anticipate;
    const fit = [lane + clamp((passer[0] - x) * .15, -.78, .78), clamp(y - .95, passer[1] + .22, .25)];
    const timeToQb = distance(defender.pos, passer) / defender.speed;
    const priority = timeToQb + Math.abs(lane - passer[0]) * .049 - (front.point?.id === defender.player.id ? .18 : 0);
    threats.push({ defender, fit, lane, priority });
  }
  return threats.sort((a, b) => a.priority - b.priority);
}

function setPoint(blocker, play, front, threats, overloadSide, time) {
  const { player } = blocker;
  if (blocker.drawnSet) return blocker.drawnSet;
  const base = blocker.passLandmark ? [...blocker.passLandmark] : passSet(player, play, front);
  const dx = player.x - front.center;
  if (player.role === "back" && front.scheme.slide !== "full") {
    const deepest = threats.find(t => !t.defender.blocked && t.defender.pos[1] < 4);
    if (deepest) base[0] += clamp((deepest.lane - base[0]) * .53, -3.6, 3.6);
  }
  if (front.scheme.slide === "man" || player.role !== "line") return base;
  const declaredOverload = Math.abs(front.load) >= 1.78 && flank(front.load) === front.direction;
  if (declaredOverload && (front.scheme.slide === "full" || Math.abs(dx) < 3)) {
    base[0] += front.direction * (front.scheme.slide === "full" ? 1.35 : 1.10);
  }
  if (!overloadSide) return base;
  const blockersSide = flank(dx);
  if (blockersSide !== overloadSide && !threats.some(t => flank(t.lane - front.center) === blockersSide && Math.abs(t.lane - front.center) >= .75)) {
    const width = Math.min(Math.abs(dx) * .69 + .38, 3.25);
    base[0] += overloadSide * width * clamp((time - .19) / .62, 0, 1);
  }
  return base;
}

function getLoadSide(threats, center) {
  let balance = 0;
  for (const threat of threats) {
    if (threat.defender.pos[1] >= 5.2) continue;
    if (threat.lane > center + .55) balance++;
    else if (threat.lane < center - .55) balance--;
  }
  return Math.abs(balance) >= 2 ? flank(balance) : 0;
}

function passOff(blockers, threats, context, time) {
  if (context.front.scheme.slide === "man") return;
  for (const { defender, lane } of threats) {
    const hold = defender.blocked;
    if (!hold || hold.passed || time - hold.start < .13 || hold.until - time < .22) continue;
    if (hold.blocker.player.role !== "line") continue;
    const current = hold.blocker;
    const driftingAway = Math.abs(lane - current.setPoint[0]) > 1.23;
    if (!driftingAway) continue;
    const next = blockers.find(blocker => blocker !== current && !blocker.opponent && !blocker.nextThreat && blocker.player.role === "line"
      && Math.abs(blocker.player.x - current.player.x) <= 3.1
      && distance(blocker.pos, defender.pos) <= 2.0
      && Math.abs(lane - blocker.setPoint[0]) + .45 < Math.abs(lane - current.setPoint[0]));
    if (!next) continue;

    if (hold.helper) releasePassHelp(hold.helper, context, time);
    current.opponent = null;
    next.opponent = defender;
    next.tookBlock = true;
    defender.blocked = { ...hold, blocker: next, passed: true };
    context.events.push({ time, text: current.player.label + " passed " + context.label(defender.player) + " to " + next.player.label + ".",
      ...(context.blockingVersion >= 1 ? { lineAction: "exchange", links: [[next.player.id, defender.player.id]] } : {}) });
  }
}

function fitCost(blocker, threat, context, time) {
  const { defender, fit, lane } = threat;
  const { scheme, center, direction } = context.front;
  if (defender.beaten.has(blocker.player.id) || defender.pos[1] < blocker.pos[1] - .7) return Infinity;
  const setDx = Math.abs(blocker.setPoint[0] - lane);
  const sideMismatch = flank(blocker.player.x - center) !== flank(lane - center);
  const slideHelp = scheme.slide !== "man" && (scheme.slide === "full" || time >= .30);
  const allowedWidth = blocker.player.role === "back" ? BACK_FIT_WIDTH : blocker.player.role !== "line" ? 3.65 : slideHelp ? 5.15 : 3.45;
  if (setDx > allowedWidth) return Infinity;
  if (blocker.player.role === "line" && Math.abs(blocker.player.x - center) >= 4.2 && sideMismatch
      && (scheme.slide === "man" || Math.abs(lane - center) > 2.8)) return Infinity;
  const stickWith = blocker.marked === defender ? .58 : 0;
  const backAcross = blocker.player.role === "back" && scheme.slide === "full" && flank(lane - center) === direction ? .94 : 0;
  const depth = distance(blocker.pos, fit);
  if (depth > (blocker.player.role === "back" ? 8.3 : 6.75)) return Infinity;
  return depth + setDx * .44 + (sideMismatch ? .41 : 0) + backAcross - stickWith;
}

function lendHelp(blockers, threats, context, time) {
  if (context.front.scheme.slide === "man" || time < .30) return;
  for (const blocker of blockers) {
    if (blocker.opponent || blocker.nextThreat || blocker.player.role !== "line" || blocker.followingPath) continue;
    const partner = blockers.filter(other => other.opponent && other.player.role === "line"
      && Math.abs(other.player.x - blocker.player.x) <= 3.1)
      .sort((a, b) => distance(a.pos, blocker.pos) - distance(b.pos, blocker.pos))[0];
    if (!partner || partner.opponent.blocked.helped || distance(blocker.pos, partner.pos) > 3.5) continue;
    if (threats.some(t => !t.defender.blocked && Math.abs(t.lane - blocker.setPoint[0]) <= 3.5)) continue;
    const rusher = partner.opponent;
    const shoulder = [partner.pos[0] + flank(blocker.pos[0] - partner.pos[0]) * .72, partner.pos[1] + .21];
    blocker.fit = shoulder;
    if (distance(blocker.pos, shoulder) > .56) continue;
    rusher.blocked.helped = true;
    rusher.blocked.until += .24;
    context.events.push({ time, text: blocker.player.label + " helped " + partner.player.label + " on " + context.label(rusher.player) + "." });
  }
}

export function releasePassHelp(blocker, context, time, next) {
  const rusher = blocker.helping;
  if (!rusher) return;
  blocker.helping = null;
  const hold = rusher.blocked;
  if (hold?.helper === blocker) hold.helper = null;
  if (next && next !== rusher) context.events.push({
    time, text: blocker.player.label + " left the double to pick up " + context.label(next.player) + ".",
    lineAction: "peel", links: [[blocker.player.id, next.player.id]]
  });
}

function adjacentLine(first, second) {
  return first !== second && first.player.role === "line" && second.player.role === "line"
    && Math.abs(first.player.x - second.player.x) <= 3.1;
}

function scanForHelp(blockers, threats, defense, context, time) {
  const helpEnabled = context.play.passHelp !== "off" && context.front.scheme.slide !== "man" && time >= .34;
  for (const blocker of blockers) {
    const next = blocker.opponent || blocker.nextThreat;
    if (next || !helpEnabled || blocker.drawnSet || blocker.player.role !== "line") {
      releasePassHelp(blocker, context, time, next);
      continue;
    }
    const [setX, setY] = blocker.setPoint;
    const openThreat = threats.some(threat => !threat.defender.blocked && Math.abs(threat.lane - setX) <= 2.65);
    // A walked-up defender still in the gap can come late. Make him show his direction before the guard leaves.
    const waiting = time < .72 && defense.some(defender => !defender.blocked && defender.pos[1] <= 2.8
      && defender.player.y >= 0 && Math.abs(defender.pos[0] - setX) <= 1.6 && (defender.velocity?.[1] || 0) < .9);
    if (openThreat || waiting) {
      releasePassHelp(blocker, context, time);
      continue;
    }

    let rusher = blocker.helping;
    if (!rusher) {
      const adjacent = blockers.filter(other => other.opponent && adjacentLine(blocker, other)
        && !other.opponent.blocked.helper && !other.opponent.blocked.helped
        && Math.abs(other.pos[1] - setY) <= 1.65 && distance(blocker.pos, other.pos) <= 2.9);
      const grade = partner => distance(blocker.pos, partner.pos) + Math.abs(partner.pos[0] - context.front.center) * .13
        - (partner.opponent.player.rushMove === "bull" ? .55 : 0);
      rusher = adjacent.sort((a, b) => grade(a) - grade(b))[0]?.opponent;
    }
    if (!rusher) continue;

    const hold = rusher.blocked;
    const partner = hold?.blocker;
    if (!partner || !adjacentLine(blocker, partner) || !blockers.includes(partner)) {
      releasePassHelp(blocker, context, time);
      continue;
    }
    const side = flank(blocker.player.x - partner.player.x);
    const shoulder = [partner.pos[0] + side * .78, partner.pos[1] + .14];
    if (Math.abs(shoulder[0] - setX) > 2.0 || Math.abs(shoulder[1] - setY) > 1.55
        || distance(blocker.pos, shoulder) > 2.55 || hold.until - time < .18) {
      releasePassHelp(blocker, context, time);
      continue;
    }
    blocker.fit = shoulder;
    if (hold.helper !== blocker && distance(blocker.pos, shoulder) <= .58 && distance(blocker.pos, rusher.pos) <= 1.56) {
      hold.helper = blocker;
      hold.helped = true;
      hold.helpStart = time;
      hold.helpCredit = 0;
      blocker.helping = rusher;
      context.events.push({ time, text: blocker.player.label + " helped " + partner.player.label + " double " + context.label(rusher.player) + ".",
        lineAction: "help", links: [[blocker.player.id, rusher.player.id], [partner.player.id, rusher.player.id]] });
    } else if (hold.helper === blocker) {
      const support = Math.min((time - hold.helpStart) * .78, rusher.player.rushMove === "bull" ? .43 : .33);
      hold.until += support - hold.helpCredit;
      hold.helpCredit = support;
    }
  }
}

function sortTwists(blockers, threats, context, time) {
  if (time < .28 || time > 2.18) return;
  const livePickup = context.blockingVersion >= TWIST_PICKUP_BLOCKING_VERSION;
  for (const { defender: penetrator, lane } of threats) {
    const hold = penetrator.blocked;
    const post = hold?.blocker;
    if (!hold || hold.passed || time - hold.start < .13 || hold.until - time < .23
        || !penetrator.player.path.length || post.drawnSet) continue;
    for (const take of blockers) {
      if (!adjacentLine(post, take) || take.drawnSet || Math.abs(take.pos[1] - post.pos[1]) > 1.10) continue;
      const side = flank(take.player.x - post.player.x);
      const inside = (post.setPoint[0] + take.setPoint[0]) * .5;
      if ((lane - inside) * side < .20 || distance(take.pos, penetrator.pos) > 2.02) continue;
      const loop = threats.find(threat => {
        const defender = threat.defender;
        return defender !== penetrator && (take.opponent ? defender === take.opponent : !defender.blocked)
          && !defender.blocked?.passed && defender.player.path.length >= 3
          && (defender.player.x - post.player.x) * side > 1.4 && (threat.lane - inside) * side <= -.2
          && distance(post.pos, defender.pos) <= 2.55 && defender.pos[1] >= post.pos[1] - .55;
      });
      if (!loop) continue;
      const looper = loop.defender;
      const loopHold = looper.blocked;
      const freeTakeover = livePickup && !take.opponent;
      if (freeTakeover && (penetrator.beaten.has(take.player.id) || looper.beaten.has(post.player.id))) continue;
      if (freeTakeover && distance(take.pos, penetrator.pos) > CONTACT_REACH) {
        // Close to the outside shoulder while the guard stays on the penetrator.
        take.nextThreat = penetrator;
        take.fit = [penetrator.pos[0] + side * .45, penetrator.pos[1] - .68];
        return null;
      }
      if (hold.helper) releasePassHelp(hold.helper, context, time);
      if (loopHold?.helper) releasePassHelp(loopHold.helper, context, time);
      if (post.helping) releasePassHelp(post, context, time);
      if (take.helping) releasePassHelp(take, context, time);

      hold.blocker = take;
      hold.passed = true;
      take.opponent = penetrator;
      take.tookBlock = true;
      post.opponent = loopHold ? looper : null;
      if (loopHold) {
        loopHold.blocker = post;
        loopHold.passed = true;
      }
      const reachingLoop = freeTakeover && distance(post.pos, looper.pos) > CONTACT_REACH;
      if (reachingLoop) post.redirecting = looper;
      const loopLink = reachingLoop ? [post.player.id, looper.player.id, true] : [post.player.id, looper.player.id];
      context.events.push({ time,
        text: post.player.label + " and " + take.player.label + " sorted the twist. " + take.player.label + " took " + context.label(penetrator.player)
          + " and " + post.player.label + (reachingLoop ? " set for the loop by " : " picked up the loop by ") + context.label(looper.player) + ".",
        lineAction: "twist", links: [[take.player.id, penetrator.player.id], loopLink] });
      return { post, loop };
    }
  }
  return null;
}


function usesFullSlideScan(blocker, context) {
  return context.blockingVersion >= FULL_SLIDE_BLOCKING_VERSION && context.front.scheme.slide === "full"
    && blocker.player.id === "RB" && !blocker.drawnSet;
}

function takeBlock(blocker, threat, time, context, engage) {
  const rusher = threat.defender;
  blocker.marked = rusher;
  blocker.nextThreat = rusher;
  blocker.fit = threat.fit;
  if (distance(blocker.pos, rusher.pos) <= CONTACT_REACH) {
    const latePickup = context.blockingVersion >= LATE_PICKUP_BLOCKING_VERSION && rusher.player.delay >= LATE_RUSH_DELAY;
    const redirectPickup = context.blockingVersion >= TWIST_PICKUP_BLOCKING_VERSION && blocker.redirecting === rusher;
    engage(blocker, rusher, time, context, latePickup || redirectPickup || usesFullSlideScan(blocker, context) ? "pickup" : undefined);
  }
}

function takeScanBlock(back, threat, context, time, engage, backside) {
  const rusher = threat.defender;
  if (back.marked !== rusher) {
    const action = backside ? "RB scanned the backside for " : "RB cleared the backside and stepped across for ";
    context.events.push({ time, text: action + context.label(rusher.player) + ".",
      lineAction: "scan", links: [[back.player.id, rusher.player.id, true]] });
  }
  takeBlock(back, threat, time, context, engage);
}

function isBackside({ defender, lane }, { center, direction }) {
  const width = (lane - center) * direction;
  return width < -.55 || width <= .50 && (defender.player.x - center) * direction < -.55;
}

function scanBackside(back, defense, threats, assigned, context, time, engage) {
  if (!back || back.opponent || back.nextThreat) return false;
  const { center, direction } = context.front;
  const relative = x => (x - center) * direction;
  const tackle = context.play.offense.find(player => player.id === (direction > 0 ? "LT" : "RT"));
  const edge = relative(tackle.x) + .45;
  const own = threats.filter(threat => !threat.defender.blocked && isBackside(threat, context.front));
  const target = own.find(threat => !assigned.has(threat.defender)
    && Math.min(relative(threat.lane), relative(threat.defender.player.x)) <= edge
    && Number.isFinite(fitCost(back, threat, context, time)));
  if (target) {
    takeScanBlock(back, target, context, time, engage, true);
    assigned.add(target.defender);
    return false;
  }
  // A defender still showing at the line can rush late. A visible drop clears the scan.
  return !own.length && !defense.some(defender => !defender.blocked && relative(defender.pos[0]) < -.65
    && relative(defender.pos[0]) >= -10.8 && defender.pos[1] <= 3.25 && (defender.velocity?.[1] ?? 0) <= .85);
}

function meetLateRush(blocker, rusher, passer) {
  const [x, y] = rusher.pos;
  if (y < blocker.pos[1] - .7) return null;
  const timeToQb = distance(rusher.pos, passer) / rusher.speed;
  // Set in the rush lane before chasing the defender's current position.
  for (const share of [.30, .45, .60, .75, .82]) {
    const point = [x + (passer[0] - x) * share, y + (passer[1] - y) * share];
    if (point[1] < passer[1] + 1.15) break;
    const arrival = Math.max(0, distance(blocker.pos, point) - .85) / (blocker.speed * 1.1);
    if (arrival + .05 < timeToQb * share) return point;
  }
  return null;
}

export function closingCheckRush(back, blockers, defense, context, time) {
  const passer = context.quarterback.pos;
  const [scanX] = back.setPoint;
  // Give a visible downhill rush time to reach the scan lane if the line still needs help.
  const horizon = .35;
  const closing = defense.filter(defender => {
    const [x, y] = defender.pos;
    const [vx, vy] = defender.velocity || [0, 0];
    return rushActive(defender, time) && !defender.blocked && vy < -2.0
      && y + vy * horizon <= PROTECTION_THREAT_DEPTH && Math.abs(x + vx * horizon - scanX) <= BACK_FIT_WIDTH
      && meetLateRush(back, defender, passer)
      && !blockers.some(blocker => blocker !== back && blocker.nextThreat === defender && meetLateRush(blocker, defender, passer));
  });
  const arrival = defender => distance(defender.pos, passer) / defender.speed;
  return closing.sort((a, b) => arrival(a) - arrival(b))[0];
}

function redirectDouble(blockers, threat, context, time) {
  const late = threat.defender;
  if (context.blockingVersion < LATE_PICKUP_BLOCKING_VERSION || (late.player.delay || 0) < LATE_RUSH_DELAY
      || context.scramble || context.front.scheme.slide === "man" || context.play.passHelp === "off") return null;
  let post = null;
  let fit = null;
  let best = Infinity;
  for (const blocker of blockers) {
    const hold = blocker.opponent?.blocked;
    const helper = hold?.helper;
    if (!helper || hold.passed || hold.until - time < .25 || !blockers.includes(helper)
        || helper.opponent || helper.nextThreat || blocker.drawnSet || helper.drawnSet || !adjacentLine(blocker, helper)
        || blocker.opponent.pos[1] < helper.pos[1] - .45
        || distance(helper.pos, blocker.opponent.pos) > 1.56) continue;
    const cost = fitCost(blocker, threat, context, time);
    if (cost >= best) continue;
    const meet = meetLateRush(blocker, late, context.quarterback.pos);
    if (!meet) continue;
    best = cost;
    post = blocker;
    fit = meet;
  }
  if (!post) return null;

  const original = post.opponent;
  const hold = original.blocked;
  const helper = hold.helper;
  releasePassHelp(helper, context, time);
  post.opponent = null;
  helper.opponent = original;
  helper.tookBlock = true;
  hold.blocker = helper;
  hold.passed = true;
  post.redirecting = late;
  context.events.push({ time,
    text: helper.player.label + " took " + context.label(original.player) + " so " + post.player.label
      + " could pick up " + context.label(late.player) + ".",
    lineAction: "exchange", links: [[helper.player.id, original.player.id], [post.player.id, late.player.id, true]] });
  return { post, fit };
}

function buildSlideJobs(blockers, threats, context) {
  const { front } = context;
  const side = front.direction;
  const width = threat => (threat.defender.player.x - front.center) * side;
  const nearSide = threats.filter(t => width(t) > .55);
  const away = threats.filter(t => width(t) < -.55).length;
  const declared = Math.abs(front.load) >= 1.78 && flank(front.load) === side;
  if (front.scheme.slide === "man" || away > 1 || nearSide.length < 4
      || (!declared && getLoadSide(threats, front.center) !== side)) return null;

  const jobs = new Map();
  const line = blockers.filter(blocker => blocker.player.role === "line")
    .sort((a, b) => (b.player.x - a.player.x) * side);
  const reserved = new Set();
  const set = (blocker, threat) => {
    if (!blocker || !threat || blocker.followingPath || blocker.opponent || threat.defender.blocked) return;
    jobs.set(blocker, threat.defender);
    reserved.add(threat.defender);
  };
  const tightEnd = blockers.find(blocker => blocker.player.position === "TE" && (blocker.player.x - front.center) * side > 2);
  const widest = nearSide.filter(t => width(t) >= 9.2).sort((a, b) => width(b) - width(a))[0];
  set(tightEnd, widest);

  const edge = nearSide.filter(t => !reserved.has(t.defender) && width(t) >= 5.7 && width(t) <= 10.1)
    .sort((a, b) => (Math.abs(width(a) - 8.3) + a.defender.player.y * .48) - (Math.abs(width(b) - 8.3) + b.defender.player.y * .48))[0];
  set(line[0], edge);

  const inside = nearSide.filter(t => !reserved.has(t.defender) && width(t) <= (edge ? width(edge) - 1.45 : 6.6))
    .sort((a, b) => width(b) - width(a));
  const slideLine = line.slice(edge ? 1 : 0);
  inside.forEach((threat, index) => set(slideLine[index], threat));

  const back = blockers.find(blocker => blocker.player.role === "back" && !usesFullSlideScan(blocker, context));
  if (front.scheme.slide !== "full" || !away) {
    const pickup = nearSide.find(t => !reserved.has(t.defender) && width(t) < 9.6);
    set(back, pickup);
  }
  return jobs;
}

function slideAssignments(blockers, threats, context, time, engage) {
  const reserved = new Set();
  if (!context.slideJobs && time >= .05) context.slideJobs = buildSlideJobs(blockers, threats, context);
  if (!context.slideJobs) return reserved;

  for (const [blocker, defender] of context.slideJobs) {
    if (!blockers.includes(blocker) || blocker.opponent || blocker.nextThreat || blocker.followingPath || defender.blocked || defender.beaten.has(blocker.player.id)) continue;
    const threat = threats.find(item => item.defender === defender);
    if (!threat || defender.pos[1] < blocker.pos[1] - .69) continue;
    if (distance(blocker.pos, threat.fit) > (blocker.player.role === "back" ? 10.8 : 7.1)) continue;
    takeBlock(blocker, threat, time, context, engage);
    reserved.add(defender);
  }
  return reserved;
}

export function coordinateProtection(blockers, defense, time, context, engage) {
  const { front } = context;
  const threats = liveThreats(defense, time, context.quarterback.pos, front);
  const overloadSide = front.scheme.slide !== "man" && time >= .20 ? getLoadSide(threats, front.center) : 0;
  for (const blocker of blockers) {
    blocker.fit = null;
    blocker.setPoint = setPoint(blocker, context.play, front, threats, overloadSide, time);
  }
  const current = context.blockingVersion >= 1;
  if (context.pass || context.catchRun) {
    if (current) for (const blocker of blockers) releasePassHelp(blocker, context, time);
    return;
  }
  const twist = current && sortTwists(blockers, threats, context, time);
  if (twist && !twist.post.opponent) takeBlock(twist.post, twist.loop, time, context, engage);
  // Keep the redirected guard on this rush while he still has an angle.
  for (const blocker of blockers) {
    const rusher = blocker.redirecting;
    if (!rusher) continue;
    const fit = !blocker.opponent && !rusher.blocked && !context.scramble && threats.some(threat => threat.defender === rusher)
      && meetLateRush(blocker, rusher, context.quarterback.pos);
    if (fit) takeBlock(blocker, { defender: rusher, fit }, time, context, engage);
    if (!fit || blocker.opponent) blocker.redirecting = null;
  }
  passOff(blockers, threats, context, time);
  const slide = slideAssignments(blockers, threats, context, time, engage);
  if (twist) slide.add(twist.loop.defender);
  for (const blocker of blockers) if (blocker.redirecting) slide.add(blocker.redirecting);
  const scanBack = !context.scramble && front.scheme.slide === "full"
    && blockers.find(blocker => usesFullSlideScan(blocker, context));
  const mayHelpAcross = scanBackside(scanBack, defense, threats, slide, context, time, engage);

  for (const threat of threats) {
    const rusher = threat.defender;
    if (rusher.blocked || slide.has(rusher)) continue;
    let choice = null;
    let best = Infinity;
    for (const blocker of blockers) {
      if (blocker === scanBack || blocker.opponent || blocker.nextThreat || blocker.followingPath) continue;
      const cost = fitCost(blocker, threat, context, time);
      if (cost >= best) continue;
      best = cost;
      choice = blocker;
    }
    if (choice) {
      takeBlock(choice, threat, time, context, engage);
      continue;
    }
    const backside = scanBack && isBackside(threat, front);
    if (scanBack && !scanBack.opponent && !scanBack.nextThreat && (mayHelpAcross || backside)
        && Number.isFinite(fitCost(scanBack, threat, context, time))) {
      takeScanBlock(scanBack, threat, context, time, engage, backside);
      continue;
    }
    const redirect = redirectDouble(blockers, threat, context, time);
    if (redirect) takeBlock(redirect.post, { ...threat, fit: redirect.fit }, time, context, engage);
  }
  if (current && !context.scramble) scanForHelp(blockers, threats, defense, context, time);
  else if (!current) lendHelp(blockers, threats, context, time);
  else for (const blocker of blockers) releasePassHelp(blocker, context, time);
}

export function engagedRushPoint(defender) {
  const { blocker } = defender.blocked;
  const cut = defender.intent?.[0] ?? blocker.pos[0];
  const slide = clamp((cut - blocker.pos[0]) * .51, -1.4, 1.4);
  return [blocker.pos[0] + slide, blocker.pos[1] + .77];
}
