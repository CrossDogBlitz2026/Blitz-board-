export const FIELD = { left: -26.65, right: 26.65, back: -13, front: 31 };
export const STEP = 1 / 60;

export const PROTECTIONS = {
  five: { name: "5-man protection" },
  back: { name: "Keep RB in (6-man)" },
  check: { name: "RB check-release" },
  max: { name: "Max protect (7-man)" },
  left: { name: "Slide left (5-man)" },
  right: { name: "Slide right (5-man)" }
};

export const QB_RESPONSES = {
  balanced: { name: "Read the coverage" },
  quick: { name: "Quick release" },
  escape: { name: "Scramble under pressure" }
};

export const RUSH_MOVES = {
  balanced: { name: "Balanced" },
  speed: { name: "Speed rush" },
  bull: { name: "Bull rush" },
  counter: { name: "Inside counter" }
};

export const STUNTS = {
  leftTE: { name: "Left T/E · end loops", tackle: "NT", end: "LE", side: -1, looper: "LE" },
  rightTE: { name: "Right T/E · end loops", tackle: "DT", end: "RE", side: 1, looper: "RE" },
  leftET: { name: "Left E/T · tackle loops", tackle: "NT", end: "LE", side: -1, looper: "NT" },
  rightET: { name: "Right E/T · tackle loops", tackle: "DT", end: "RE", side: 1, looper: "DT" }
};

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
    name: "Inside Zone", type: "run", run: { shift: .72 },
    routes: { X: [[-21.8, 13]], H: [[-10.8, 8]], Y: [[10.2, 7]], Z: [[21.8, 14]], RB: [[-1.2, -3.9], [1.25, .6], [2.1, 4.9], [4, 15], [5, 29.5]] },
  },
  stretch: {
    name: "Stretch Right", type: "run", run: { shift: 2.65 },
    routes: { X: [[-21.8, 13]], H: [[-9, 7.5]], Y: [[13, 5.3]], Z: [[21.8, 13]], RB: [[.4, -4.4], [8.8, -2.9], [13.3, 2.1], [16, 9.5], [17.5, 29.5]] },
  },
  power: {
    name: "Power Right", type: "run", run: { shift: .45, landmarks: { RT: [3.6, 1.55], RG: [1.4, 1.4], Y: [8.1, 1.6] } },
    routes: {
      X: [[-21, 14]], H: [[-10, 8]], Z: [[22, 12]],
      LG: [[-2.1, -2.05], [4.45, -1.95], [7.25, .78]],
      RB: [[-1.45, -4.95], [3.3, -3.85], [6.3, -.65], [6.8, 5], [7.6, 29.5]]
    }
  },
  counter: {
    name: "Counter Left", type: "run", run: { shift: -.58, landmarks: { LT: [-5.2, 1.25], LG: [-.8, 1.45] } },
    routes: {
      X: [[-22, 16]], H: [[-9.8, 8]], Y: [[11, 7]], Z: [[22, 15]],
      RG: [[1.85, -1.75], [-4.25, -1.8], [-8.2, .65]],
      RT: [[4, -2.55], [-2.85, -2.5], [-6.1, -.22], [-7.3, 2.8]],
      RB: [[-1.4, -4.9], [-3.55, -4.8], [-6.45, -2.85], [-7.45, 1.75], [-7.75, 11], [-8.2, 29.5]]
    }
  },
  read: {
    name: "Read Option", type: "run", run: { shift: -.75, read: "RE" },
    routes: {
      X: [[-22, 16]], H: [[-10, 8]], Y: [[9.4, 8]], Z: [[24, 14]],
      QB: [[4.9, -4.3], [8.8, -2.45], [10.5, 2], [11.65, 8], [13, 29.5]],
      RB: [[-1.5, -4.85], [-2.75, -3.05], [-3.55, .45], [-4.2, 5.4], [-5.8, 29.5]]
    }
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
  firezone: {
    name: "Nickel Fire Zone",
    align: { WILL: [-4.5, 3.45], NCB: [-10.8, 3.3], FS: [0, 13.9], SS: [11, 6.7] },
    jobs: { ...front, LE: cover("hookLeft"), WILL: rush("bLeft"), NCB: rush("cLeft", .12), MIKE: cover("hook"), LCB: cover("thirdLeft"), RCB: cover("thirdRight"), FS: cover("deep"), SS: cover("curlRight") }
  },
  crossdog: {
    name: "Cross Dog Blitz",
    align: { WILL: [-2.8, 4.2], MIKE: [2.8, 4.2] },
    jobs: {
      ...front, NT: rush("bLeft"),
      WILL: { ...rush("aRight"), path: [[.25, 2.45], [1.2, .06]] },
      MIKE: { ...rush("aLeft", .25), path: [[-.25, 2.7], [-1.2, .06]] },
      NCB: man("H"), LCB: man("X"), RCB: man("Z"), FS: cover("halfLeft"), SS: cover("halfRight")
    }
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
    id, label, name, role, x, y, speed, kind: role === "line" || preset.run?.landmarks?.[id] ? "block" : "route",
    path: (preset.routes[id] || []).map(point => [...point])
  }));
}

export function makeDefense(call) {
  const preset = DEFENSIVE_CALLS[call];
  return defenseLineup.map(([id, label, name, role, x, y, speed]) => {
    const position = preset.align?.[id] || [x, y];
    const job = preset.jobs[id];
    return { id, label, name, role, x: position[0], y: position[1], speed, ...job, path: (job.path || []).map(point => [...point]) };
  });
}

export function createPlay(offenseCall = "mesh", defenseCall = "overload") {
  return {
    offenseCall, defenseCall, protection: "five", qbRead: "auto", qbResponse: "balanced",
    offense: makeOffense(offenseCall), defense: makeDefense(defenseCall)
  };
}

export function protectionJob(play, id) {
  if (OFFENSIVE_CALLS[play.offenseCall].type !== "pass") return null;
  if (id === "RB" && play.protection === "check") return "check";
  if ((id === "RB" && play.protection === "back") || (play.protection === "max" && (id === "RB" || id === "Y"))) return "block";
  return null;
}

export function applyStunt(defense, choice) {
  const stunt = STUNTS[choice];
  const sign = stunt.side;
  const looperIsEnd = stunt.looper === stunt.end;
  const jobs = looperIsEnd
    ? [
      [stunt.tackle, sign > 0 ? "bRight" : "bLeft", 0, [[sign * 5.9, .15], [sign * 5.5, -2.1]]],
      [stunt.end, sign > 0 ? "aRight" : "aLeft", .25, [[sign * 5.1, 1.65], [sign * 1.2, .25], [sign * 1.2, -2.1]]]
    ]
    : [
      [stunt.end, sign > 0 ? "bRight" : "bLeft", 0, [[sign * 3.65, .15], [sign * 3.6, -1.85]]],
      [stunt.tackle, sign > 0 ? "cRight" : "cLeft", .25, [[sign * 5.55, 2.25], [sign * 9.1, .25], [sign * 9.0, -2.65]]]
    ];
  for (const [id, gap, delay, path] of jobs) {
    const player = defense.find(defender => defender.id === id);
    Object.assign(player, rush(gap, delay), { path, finish: "attack" });
  }
  return stunt.looper;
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

export function spyPoint(player, quarterbackX) {
  return [clamp(quarterbackX * .86 + player.x * .14, -18, 18), clamp(player.path.at(-1)?.[1] ?? player.y + .35, 2.6, 7)];
}

function rushSide(player) {
  return Math.sign(player.path.at(-1)?.[0] || GAPS[player.gap || defaultGap(player)].x);
}

function rushEntry(player) {
  if (player.path.length) return player.path;
  const x = player.finish === "contain" ? rushSide(player) * 8.4 : GAPS[player.gap || defaultGap(player)].x;
  return [[x, .06]];
}

function containPoint(player, offenseCenterX, runner) {
  const side = rushSide(player);
  const runnerWidth = (runner[0] - offenseCenterX) * side;
  if (runnerWidth >= 8.05 || runner[1] >= .75) return runner;
  return clampPoint([offenseCenterX + side * Math.max(8.4, runnerWidth + 1.1), clamp(runner[1] + 1.2, -10.7, .85)]);
}

export function defensePath(player, offense) {
  if (player.kind === "zone") return player.path.length ? player.path : [zonePoint(player)];
  if (player.kind === "man") return player.path;
  const quarterback = offense.find(player => player.id === "QB");
  if (player.kind === "spy") return player.path.length ? player.path : [spyPoint(player, quarterback.x)];
  const center = offense.find(player => player.id === "C");
  const finish = player.finish === "contain"
    ? containPoint(player, center.x, origin(quarterback))
    : [quarterback.x, quarterback.y - 1.7];
  return [...rushEntry(player), finish];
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

export function blockingPath(player, play) {
  if (protectionJob(play, player.id) && player.blockPath?.length) return player.blockPath;
  return player.kind === "block" ? player.path : [];
}

export function blockingPoint(player, play) {
  const run = OFFENSIVE_CALLS[play.offenseCall].run;
  const protection = protectionJob(play, player.id);
  const path = blockingPath(player, play);
  if (path.length) return path.at(-1);
  if (player.id === "RB") {
    const passer = play.offense.find(player => player.id === "QB");
    const offset = play.protection === "max" ? -2.1 : 2.1;
    return [passer.x + offset, passer.y + .62];
  }
  if (player.id === "Y" && protection === "block") return [player.x - Math.sign(player.x) * Math.min(2.3, Math.abs(player.x) * .35), -1.7];
  if (run?.landmarks?.[player.id]) return run.landmarks[player.id];
  if (player.role !== "line") return [player.x, 2.0];
  if (run) return [player.x + run.shift, 1.65];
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
  const { off, snapped, isRun, carrier, quarterback, pass, routes, scramble } = playContext;
  const { player, pos } = athlete;
  if (player.kind === "blitz") {
    if (!rushActive(athlete, time)) return pos;
    const pursuit = isRun && time >= .65 ? carrier.pos : quarterback.pos;
    if (athlete.counterPoint) {
      if (distance(pos, athlete.counterPoint) > .46) return athlete.counterPoint;
      athlete.counterPoint = null;
    }
    const finish = player.finish === "contain" ? containPoint(player, off.get("C").player.x, pursuit) : pursuit;
    return rushRoute(athlete, routes.get(player.id), finish);
  }

  if (isRun && time >= .76 + (player.role === "safety" ? .18 : 0)) return carrier.pos;

  if (scramble) {
    const reaction = player.kind === "spy" ? .12 : player.role === "safety" ? .65 : .48;
    if (time >= scramble.start + reaction || quarterback.pos[1] >= 0) {
      if (player.kind === "spy") {
        const [x, y] = quarterback.pos;
        return scramble.turningUpfield ? [x, y + .66] : [x + scramble.side * .92, y + .34];
      }
      return quarterback.pos;
    }
  }

  if (pass && time >= pass.start + .16) {
    const closing = distance(pos, pass.targetPoint);
    const keepOnReceiver = player.kind === "man" && player.target === pass.receiver.player.id;
    if (closing < 5.6 || keepOnReceiver) return pass.targetPoint;
  }

  if (player.kind === "spy") {
    const shadow = spyPoint(player, quarterback.pos[0]);
    return rushRoute(athlete, player.path, shadow);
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

function releaseBlocks(defense, blockers, time, context) {
  for (const rusher of defense) {
    if (!rusher.blocked || time < rusher.blocked.until) continue;
    const blocker = rusher.blocked.blocker;
    blocker.opponent = null;
    rusher.beaten.add(blocker.player.id);
    rusher.blocked = null;
    if (!context.isRun) {
      const move = rusher.player.rushMove;
      const how = move && move !== "balanced" ? " with " + RUSH_MOVES[move].name.toLowerCase() : "";
      context.events.push({ time, text: label(rusher.player) + " beat " + blocker.player.label + how + "." });
      if (move === "counter" && rusher.player.finish !== "contain") {
        const [x, y] = rusher.pos;
        const inside = Math.sign(context.quarterback.pos[0] - x);
        rusher.counterPoint = clampPoint([x + inside * 1.4, y - .7]);
      }
    }
  }
  for (const blocker of blockers) blocker.nextThreat = null;
}

function assignBlocks(blockers, defense, time, context) {
  const { pass, isRun, play, quarterback, events } = context;
  const candidates = [];
  for (const blocker of blockers) {
    if (blocker.opponent) continue;
    const path = blockingPath(blocker.player, play);
    const landmark = blockingPoint(blocker.player, play);
    const setPoint = rushRoute(blocker, path, landmark);
    blocker.setPoint = setPoint;
    blocker.followingPath = blocker.next < path.length - 1;
    if (blocker.followingPath) continue;
    for (const defender of defense) {
      if (context.read?.defender === defender) continue;
      if (defender.blocked || defender.beaten.has(blocker.player.id)) continue;
      if (!isRun && (!rushActive(defender, time) || pass)) continue;
      if (isRun && !rushActive(defender, time) && time < .60) continue;
      if (!isRun && defender.pos[1] < blocker.pos[1] - .65) continue;

      const distanceNow = distance(blocker.pos, defender.pos);
      const maxReach = blocker.player.id === "RB" ? 4.15 : blocker.player.id === "Y" ? 3.15 : 2.55;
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
    const leverage = Math.abs(blocker.setPoint[0] - defender.pos[0]);
    if (isRun) hold -= .42;
    else if (defender.player.rushMove === "speed") hold += leverage >= .68 ? -.3 : .12;
    else if (defender.player.rushMove === "bull") hold -= Math.max(0, .49 - leverage * .27);
    else if (defender.player.rushMove === "counter") hold -= .23;
    hold -= leverage * .18;
    defender.blocked = { blocker, until: time + Math.max(.64, hold) };
    defender.hasBeenBlocked = true;
    blocker.opponent = defender;
    blocker.tookBlock = true;
    events.push({ time, text: blocker.player.label + " picked up " + label(defender.player) + "." });
  }
}

function updateBlocker(blocker, isRun, time) {
  const base = blocker.setPoint;
  if (blocker.opponent) {
    const contact = blocker.opponent.pos;
    const drivenBack = !isRun && blocker.opponent.player.rushMove === "bull" ? .22 : 0;
    const goal = [contact[0] * .44 + base[0] * .56, contact[1] - .82 - drivenBack];
    blocker.pos = travel(blocker.pos, goal, STEP * blocker.player.speed * .59);
    return;
  }
  const threat = blocker.nextThreat;
  const goal = threat ? [threat.pos[0], threat.pos[1] - .52] : base;
  const adjustment = threat || isRun ? 1 : .87;
  const pathSpeed = blocker.followingPath && isRun ? 1.52 : 1;
  const speed = blocker.player.speed * adjustment * pathSpeed * (time < .10 ? .65 : 1);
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
  const quick = context.play.qbResponse === "quick";
  const releaseAt = quick ? Math.max(.58, ready - .42) : ready;
  if (time < releaseAt && (!underPressure || time < (quick ? .58 : .80))) return null;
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
    const shortRelease = airTime * (underPressure ? 3 : quick ? 2.1 : .66);
    const value = space - shortRelease + targetPoint[1] * .047 - index * .23;
    if (value > score) {
      score = value;
      best = { receiver, airTime, targetPoint, predictedSpace: space };
    }
  }
  if (!best) return null;
  const threshold = underPressure ? .92 : quick ? 1.3 : 1.72;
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
    title: (yards < 0 ? "Tackle for loss" : carrier.player.id === "QB" ? "QB keeper" : "Run") + " · " + yardsLabel(yards),
    note: defender ? label(defender.player) + " made the stop." : outOfBounds ? "The runner reached the sideline." : "The runner reached the end of the displayed field."
  };
}

function readOption(context, time) {
  const { read, quarterback, snapped, events } = context;
  if (!read || read.decided || time < .56) return;
  read.decided = true;
  const defensiveEnd = read.defender;
  const kept = defensiveEnd.pos[0] - quarterback.pos[0] < 5.9;
  if (kept) {
    context.carrier = quarterback;
    const [x, y] = quarterback.pos;
    snapped.set("QB", makeSampler({ x, y }, quarterback.player.path, 7.42, time));
  }
  const action = kept ? "QB kept it" : "Handoff to RB";
  const readText = label(defensiveEnd.player) + (kept ? " closed inside." : " held width.");
  events.push({ time, text: action + " · " + readText });
}

function beginScramble(quarterback, defense, time) {
  const [x, y] = quarterback.pos;
  const lanes = [-1, 1].map(side => {
    const exit = clampPoint([x + side * 6.55, y - .18]);
    const corner = clampPoint([exit[0] + side * 1.8, -.15]);
    const gapAtExit = closestDefender(exit, defense).range;
    const gapUpfield = closestDefender(corner, defense).range;
    return { side, exit, corner, score: gapAtExit * .64 + gapUpfield * .36 };
  });
  const lane = lanes[0].score >= lanes[1].score ? lanes[0] : lanes[1];
  return { ...lane, start: time, turningUpfield: false, reachedCorner: false };
}

function advanceScramble(quarterback, scramble, time) {
  if (distance(quarterback.pos, scramble.exit) <= .45) scramble.turningUpfield = true;
  if (scramble.turningUpfield && distance(quarterback.pos, scramble.corner) <= .52) scramble.reachedCorner = true;
  const upfield = [scramble.corner[0], 29.5];
  const goal = scramble.reachedCorner ? upfield : scramble.turningUpfield ? scramble.corner : scramble.exit;
  const acceleration = clamp(.71 + (time - scramble.start) * 1.35, .71, 1);
  quarterback.pos = travel(quarterback.pos, goal, 7.42 * STEP * acceleration);
}

function finishScramble(quarterback, defender, reachedEdge) {
  const yards = Math.round(quarterback.pos[1]);
  const loss = quarterback.pos[1] < 0 && defender;
  const title = (loss ? "Sack on scramble" : "QB scramble") + " · " + yardsLabel(yards);
  let note = "The replay reached its 7.2 s limit.";
  if (defender) note = label(defender.player) + (defender.player.kind === "spy" ? " tracked the quarterback from a spy assignment." : " made the stop.");
  else if (reachedEdge) note = "The quarterback reached the edge of the displayed field.";
  return { kind: yards >= 5 ? "offense" : "defense", title, note };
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
    athlete.isBlocking = eligibleBlock || Boolean(protectionJob(play, player.id));
    athlete.opponent = null;
    return athlete.isBlocking;
  });
  const movers = offense.filter(athlete => !athlete.isBlocking);
  const read = preset.run?.read ? { defender: defense.find(athlete => athlete.player.id === preset.run.read), decided: false } : null;
  const snapped = new Map();
  for (const { player } of offense) {
    let route = player.path;
    if (player.id === "QB") {
      if (read) route = [[player.x + .43, player.y + .24]];
      else if (!route.length) route = [[player.x, player.y - (isRun ? .38 : play.offenseCall === "slants" ? 1.0 : 2.35)]];
    }
    const wait = player.id === "RB" && isRun ? .16 : .025;
    snapped.set(player.id, makeSampler(player, route, player.speed, wait));
  }
  const routes = new Map(play.defense.map(player => [player.id, rushEntry(player)]));
  const frames = [];
  const events = [{ time: 0, text: "Snap" }];
  const checkRelease = protectionJob(play, "RB") === "check" && carrier.player.kind !== "block";
  let checkComplete = false;
  let ball = [...snap.pos];
  let pressure = null;
  let pass = null;
  let scramble = null;
  let result = null;
  const context = { off, snapped, isRun, carrier, quarterback, play, routes, read, pass: null, scramble: null, events };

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
    for (const mover of movers) {
      if (mover !== quarterback || !scramble) mover.pos = snapped.get(mover.player.id)(time);
    }
    if (scramble) advanceScramble(quarterback, scramble, time);

    releaseBlocks(defense, blockers, time, context);
    assignBlocks(blockers, defense, time, context);
    if (checkRelease && !checkComplete && time >= 1.12 && !pass && !scramble) {
      if (carrier.tookBlock) {
        checkComplete = true;
        events.push({ time, text: "RB stayed in after taking a rusher." });
      } else if (!carrier.nextThreat) {
        checkComplete = true;
        carrier.isBlocking = false;
        blockers.splice(blockers.indexOf(carrier), 1);
        movers.push(carrier);
        const spot = { x: carrier.pos[0], y: carrier.pos[1] };
        snapped.set("RB", makeSampler(spot, carrier.player.path, carrier.player.speed, time));
        events.push({ time, text: carrier.player.path.length ? "RB checked for pressure and released." : "RB found no immediate rusher." });
      }
    }
    for (const blocker of blockers) updateBlocker(blocker, isRun, time);

    const flightPoint = pass ? mix(pass.origin, pass.targetPoint, clamp((time - pass.start) / pass.airTime, 0, 1)) : null;
    for (const defender of defense) {
      const goal = defender.blocked
        ? [defender.blocked.blocker.pos[0], defender.blocked.blocker.pos[1] + .80]
        : defensiveGoal(defender, context, time);
      const burst = Math.min(1, .50 + time * 2.3);
      const speedRush = !isRun && defender.player.kind === "blitz" && defender.player.rushMove === "speed" ? 1.115 : 1;
      const speed = defender.player.speed * (defender.blocked ? .39 : speedRush);
      defender.pos = travel(defender.pos, goal, speed * STEP * burst);
    }

    readOption(context, time);
    if (time < .16) {
      ball = mix(origin(snap.player), quarterback.pos, time / .16);
    } else if (isRun && time < .60 && context.carrier === carrier) {
      ball = mix(quarterback.pos, carrier.pos, clamp((time - .29) / .31, 0, 1));
    } else if (isRun) {
      ball = [...context.carrier.pos];
    } else {
      ball = flightPoint || [...quarterback.pos];
    }

    if (tick === 36 && isRun && !read) events.push({ time, text: "Handoff to RB" });
    if (isRun && time >= .60) {
      const runner = context.carrier;
      const nearest = closestDefender(runner.pos, defense);
      const reachedSideline = Math.abs(runner.pos[0]) >= FIELD.right - .48;
      if (nearest.range <= 1.06 || reachedSideline || runner.pos[1] >= 29.45) {
        result = finishRun(runner, nearest.range <= 1.06 ? nearest.found : null, reachedSideline);
      }
    }

    if (!isRun && pass && time >= pass.end) result = finishPass(pass, defense, pressure);
    if (!isRun && !pass && time >= .24) {
      const liveRush = defense.filter(athlete => rushActive(athlete, time));
      const nearest = closestDefender(quarterback.pos, liveRush);
      if (!pressure && nearest.range <= 2.45) {
        pressure = { time, player: nearest.found.player, free: !nearest.found.hasBeenBlocked };
        events.push({ time, text: "First pressure · " + summarizePressure(pressure) });
      }
      if (scramble) {
        const tackle = closestDefender(quarterback.pos, defense);
        const reachedEdge = quarterback.pos[1] >= 29.45 || Math.abs(quarterback.pos[0]) >= FIELD.right - .48;
        if (tackle.range <= 1.06 || reachedEdge) result = finishScramble(quarterback, tackle.range <= 1.06 ? tackle.found : null, reachedEdge);
      } else if (nearest.range <= 1.03) {
        const yards = Math.round(quarterback.pos[1]);
        const tackler = label(nearest.found.player);
        const note = pressure.player.id === nearest.found.player.id
          ? tackler + (pressure.free ? " came through unblocked for the sack." : " beat their block for the sack.")
          : tackler + " made the sack. " + summarizePressure(pressure);
        result = { kind: "defense", title: "Sack · " + yardsLabel(yards), note };
      } else if (play.qbResponse === "escape" && time >= .64 && nearest.range <= 3.65) {
        scramble = beginScramble(quarterback, defense, time);
        context.scramble = scramble;
        events.push({ time, text: "QB broke " + (scramble.side < 0 ? "left" : "right") + " from the pocket." });
      } else {
        pass = choosePass(context, defense, time, preset.reads, play.qbRead, preset.ready, nearest.range <= 2.45);
        context.pass = pass;
        if (pass) events.push({ time, text: "QB threw to " + pass.receiver.player.label + "." });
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
    const runner = context.carrier;
    result = { kind: "neutral", title: (runner.player.id === "QB" ? "QB keeper" : "Run") + " · " + yardsLabel(Math.round(runner.pos[1])), note: "The replay reached its 7.2 s limit." };
  }
  if (!result && scramble) result = finishScramble(quarterback, null, false);
  if (!result) result = { kind: "neutral", title: "Play ended", note: "The replay reached its 7.2 s limit." };
  events.push({ time: duration, text: result.title });
  return { frames, events, result, pressure, pass, scramble, duration, rushers: defense.filter(athlete => athlete.player.kind === "blitz").length, isRun };
}
