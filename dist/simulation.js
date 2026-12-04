export const FIELD = { left: -26.65, right: 26.65, back: -13, front: 31 };
export const STEP = 1 / 60;

export const GAPS = {
  aLeft: { name: "Left A gap", x: -1.2 },
  aRight: { name: "Right A gap", x: 1.2 },
  bLeft: { name: "Left B gap", x: -3.7 },
  bRight: { name: "Right B gap", x: 3.7 },
  cLeft: { name: "Left edge", x: -8.4 },
  cRight: { name: "Right edge", x: 8.4 }
};

export const ZONES = {
  flatLeft: { name: "Left flat", point: [-18.5, 4] },
  flatRight: { name: "Right flat", point: [18.5, 4] },
  hookLeft: { name: "Left hook", point: [-8, 8] },
  hook: { name: "Middle hook", point: [0, 7.5] },
  hookRight: { name: "Right hook", point: [8, 8] },
  curlLeft: { name: "Left curl", point: [-14, 10] },
  curlRight: { name: "Right curl", point: [14, 10] },
  thirdLeft: { name: "Deep left third", point: [-17, 19] },
  deep: { name: "Deep middle", point: [0, 21] },
  thirdRight: { name: "Deep right third", point: [17, 19] },
  halfLeft: { name: "Deep left half", point: [-11, 21] },
  halfRight: { name: "Deep right half", point: [11, 21] }
};

const offenseLineup = [
  ["X", "X", "Left wide receiver", "receiver", -21.8, -.35, 8.5],
  ["H", "H", "Slot receiver", "receiver", -10.8, -1.45, 8.25],
  ["LT", "LT", "Left tackle", "line", -4.9, -.35, 4.4],
  ["LG", "LG", "Left guard", "line", -2.45, -.35, 4.3],
  ["C", "C", "Center", "line", 0, -.35, 4.25],
  ["RG", "RG", "Right guard", "line", 2.45, -.35, 4.3],
  ["RT", "RT", "Right tackle", "line", 4.9, -.35, 4.4],
  ["Y", "Y", "Tight end", "receiver", 10.2, -.35, 7.8],
  ["Z", "Z", "Right wide receiver", "receiver", 21.8, -1.45, 8.5],
  ["QB", "QB", "Quarterback", "qb", 0, -5, 5.1],
  ["RB", "RB", "Running back", "back", -3.2, -5.2, 8]
];

const defenseLineup = [
  ["LE", "LE", "Left defensive end", "front", -6.8, 1.75, 6.6],
  ["NT", "NT", "Nose tackle", "front", -1.35, 1.55, 5.8],
  ["DT", "DT", "Defensive tackle", "front", 3.85, 1.55, 5.9],
  ["RE", "RE", "Right defensive end", "front", 6.9, 1.75, 6.6],
  ["WILL", "W", "Will linebacker", "linebacker", -4, 4.6, 7.5],
  ["MIKE", "M", "Mike linebacker", "linebacker", 3.1, 4.6, 7.65],
  ["NCB", "N", "Nickel corner", "corner", -11.3, 5, 8.25],
  ["LCB", "CB", "Left cornerback", "corner", -21.4, 5.4, 8.45],
  ["RCB", "CB", "Right cornerback", "corner", 21.4, 5.4, 8.45],
  ["FS", "FS", "Free safety", "safety", -8.9, 14, 8.2],
  ["SS", "SS", "Strong safety", "safety", 8.9, 13, 8.1]
];

export const OFFENSIVE_CALLS = {
  mesh: {
    name: "Mesh", type: "pass", ready: 1.47, reads: ["H", "Y", "X", "RB", "Z"],
    routes: { X: [[-21.8, 9], [-11, 16]], H: [[-10.5, 4.6], [16, 5.5]], Y: [[10, 5.8], [-16, 6.4]], Z: [[21.7, 18], [20, 28]], RB: [[-4.8, -3.5], [-15.5, 2.5]] },
  },
  slants: {
    name: "Quick Slants", type: "pass", ready: 1.03, reads: ["X", "Z", "Y", "RB", "H"],
    routes: { X: [[-21.65, 3.4], [-7.5, 14]], H: [[-12, 2.5], [-21.7, 2.2]], Y: [[10.1, 7], [6.5, 18]], Z: [[21.7, 3.4], [7.8, 14]], RB: [[-10, -3.2], [-20, 1]] },
  },
  flood: {
    name: "Flood Right", type: "pass", ready: 1.66, reads: ["Y", "Z", "H", "RB", "X"],
    routes: { X: [[-21.1, 11], [-3.5, 19]], H: [[-8.5, 6], [20.5, 9]], Y: [[10.2, 10.5], [23, 14]], Z: [[25.5, 1.7], [25.5, 7]], RB: [[-3, 2.4], [2.5, 4]] },
  },
  verts: {
    name: "Four Verticals", type: "pass", ready: 1.92, reads: ["Y", "H", "X", "Z", "RB"],
    routes: { X: [[-22.5, 12], [-22.5, 29.5]], H: [[-9.3, 9.5], [-8, 29.5]], Y: [[9.6, 12], [8, 29.5]], Z: [[22.3, 12], [22.3, 29.5]], RB: [[-5, -2.5], [-8.5, 2.7]] },
  },
  inside: {
    name: "Inside Zone", type: "run",
    routes: { X: [[-21.8, 13]], H: [[-10.8, 8]], Y: [[10.2, 7]], Z: [[21.8, 14]], RB: [[-1.2, -3.9], [1.25, .6], [2.1, 4.9], [4, 15], [5, 29.5]] },
  },
  stretch: {
    name: "Stretch Right", type: "run",
    routes: { X: [[-21.8, 13]], H: [[-9, 7.5]], Y: [[13, 5.3]], Z: [[21.8, 13]], RB: [[.4, -4.4], [8.8, -2.9], [13.3, 2.1], [16, 9.5], [17.5, 29.5]] },
  },
  blank: { name: "Blank Pass", type: "pass", ready: 1.45, reads: ["X", "Y", "H", "Z", "RB"], routes: {} }
};

const rush = (gap, delay = 0) => ({ kind: "blitz", gap, delay });
const cover = zone => ({ kind: "zone", zone });
const man = target => ({ kind: "man", target });
const front = { LE: rush("cLeft"), NT: rush("aLeft"), DT: rush("bRight"), RE: rush("cRight") };

export const DEFENSIVE_CALLS = {
  overload: {
    name: "Nickel Overload",
    align: { MIKE: [2.25, 3.4], SS: [11, 3.55], FS: [-.3, 14.75] },
    jobs: { ...front, WILL: cover("hook"), MIKE: rush("aRight"), NCB: man("H"), LCB: man("X"), RCB: man("Z"), FS: cover("deep"), SS: rush("cRight", .15) }
  },
  doubleA: {
    name: "Double A-gap Blitz",
    align: { MIKE: [1.22, 2.65], WILL: [-1.5, 2.95] },
    jobs: { ...front, NT: rush("bLeft"), MIKE: rush("aRight"), WILL: rush("aLeft"), NCB: man("H"), LCB: man("X"), RCB: man("Z"), FS: cover("halfLeft"), SS: cover("halfRight") }
  },
  cover2: {
    name: "Cover 2",
    jobs: { ...front, WILL: cover("hookLeft"), MIKE: cover("hookRight"), NCB: cover("hook"), LCB: cover("flatLeft"), RCB: cover("flatRight"), FS: cover("halfLeft"), SS: cover("halfRight") }
  },
  cover3: {
    name: "Cover 3",
    align: { FS: [-.15, 13.9], SS: [12.1, 5.2] },
    jobs: { ...front, WILL: cover("hookLeft"), MIKE: cover("hookRight"), NCB: cover("curlLeft"), LCB: cover("thirdLeft"), RCB: cover("thirdRight"), FS: cover("deep"), SS: cover("curlRight") }
  },
  cover1: {
    name: "Cover 1 Robber",
    align: { FS: [0, 14.2], SS: [3.6, 10] },
    jobs: { ...front, WILL: man("RB"), MIKE: man("Y"), NCB: man("H"), LCB: man("X"), RCB: man("Z"), FS: cover("deep"), SS: cover("hook") }
  }
};

export const ELIGIBLE = ["X", "H", "Y", "Z", "RB"];

export function makeOffense(call) {
  const preset = OFFENSIVE_CALLS[call];
  return offenseLineup.map(([id, label, name, role, x, y, speed]) => ({
    id, label, name, role, x, y, speed, kind: role === "line" ? "block" : "route",
    path: (preset.routes[id] || []).map(point => [...point])
  }));
}

export function makeDefense(call) {
  const preset = DEFENSIVE_CALLS[call];
  return defenseLineup.map(([id, label, name, role, x, y, speed]) => {
    const position = preset.align?.[id] || [x, y];
    return { id, label, name, role, x: position[0], y: position[1], speed, ...preset.jobs[id], path: [] };
  });
}

export function createPlay(offenseCall = "mesh", defenseCall = "overload") {
  return {
    offenseCall, defenseCall, protection: "five", qbRead: "auto",
    offense: makeOffense(offenseCall), defense: makeDefense(defenseCall)
  };
}

export function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

export function clampPoint([x, y]) {
  return [clamp(x, FIELD.left + .45, FIELD.right - .45), clamp(y, FIELD.back + .5, FIELD.front - .45)];
}

const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const origin = player => [player.x, player.y];
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

function travel(from, to, amount) {
  const length = distance(from, to);
  return length <= amount ? [...to] : mix(from, to, amount / length);
}

export function defaultGap(player) {
  if (Math.abs(player.x) >= 5.5) return player.x < 0 ? "cLeft" : "cRight";
  if (Math.abs(player.x) >= 2.6) return player.x < 0 ? "bLeft" : "bRight";
  return player.x < 0 ? "aLeft" : "aRight";
}

export function defaultZone(player) {
  if (player.y >= 9) return player.x < -4 ? "halfLeft" : player.x > 4 ? "halfRight" : "deep";
  if (Math.abs(player.x) > 12) return player.x < 0 ? "flatLeft" : "flatRight";
  return player.x < -3.5 ? "hookLeft" : player.x > 3.5 ? "hookRight" : "hook";
}

export function defaultMan(player) {
  if (player.x < -16) return "X";
  if (player.x > 16) return "Z";
  if (player.x < -5) return "H";
  return player.x > 2.5 ? "Y" : "RB";
}

export function zonePoint(player) {
  return player.path.at(-1) || ZONES[player.zone || defaultZone(player)].point;
}

function rushEntry(player) {
  if (player.path.length) return player.path;
  const x = GAPS[player.gap || defaultGap(player)].x;
  return [[x, .06]];
}

export function defensePath(player, offense) {
  if (player.kind === "zone") return player.path.length ? player.path : [zonePoint(player)];
  if (player.kind === "man") return player.path;
  const quarterback = offense.find(player => player.id === "QB");
  return [...rushEntry(player), [quarterback.x, quarterback.y - 1.7]];
}

export function routeTemplate(player, type) {
  const [x, y] = origin(player);
  const side = x < 0 ? -1 : 1;
  const pointsByType = {
    streak: [[x, y + 28]],
    slant: [[x, y + 4.2], [x - side * 13, y + 15]],
    out: [[x, y + 8], [x + side * 11, y + 9.2]],
    in: [[x, y + 8], [x - side * 15, y + 8]],
    post: [[x, y + 10], [x - side * 14, y + 25]],
    corner: [[x, y + 9], [x + side * 11, y + 23]],
    flat: [[x + side * 5, y + 2.5], [x + side * 12, y + 4]],
    curl: [[x, y + 11], [x - side * 2, y + 8.4]],
    cross: [[x, y + 4.7], [-side * 14, y + 6.6]]
  };
  return (pointsByType[type] || []).map(clampPoint);
}

function makeSampler(player, points, speed, wait = 0) {
  const path = [origin(player), ...points];
  let length = 0;
  const legs = path.slice(1).map((point, index) => {
    const start = path[index];
    const prior = length;
    length += distance(start, point);
    return { start, point, prior, end: length };
  });
  return time => {
    const elapsed = Math.max(0, time - wait);
    const covered = (elapsed - .09 * (1 - Math.exp(-elapsed / .09))) * speed;
    const leg = legs.find(segment => segment.end > covered);
    if (!leg) return [...path.at(-1)];
    return mix(leg.start, leg.point, (covered - leg.prior) / (leg.end - leg.prior));
  };
}

function makeAthlete(player) {
  return { player, pos: origin(player), next: 0, blocked: null, hasBeenBlocked: false, beaten: new Set() };
}

function blockingPoint(blocker, play, isRun) {
  const { player } = blocker;
  if (player.path.length && player.kind === "block") return player.path.at(-1);
  if (player.id === "RB") return [play.offense.find(player => player.id === "QB").x + 2.1, -4.4];
  if (player.role !== "line") return [player.x, 2.0];

  if (isRun) {
    const shift = play.offenseCall === "stretch" ? 2.65 : .72;
    return [player.x + shift, 1.65];
  }
  const slide = play.protection === "left" ? -.95 : play.protection === "right" ? .95 : 0;
  const outside = Math.abs(player.x) > 4;
  return [player.x + slide + (outside ? Math.sign(player.x) * .6 : 0), outside ? -1.96 : -1.18];
}

function rushActive(athlete, time) {
  return athlete.player.kind === "blitz" && time >= (athlete.player.delay || 0);
}

function rushRoute(athlete, path, fallback) {
  if (athlete.next >= path.length) return fallback;
  const waypoint = path[athlete.next];
  if (distance(athlete.pos, waypoint) < .46) athlete.next++;
  return path[athlete.next] || fallback;
}

function defensiveGoal(athlete, playContext, time) {
  const { off, snapped, isRun, carrier, quarterback, pass, routes } = playContext;
  const { player, pos } = athlete;
  if (player.kind === "blitz") {
    if (!rushActive(athlete, time)) return pos;
    const pursuit = isRun && time >= .65 ? carrier.pos : quarterback.pos;
    return rushRoute(athlete, routes.get(player.id), pursuit);
  }

  if (isRun && time >= .76 + (player.role === "safety" ? .18 : 0)) return carrier.pos;

  if (pass && time >= pass.start + .16) {
    const closing = distance(pos, pass.targetPoint);
    const keepOnReceiver = player.kind === "man" && player.target === pass.receiver.player.id;
    if (closing < 5.6 || keepOnReceiver) return pass.targetPoint;
  }

  if (player.path.length && athlete.next < player.path.length) {
    return rushRoute(athlete, player.path, player.kind === "zone" ? zonePoint(player) : off.get(player.target).pos);
  }
  if (player.kind === "man") {
    const readLag = .12 + (player.role === "linebacker" ? .07 : 0);
    const target = off.get(player.target);
    if (!target) return origin(player);
    const point = target.isBlocking ? target.pos : snapped.get(target.player.id)(Math.max(0, time - readLag));
    return [point[0] - Math.sign(point[0]) * .35, point[1] + .65];
  }

  const anchor = zonePoint(player);
  const deep = anchor[1] > 13;
  const half = player.zone === "halfLeft" || player.zone === "halfRight";
  const width = deep ? (half && !player.path.length ? 13.4 : 8.3) : 5.4;
  const depth = deep ? 9.5 : 4.6;
  let closest = null;
  let closestDistance = 1;
  for (const id of ELIGIBLE) {
    const receiver = off.get(id);
    if (!receiver || receiver.isBlocking) continue;
    const range = Math.hypot((anchor[0] - receiver.pos[0]) / width, (anchor[1] - receiver.pos[1]) / depth);
    if (range < closestDistance) {
      closest = receiver.pos;
      closestDistance = range;
    }
  }
  if (!closest) return anchor;
  const leverage = [closest[0], closest[1] + (deep ? 1.15 : .65)];
  return mix(anchor, leverage, deep ? .89 : .72);
}

function releaseBlocks(defense, blockers, time) {
  for (const rusher of defense) {
    if (rusher.blocked && time >= rusher.blocked.until) {
      rusher.blocked.blocker.opponent = null;
      rusher.beaten.add(rusher.blocked.blocker.player.id);
      rusher.blocked = null;
    }
  }
  for (const blocker of blockers) blocker.nextThreat = null;
}

function assignBlocks(blockers, defense, time, context) {
  const { pass, isRun, play, quarterback } = context;
  const candidates = [];
  for (const blocker of blockers) {
    if (blocker.opponent) continue;
    const setPoint = blockingPoint(blocker, play, isRun);
    blocker.setPoint = setPoint;
    for (const defender of defense) {
      if (defender.blocked || defender.beaten.has(blocker.player.id)) continue;
      if (!isRun && (!rushActive(defender, time) || pass)) continue;
      if (isRun && !rushActive(defender, time) && time < .60) continue;
      if (!isRun && defender.pos[1] < blocker.pos[1] - .65) continue;

      const distanceNow = distance(blocker.pos, defender.pos);
      const maxReach = blocker.player.id === "RB" ? 3.7 : 2.55;
      if (distanceNow > maxReach || distance(setPoint, defender.pos) > maxReach + 1.1) continue;
      if (!isRun && Math.abs(setPoint[0] - defender.pos[0]) > maxReach - .12) continue;
      const leverage = distance(setPoint, defender.pos) * .35;
      const priority = isRun ? 0 : distance(defender.pos, quarterback.pos) * .10;
      candidates.push({ blocker, defender, distanceNow, score: distanceNow + leverage + priority });
    }
  }
  candidates.sort((a, b) => a.score - b.score);
  const reserved = new Set();
  for (const { blocker, defender, distanceNow } of candidates) {
    if (blocker.nextThreat || reserved.has(defender)) continue;
    blocker.nextThreat = defender;
    reserved.add(defender);
    if (distanceNow > 1.26) continue;

    let hold = blocker.player.role === "line" ? 2.25 : 1.05;
    if (isRun) hold -= .42;
    hold -= Math.abs(blocker.setPoint[0] - defender.pos[0]) * .18;
    defender.blocked = { blocker, until: time + Math.max(.64, hold) };
    defender.hasBeenBlocked = true;
    blocker.opponent = defender;
  }
}

function updateBlocker(blocker, isRun, time) {
  const base = blocker.setPoint;
  if (blocker.opponent) {
    const contact = blocker.opponent.pos;
    const goal = [contact[0] * .44 + base[0] * .56, contact[1] - .82];
    blocker.pos = travel(blocker.pos, goal, STEP * blocker.player.speed * .59);
    return;
  }
  const threat = blocker.nextThreat;
  const goal = threat ? [threat.pos[0], threat.pos[1] - .52] : base;
  const adjustment = threat || isRun ? 1 : .87;
  const speed = blocker.player.speed * adjustment * (time < .10 ? .65 : 1);
  blocker.pos = travel(blocker.pos, goal, STEP * speed);
}

function closestDefender(point, defense) {
  let found = null;
  let range = Infinity;
  for (const defender of defense) {
    if (defender.blocked) continue;
    const gap = distance(point, defender.pos);
    if (gap < range) {
      found = defender;
      range = gap;
    }
  }
  return { found, range };
}

function choosePass(context, defense, time, readOrder, qbRead, ready, underPressure) {
  if (time < ready && (!underPressure || time < .80)) return null;
  const { off, snapped, quarterback } = context;
  const ids = qbRead === "auto" ? readOrder : [qbRead];
  let best = null;
  let score = -Infinity;
  for (const [index, id] of ids.entries()) {
    const receiver = off.get(id);
    if (!receiver || receiver.isBlocking || !receiver.player.path.length) continue;
    const airTime = clamp(distance(quarterback.pos, receiver.pos) / 24, .29, 1.25);
    const targetPoint = snapped.get(id)(time + airTime);
    const { range } = closestDefender(targetPoint, defense);
    const currentSpace = closestDefender(receiver.pos, defense).range;
    const space = Math.min(range, currentSpace + 1.4);
    const shortRelease = underPressure ? airTime * 3 : airTime * .66;
    const value = space - shortRelease + targetPoint[1] * .047 - index * .23;
    if (value > score) {
      score = value;
      best = { receiver, airTime, targetPoint, predictedSpace: space };
    }
  }
  if (!best) return null;
  const threshold = underPressure ? .92 : 1.72;
  if (best.predictedSpace >= threshold || time > 3.1) {
    return { ...best, start: time, end: time + best.airTime, origin: [...quarterback.pos] };
  }
  return null;
}

function yardsLabel(yards) {
  if (yards === 0) return "0 yd";
  return (yards > 0 ? "+" : "−") + Math.abs(yards) + " yd";
}

function label(player) {
  if (!player) return "";
  return ({
    WILL: "Will", MIKE: "Mike", LCB: "Left CB", RCB: "Right CB",
    LE: "Left end", RE: "Right end", NCB: "Nickel"
  })[player.id] || player.label;
}

function summarizePressure(pressure) {
  if (!pressure) return "";
  return label(pressure.player) + (pressure.free ? " came through unblocked." : " beat their block.");
}

function finishPass(pass, defense, pressure) {
  const nearest = closestDefender(pass.targetPoint, defense);
  const gap = nearest.range;
  const receiver = pass.receiver.player.label;
  if (gap <= .54 && nearest.found.player.kind !== "blitz") {
    return { kind: "defense", title: "Interception", note: label(nearest.found.player) + " reached the catch point ahead of " + receiver + "." };
  }
  if (gap <= 1.35) {
    return { kind: "defense", title: "Pass broken up", note: label(nearest.found.player) + " was " + gap.toFixed(1) + " yd from " + receiver + " at the catch point." };
  }
  const yards = Math.round(pass.targetPoint[1]);
  const extra = pressure ? " " + summarizePressure(pressure) : "";
  return {
    kind: yards >= 10 ? "offense" : "neutral",
    title: "Complete to " + receiver + " · " + yardsLabel(yards),
    note: receiver + " had " + gap.toFixed(1) + " yd of separation at the catch." + extra
  };
}

function finishRun(carrier, defender, outOfBounds) {
  const yards = Math.round(carrier.pos[1]);
  const positive = yards >= 5;
  return {
    kind: positive ? "offense" : "defense",
    title: (yards < 0 ? "Tackle for loss" : "Run") + " · " + yardsLabel(yards),
    note: defender ? label(defender.player) + " made the stop." : outOfBounds ? "The runner reached the sideline." : "The runner reached the end of the displayed field."
  };
}

export function simulate(play) {
  const preset = OFFENSIVE_CALLS[play.offenseCall];
  const isRun = preset.type === "run";
  const offense = play.offense.map(makeAthlete);
  const defense = play.defense.map(makeAthlete);
  const off = new Map(offense.map(athlete => [athlete.player.id, athlete]));
  const quarterback = off.get("QB");
  const carrier = off.get("RB");
  const snap = off.get("C");
  const blockers = offense.filter(athlete => {
    const { player } = athlete;
    const eligibleBlock = player.kind === "block" && player.id !== "QB" && !(isRun && player.id === "RB");
    athlete.isBlocking = eligibleBlock || (!isRun && player.id === "RB" && play.protection === "back");
    athlete.opponent = null;
    return athlete.isBlocking;
  });
  const movers = offense.filter(athlete => !athlete.isBlocking);
  const snapped = new Map();
  for (const { player } of offense) {
    let route = player.path;
    if (player.id === "QB" && !route.length) {
      route = [[player.x, player.y - (isRun ? .38 : play.offenseCall === "slants" ? 1.0 : 2.35)]];
    }
    const wait = player.id === "RB" && isRun ? .16 : .025;
    snapped.set(player.id, makeSampler(player, route, player.speed, wait));
  }
  const routes = new Map(play.defense.map(player => [player.id, rushEntry(player)]));
  const frames = [];
  let ball = [...snap.pos];
  let pressure = null;
  let pass = null;
  let result = null;
  const context = { off, snapped, isRun, carrier, quarterback, play, routes, pass: null };

  function record() {
    frames.push({
      offense: offense.map(athlete => [...athlete.pos]), defense: defense.map(athlete => [...athlete.pos]),
      ball: [...ball], blocks: defense.flatMap((defender, index) => (
        defender.blocked ? [[offense.indexOf(defender.blocked.blocker), index]] : []
      ))
    });
  }

  record();
  for (let tick = 1; tick <= 432; tick++) {
    const time = tick * STEP;
    for (const mover of movers) mover.pos = snapped.get(mover.player.id)(time);

    releaseBlocks(defense, blockers, time);
    assignBlocks(blockers, defense, time, context);
    for (const blocker of blockers) updateBlocker(blocker, isRun, time);

    const flightPoint = pass ? mix(pass.origin, pass.targetPoint, clamp((time - pass.start) / pass.airTime, 0, 1)) : null;
    for (const defender of defense) {
      const goal = defender.blocked
        ? [defender.blocked.blocker.pos[0], defender.blocked.blocker.pos[1] + .80]
        : defensiveGoal(defender, context, time);
      const burst = Math.min(1, .50 + time * 2.3);
      const speed = defender.blocked ? defender.player.speed * .39 : defender.player.speed;
      defender.pos = travel(defender.pos, goal, speed * STEP * burst);
    }

    if (time < .16) {
      ball = mix(origin(snap.player), quarterback.pos, time / .16);
    } else if (isRun && time < .60) {
      ball = mix(quarterback.pos, carrier.pos, clamp((time - .29) / .31, 0, 1));
    } else if (isRun) {
      ball = [...carrier.pos];
    } else {
      ball = flightPoint || [...quarterback.pos];
    }

    if (isRun && time >= .60) {
      const nearest = closestDefender(carrier.pos, defense);
      const reachedSideline = Math.abs(carrier.pos[0]) >= FIELD.right - .48;
      if (nearest.range <= 1.06 || reachedSideline || carrier.pos[1] >= 29.45) {
        result = finishRun(carrier, nearest.range <= 1.06 ? nearest.found : null, reachedSideline);
      }
    }

    if (!isRun && pass && time >= pass.end) result = finishPass(pass, defense, pressure);
    if (!isRun && !pass && time >= .24) {
      const liveRush = defense.filter(athlete => rushActive(athlete, time));
      const nearest = closestDefender(quarterback.pos, liveRush);
      if (!pressure && nearest.range <= 2.45) {
        pressure = { time, player: nearest.found.player, free: !nearest.found.hasBeenBlocked };
      }
      if (nearest.range <= 1.03) {
        const yards = Math.round(quarterback.pos[1]);
        const tackler = label(nearest.found.player);
        const note = pressure.player.id === nearest.found.player.id
          ? tackler + (pressure.free ? " came through unblocked for the sack." : " beat their block for the sack.")
          : tackler + " made the sack. " + summarizePressure(pressure);
        result = { kind: "defense", title: "Sack · " + yardsLabel(yards), note };
      } else {
        pass = choosePass(context, defense, time, preset.reads, play.qbRead, preset.ready, nearest.range <= 2.45);
        context.pass = pass;
        if (!pass && time >= 4.25) {
          result = { kind: "defense", title: "Throwaway", note: "The quarterback held the ball for 4.25 s without taking a throw." };
        }
      }
    }
    record();
    if (result) break;
  }

  const duration = (frames.length - 1) * STEP;
  if (!result && isRun) {
    result = { kind: "neutral", title: "Run · " + yardsLabel(Math.round(carrier.pos[1])), note: "The replay reached its 7.2 s limit." };
  }
  if (!result) result = { kind: "neutral", title: "Play ended", note: "The replay reached its 7.2 s limit." };
  return { frames, result, pressure, pass, duration, rushers: defense.filter(athlete => athlete.player.kind === "blitz").length, isRun };
}
