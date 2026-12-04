import { PROTECTIONS, coordinateProtection, engagedRushPoint, passSet, protectionFront } from "./protection.js";
import { expectedCompletion, repRoll } from "./rep-stats.js";
import { FIELD, HASHES, gameSituation, shiftedPlayer, spotResult } from "./situation.js";
import { buildMotion, receiverDistribution, matchReceiver } from "./motion.js";

export { FIELD, PROTECTIONS, protectionFront };
export const STEP = 1 / 60;

export const PERSONNEL = {
  "11": { name: "11 · 3 WR, 1 TE, 1 RB" },
  "10": { name: "10 · 4 WR, 1 RB" },
  "00": { name: "00 · 5 WR" },
  "12": { name: "12 · 2 WR, 2 TE, 1 RB" }
};

export const FORMATIONS = {
  doubles: { name: "Gun Doubles" },
  tripsRight: { name: "Gun Trips Right", spots: { H: [6.75, -1.7], Y: [12.55, -1.65] } },
  tripsLeft: { name: "Gun Trips Left", spots: { H: [-12.55, -1.65], Y: [-6.75, -1.7] } },
  bunchRight: { name: "Gun Bunch Right", spots: { H: [12.25, -2.85], Y: [8.65, -2.25], Z: [14.1, -.35] } },
  emptyRight: { name: "Empty 3×2 Right", empty: true, spots: { H: [-10.8, -1.65], Y: [8.1, -1.65], RB: [14.45, -1.65] } },
  emptyLeft: { name: "Empty 3×2 Left", empty: true, spots: { H: [10.8, -1.65], Y: [-8.1, -1.65], RB: [-14.45, -1.65] } }
};

export const QB_RESPONSES = {
  balanced: { name: "Read the coverage" },
  quick: { name: "Quick release" },
  escape: { name: "Scramble under pressure" },
  aggressive: { name: "Attack tight windows" }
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
  halfRight: { name: "Deep right half", point: [11, 21] },
  quarterLO: { name: "Left outside quarter", point: [-20, 18.5] },
  quarterLI: { name: "Left inside quarter", point: [-6.8, 18.5] },
  quarterRI: { name: "Right inside quarter", point: [6.8, 18.5] },
  quarterRO: { name: "Right outside quarter", point: [20, 18.5] }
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
  stick: {
    name: "Stick", type: "pass", ready: 1.16, reads: ["Y", "H", "RB", "Z", "X"],
    routes: { X: [[-22, 8], [-13, 18]], H: [[-14.9, 2.75], [-21.4, 4.25]], Y: [[10.2, 5.5], [12.2, 5.7]], Z: [[21.8, 13], [21.9, 29.5]], RB: [[-4, -2.8], [4.7, 2.15]] }
  },
  spacing: {
    name: "Spacing", type: "pass", ready: 1.42, reads: ["H", "Y", "RB", "Z", "X"],
    routes: { X: [[-21.85, 8.1], [-24.3, 6.9]], H: [[-10.65, 5.2], [-8.6, 4.25]], Y: [[10.1, 6.55], [8.1, 5.6]], Z: [[21.45, 9.35], [23.45, 7.5]], RB: [[-1.8, -3.5], [4.5, 3.1]] }
  },
  boot: {
    name: "Play-action Boot Right", type: "pass", ready: 1.96, reads: ["Y", "H", "RB", "Z", "X"],
    routes: { QB: [[-1.8, -5.65], [.1, -7.25], [6.7, -6.35], [12.6, -4.9]], X: [[-21.7, 13], [-2.1, 23]],
      H: [[-9.6, 5.3], [17.7, 11]], Y: [[10.1, 7.4], [22.5, 9.8]], Z: [[22.1, 18], [22.5, 28.5]],
      RB: [[-5.4, -4.25], [-9, -2.45], [-9.25, 2.7]] }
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
  qbDraw: {
    name: "QB Draw", type: "run", run: { shift: .1, carrier: "QB" },
    routes: { QB: [[.05, -4.9], [.9, -1], [2.8, 4.95], [4.5, 13], [4.9, 27]], X: [[-21.8, 15]], H: [[-9, 11]], Y: [[9.7, 10.5]], Z: [[22.6, 16]], RB: [[-4.6, -3.4], [-8, 2.75]] }
  },
  blank: { name: "Blank Pass", type: "pass", ready: 1.45, reads: ["X", "Y", "H", "Z", "RB"], routes: {} }
};

const rush = (gap, delay = 0) => ({ kind: "blitz", gap, delay });
const cover = zone => ({ kind: "zone", zone });
const man = target => ({ kind: "man", target });
const match = (zone, target) => ({ kind: "zone", zone, match: target });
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
  simMug: {
    name: "Double Mug · Sim Pressure",
    align: { WILL: [-1.3, 2.45], MIKE: [1.3, 2.45], FS: [0, 14.2], SS: [11.2, 6.25] },
    jobs: { ...front, LE: cover("flatLeft"), WILL: rush("aLeft"), MIKE: cover("hook"),
      NCB: cover("curlLeft"), SS: cover("curlRight"), LCB: cover("thirdLeft"), RCB: cover("thirdRight"), FS: cover("deep") }
  },
  zero: {
    name: "Cover 0 · Six-man Pressure",
    align: { WILL: [-3.55, 3.2], MIKE: [3.45, 3.2], FS: [-5.35, 5.9], SS: [9.55, 5.25] },
    jobs: { ...front, WILL: rush("aLeft"), MIKE: rush("aRight", .12), NCB: man("H"),
      LCB: man("X"), RCB: man("Z"), FS: man("RB"), SS: man("Y") }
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
  quarters: {
    name: "Cover 4 Match",
    align: { LCB: [-20.4, 7.2], RCB: [20.4, 7.2], FS: [-8.4, 12.9], SS: [8.4, 12.9] },
    jobs: { ...front, WILL: cover("hookLeft"), MIKE: cover("hookRight"), NCB: cover("flatLeft"),
      LCB: match("quarterLO", "left1"), FS: match("quarterLI", "left2"), SS: match("quarterRI", "right2"), RCB: match("quarterRO", "right1") }
  },
  cover6: {
    name: "Cover 6 · Quarters right",
    align: { RCB: [20.7, 7.1], FS: [-10.5, 13.8], SS: [8.4, 12.8] },
    jobs: { ...front, WILL: cover("hookLeft"), MIKE: cover("hook"), NCB: cover("flatRight"), LCB: cover("flatLeft"),
      FS: cover("halfLeft"), SS: match("quarterRI", "right2"), RCB: match("quarterRO", "right1") }
  },
  cover1: {
    name: "Cover 1 Robber",
    align: { FS: [0, 14.2], SS: [3.6, 10] },
    jobs: { ...front, WILL: man("RB"), MIKE: man("Y"), NCB: man("H"), LCB: man("X"), RCB: man("Z"), FS: cover("deep"), SS: cover("hook") }
  }
};

export const ELIGIBLE = ["X", "H", "Y", "Z", "RB"];

export function pickFormation(personnel = "11", id) {
  const empty = personnel === "00";
  return FORMATIONS[id] && Boolean(FORMATIONS[id].empty) === empty ? id : empty ? "emptyRight" : "doubles";
}

export function callFitsPersonnel(call, personnel = "11") {
  const preset = OFFENSIVE_CALLS[call];
  return personnel !== "00" || preset.type === "pass" || preset.run.carrier === "QB";
}

export function makeOffense(call, personnel = "11", shape, hash = "middle") {
  const preset = OFFENSIVE_CALLS[call];
  const formation = FORMATIONS[pickFormation(personnel, shape)];
  return offenseLineup.map(([id, label, name, role, x, y, speed]) => {
    const isYReceiver = id === "Y" && (personnel === "10" || personnel === "00");
    const isWReceiver = id === "RB" && personnel === "00";
    const extraTE = id === "H" && personnel === "12";
    const position = (id === "Y" && !isYReceiver) || extraTE ? "TE" : role === "back" && !isWReceiver ? "RB"
      : role === "receiver" || isWReceiver ? "WR" : role === "qb" ? "QB" : id;
    const defaultSpot = id === "Y" ? [personnel === "12" ? 6.75 : x, -1.45]
      : id === "Z" ? [x, -.35] : extraTE ? [-6.75, -1.45] : [x, y];
    const [fx, fy] = formation.spots?.[id] || defaultSpot;
    const player = {
      id, label: isYReceiver ? "F" : isWReceiver ? "W" : label, position,
      name: isYReceiver ? "Inside wide receiver" : isWReceiver ? "Fifth wide receiver" : extraTE ? "Second tight end" : name,
      role: isWReceiver ? "receiver" : role, x: fx, y: fy, speed: position === "TE" ? 7.8 : isYReceiver || isWReceiver ? 8.45 : speed,
      kind: role === "line" || (preset.run?.landmarks?.[id] && !isYReceiver) ? "block" : "route",
      path: (preset.routes[id] || []).map(([px, py]) => clampPoint([px + fx - x, py + fy - y]))
    };
    if (isWReceiver && preset.routes[id]) player.path = routeTemplate(player, call === "verts" ? "streak" : call === "slants" ? "slant" : "out");
    return shiftedPlayer(player, (HASHES[hash] || HASHES.middle).x);
  });
}

export function changePersonnel(play, personnel, shape) {
  const priorPersonnel = play.personnel || "11";
  if (!callFitsPersonnel(play.offenseCall, personnel)) {
    play.offenseCall = "spacing";
    play.customOffense = false;
    play.qbRead = "auto";
  }
  const rebuilt = makeOffense(play.offenseCall, personnel, shape, play.hash);
  if (play.customOffense) {
    for (const player of rebuilt) {
      const old = play.offense.find(existing => existing.id === player.id);
      const oldPosition = old.position || (old.id === "RB" ? (priorPersonnel === "00" ? "WR" : "RB")
        : old.id === "Y" ? (priorPersonnel === "10" || priorPersonnel === "00" ? "WR" : "TE") : player.position);
      if (oldPosition !== player.position) continue;
      const shift = ([x, y]) => clampPoint([x + player.x - old.x, y + player.y - old.y]);
      player.path = old.path.map(shift);
      player.kind = old.kind;
      if (old.blockPath) player.blockPath = old.blockPath.map(shift);
    }
  }
  play.personnel = personnel;
  play.formation = pickFormation(personnel, shape);
  play.offense = rebuilt;
  if (!canUseProtection(play, play.protection)) play.protection = "five";
}

export function makeDefense(call, hash = "middle") {
  const preset = DEFENSIVE_CALLS[call];
  return defenseLineup.map(([id, label, name, role, x, y, speed]) => {
    const position = preset.align?.[id] || [x, y];
    const job = preset.jobs[id];
    const player = { id, label, name, role, x: position[0], y: position[1], speed, ...job, path: (job.path || []).map(point => [...point]) };
    return shiftedPlayer(player, (HASHES[hash] || HASHES.middle).x);
  });
}

export function createPlay(offenseCall = "mesh", defenseCall = "overload") {
  return {
    offenseCall, defenseCall, protection: "five", qbRead: "auto", qbResponse: "balanced",
    personnel: "11", formation: "doubles", protectionPoint: "auto", repMode: "varied",
    down: 1, toGo: 10, ballOn: 30, hash: "middle",
    offense: makeOffense(offenseCall), defense: makeDefense(defenseCall)
  };
}

export function canUseProtection(play, id) {
  const scheme = PROTECTIONS[id];
  if (!scheme) return false;
  if (scheme.back && scheme.slide !== "full" && play.personnel === "00") return false;
  return !scheme.tightEnd || (play.personnel !== "10" && play.personnel !== "00");
}

export function protectionJob(play, id) {
  if (OFFENSIVE_CALLS[play.offenseCall].type !== "pass") return null;
  const scheme = PROTECTIONS[play.protection] || PROTECTIONS.five;
  if (id === "RB" && play.personnel !== "00") return scheme.back || null;
  if (id === "Y" && scheme.tightEnd && canUseProtection(play, play.protection)) return "block";
  return null;
}

export function applyStunt(defense, choice, centerX = 0) {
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
    Object.assign(player, rush(gap, delay), { path: path.map(([x, y]) => clampPoint([x + centerX, y])), finish: "attack" });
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

export function defaultGap(player, centerX = 0) {
  const alignment = player.x - centerX;
  if (Math.abs(alignment) >= 5.5) return alignment < 0 ? "cLeft" : "cRight";
  if (Math.abs(alignment) >= 2.6) return alignment < 0 ? "bLeft" : "bRight";
  return alignment < 0 ? "aLeft" : "aRight";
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

function rushSide(player, centerX) {
  const drawn = player.path.at(-1);
  return Math.sign((drawn ? drawn[0] - centerX : 0) || GAPS[player.gap || defaultGap(player, centerX)].x);
}

function rushEntry(player, centerX) {
  if (player.path.length) return player.path;
  const x = player.finish === "contain" ? rushSide(player, centerX) * 8.4 : GAPS[player.gap || defaultGap(player, centerX)].x;
  return [[centerX + x, .06]];
}

function containPoint(player, offenseCenterX, runner) {
  const side = rushSide(player, offenseCenterX);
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
  return [...rushEntry(player, center.x), finish];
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

function makeAthlete(player, variation) {
  const key = player.role + ":" + player.id;
  return {
    player, pos: origin(player), speed: player.speed * (1 + variation(key + ":speed") * .104),
    blockGrade: variation(key + ":block") * .47, next: 0, blocked: null, hasBeenBlocked: false, beaten: new Set()
  };
}

export function blockingPath(player, play) {
  if (protectionJob(play, player.id) && player.blockPath?.length) return player.blockPath;
  return player.kind === "block" ? player.path : [];
}

export function blockingPoint(player, play) {
  const run = OFFENSIVE_CALLS[play.offenseCall].run;
  const path = blockingPath(player, play);
  if (path.length) return path.at(-1);
  if (!run) return passSet(player, play);
  if (run.landmarks?.[player.id]) {
    const center = play.offense.find(p => p.id === "C");
    const [x, y] = run.landmarks[player.id];
    return [x + center.x, y];
  }
  if (player.role !== "line") return [player.x, 2.0];
  return [player.x + run.shift, 1.65];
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
  const { off, snapped, isRun, carrier, quarterback, pass, routes, scramble, events } = playContext;
  const { player, pos } = athlete;
  if (playContext.takeaway) {
    const returner = playContext.takeaway.runner;
    if (athlete === returner) {
      const { situation, takeaway } = playContext;
      if (!takeaway.lane || time >= takeaway.lane.next) {
        const y = Math.max(situation.ownGoal, pos[1] - 5.1);
        const options = [-2.9, 0, 2.9].map(dx => {
          const target = [clamp(pos[0] + dx, -24.4, 24.4), y];
          return { target, grade: closestDefender(target, playContext.offense).range - Math.abs(dx) * .16 };
        }).sort((a, b) => b.grade - a.grade);
        takeaway.lane = { target: options[0].target, next: time + .24 };
      }
      return takeaway.lane.target;
    }
    return [returner.pos[0] + (pos[0] - returner.pos[0]) * .14, returner.pos[1] - 2.6];
  }
  if (playContext.catchRun) return playContext.catchRun.runner.pos;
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

  const runReaction = playContext.calledDraw ? 1.02 : .76;
  if (isRun && time >= runReaction + (player.role === "safety" ? .18 : 0)) return carrier.pos;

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
    const keepOnReceiver = (player.kind === "man" && player.target === pass.receiver.player.id)
      || athlete.matched === pass.receiver.player.id;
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

  if (playContext.play.offenseCall === "boot" && player.kind === "zone" && player.role === "linebacker" && time >= .16 && time < .54) {
    return [player.x - .65, Math.max(2.35, player.y - 1.25)];
  }

  const matchTarget = athlete.matchTarget;
  if (matchTarget && !isRun && !pass) {
    const receiver = off.get(matchTarget);
    if (receiver && !receiver.isBlocking) {
      const [x, y] = receiver.pos;
      const look = snapped.get(matchTarget)(time + .34);
      const vertical = y >= 4 && look[1] >= 7.1 && look[1] - y >= Math.abs(look[0] - x) * .81;
      if (vertical && !athlete.matched) {
        athlete.matched = matchTarget;
        events.push({ time, text: label(player) + " matched " + receiver.player.label + " on a vertical release." });
      }
    }
  }
  if (athlete.matched) {
    const receiver = snapped.get(athlete.matched)(Math.max(0, time - .10));
    return [receiver[0] - Math.sign(receiver[0]) * .28, receiver[1] + .9];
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

function engage(blocker, defender, time, context) {
  let hold = blocker.player.role === "line" ? 2.25 : blocker.player.position === "TE" ? 1.43 : 1.24;
  const leverage = Math.abs(blocker.pos[0] - defender.pos[0]);
  if (context.isRun) hold -= .42;
  else if (defender.player.rushMove === "speed") hold += leverage >= .68 ? -.3 : .12;
  else if (defender.player.rushMove === "bull") hold -= Math.max(0, .49 - leverage * .27);
  else if (defender.player.rushMove === "counter") hold -= .23;
  hold += blocker.blockGrade - defender.blockGrade - leverage * .18;
  defender.blocked = { blocker, start: time, until: time + Math.max(.68, hold) };
  defender.hasBeenBlocked = true;
  blocker.opponent = defender;
  blocker.tookBlock = true;
  context.events.push({ time, text: blocker.player.label + " picked up " + label(defender.player) + "." });
}

function assignRunBlocks(blockers, defense, time, context) {
  const candidates = [];
  for (const blocker of blockers) {
    if (blocker.opponent) continue;
    const path = blockingPath(blocker.player, context.play);
    const landmark = blockingPoint(blocker.player, context.play);
    const setPoint = rushRoute(blocker, path, landmark);
    blocker.setPoint = setPoint;
    blocker.followingPath = blocker.next < path.length - 1;
    if (blocker.followingPath) continue;
    for (const defender of defense) {
      if (context.read?.defender === defender || defender.blocked || defender.beaten.has(blocker.player.id)) continue;
      if (!rushActive(defender, time) && time < .60) continue;

      const distanceNow = distance(blocker.pos, defender.pos);
      const maxReach = blocker.player.id === "RB" ? 4.15 : blocker.player.id === "Y" ? 3.15 : 2.55;
      if (distanceNow > maxReach || distance(setPoint, defender.pos) > maxReach + 1.1) continue;
      candidates.push({ blocker, defender, distanceNow, score: distanceNow + distance(setPoint, defender.pos) * .35 });
    }
  }
  candidates.sort((a, b) => a.score - b.score);
  const reserved = new Set();
  for (const { blocker, defender, distanceNow } of candidates) {
    if (blocker.nextThreat || reserved.has(defender)) continue;
    blocker.nextThreat = defender;
    reserved.add(defender);
    if (distanceNow <= 1.26) engage(blocker, defender, time, context);
  }
}

function updateBlocker(blocker, isRun, time) {
  const base = blocker.setPoint;
  if (blocker.opponent) {
    const contact = blocker.opponent.pos;
    const drivenBack = !isRun && blocker.opponent.player.rushMove === "bull" ? .22 : 0;
    const mirror = isRun ? .44 : .72;
    const goal = [contact[0] * mirror + base[0] * (1 - mirror), contact[1] - .82 - drivenBack];
    blocker.pos = travel(blocker.pos, goal, STEP * blocker.speed * .68);
    return;
  }
  const threat = blocker.nextThreat;
  const goal = blocker.fit || (threat ? [threat.pos[0], threat.pos[1] - .52] : base);
  const adjustment = threat || isRun ? 1 : .87;
  const pathSpeed = blocker.followingPath && isRun ? 1.52 : 1;
  const speed = blocker.speed * adjustment * pathSpeed * (time < .10 ? .78 : 1.10);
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

function buildReadPlan(play, preset, off, defense, variation) {
  const eligible = preset.reads.filter(id => off.get(id).player.path.length);
  if (play.qbRead !== "auto" && eligible.includes(play.qbRead)) {
    eligible.splice(eligible.indexOf(play.qbRead), 1);
    eligible.unshift(play.qbRead);
  } else if (eligible.length >= 2) {
    const [first, second] = eligible.map(id => closestDefender(off.get(id).pos, defense).range);
    if (second - first + variation("initial look") * 2.9 > .8) [eligible[0], eligible[1]] = [eligible[1], eligible[0]];
  }
  const quick = play.qbResponse === "quick";
  const firstRead = preset.ready + (quick ? -.06 : .25);
  return { eligible, index: 0, next: Math.max(.62, firstRead + variation("eyes") * (quick ? .27 : .73)), hotLogged: false };
}

function scoutWindow(context, defense, id, time, hot) {
  const { off, snapped, quarterback } = context;
  const receiver = off.get(id);
  if (!receiver || receiver.isBlocking || !receiver.player.path.length) return null;
  const initial = distance(quarterback.pos, receiver.pos);
  const anticipated = snapped.get(id)(time + clamp(initial / 26, .25, 1.26));
  const airDistance = distance(quarterback.pos, anticipated);
  const airTime = clamp(airDistance / 25.5, .25, 1.41);
  const targetPoint = snapped.get(id)(time + airTime);
  const depth = targetPoint[1];
  if (hot && (depth > 12.6 || airTime > .93 || depth < -6)) return null;

  let forecast = Infinity;
  for (const defender of defense) {
    if (defender.blocked) continue;
    const [x, y] = defender.pos;
    const [dx, dy] = defender.velocity || [0, 0];
    const lead = clamp(airTime * .43, .08, .30);
    const pathGap = distance(targetPoint, [x + dx * lead, y + dy * lead]);
    const close = pathGap < 6 ? clamp((airTime - .22) * defender.speed * .36, 0, 1.35) : 0;
    forecast = Math.min(forecast, Math.max(.10, pathGap - close));
  }
  const current = closestDefender(receiver.pos, defense).range;
  const gap = Math.min(forecast, current + 1.7, 8);
  const expected = expectedCompletion(airDistance, gap, hot, FIELD.right - Math.abs(targetPoint[0]));
  return { receiver, airTime, airDistance, targetPoint, gap, expected };
}

function releasePass(window, context, time, hot) {
  const { receiver, gap, expected, airDistance, targetPoint } = window;
  const { quarterback, variation, roll } = context;
  const accuracy = .46 + airDistance * .024 + (hot ? .47 : 0);
  const id = receiver.player.id;
  const point = [
    targetPoint[0] + variation("placement:x:" + id) * accuracy * 2,
    targetPoint[1] + variation("placement:y:" + id) * accuracy * 2
  ];
  context.events.push({ time, text: "QB " + (hot ? "threw hot" : "released") + " to " + receiver.player.label + " · " + Math.round(expected * 100) + "% model xComp." });
  return { ...window, targetPoint: point, expectedGap: gap, hot, start: time, end: time + window.airTime,
    origin: [...quarterback.pos], catchRoll: roll("catch:" + id), turnoverRoll: roll("pick:" + id) };
}

function choosePass(context, defense, time, hot) {
  const { qbPlan: plan, variation, play, events } = context;
  const fast = play.qbResponse === "quick";
  const aggressive = play.qbResponse === "aggressive";
  if (hot && time >= .54) {
    if (!plan.hotLogged) {
      plan.hotLogged = true;
      events.push({ time, text: "QB checked the hot outlets." });
    }
    const outlets = plan.eligible.map(id => scoutWindow(context, defense, id, time, true)).filter(Boolean);
    const score = option => option.expected - option.airTime * .32 + variation("hot look:" + option.receiver.player.id) * .19;
    outlets.sort((a, b) => score(b) - score(a));
    if (outlets[0]?.expected >= (aggressive ? .33 : .48) + variation("hot trigger") * .08) {
      return releasePass(outlets[0], context, time, true);
    }
  }
  const checkdownAt = (fast ? 1.91 : 2.26) + variation("checkdown clock") * .28;
  const mustConvert = (play.down || 1) >= 3;
  if (time >= checkdownAt && plan.index >= (mustConvert && !hot ? 3 : 2)) {
    const reads = plan.eligible.map(id => scoutWindow(context, defense, id, time, hot)).filter(Boolean);
    const grade = option => option.expected - option.airTime * .115
      + (mustConvert && option.targetPoint[1] >= (play.toGo || 10) ? .13 : 0);
    const outlet = reads.sort((a, b) => grade(b) - grade(a))[0];
    if (outlet && outlet.expected >= (hot ? .34 : .42) + variation("late clock tolerance") * .10) {
      events.push({ time, text: "QB took the best available outlet after the initial reads." });
      return releasePass(outlet, context, time, hot);
    }
  }
  if (time < plan.next || !plan.eligible.length) return null;

  const id = plan.eligible[plan.index % plan.eligible.length];
  const readNumber = plan.index + 1;
  const window = scoutWindow(context, defense, id, time, hot);
  plan.index++;
  plan.next = time + (fast ? .21 : .32) + variation("read:" + readNumber) * .16;
  const atSticks = window?.targetPoint[1] >= (play.toGo || 10);
  const sticksBias = mustConvert ? atSticks ? -.10 : .10 : 0;
  const floor = (aggressive ? .40 : fast ? .54 : .62) + variation("decision:" + readNumber) * .2 + sticksBias;
  const late = time > 2.82 && window?.expected >= .5 + sticksBias;
  const open = window && (window.expected >= floor || late);
  if (readNumber <= plan.eligible.length || open) {
    const name = context.off.get(id).player.label;
    events.push({ time, text: "QB read " + name + (open ? " · took the window." : window ? " · moved on." : " · unavailable.") });
  }
  return open ? releasePass(window, context, time, hot) : null;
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

function resolvePass(pass, defense, situation) {
  const [x, y] = pass.targetPoint;
  const runner = pass.receiver;
  const nearest = closestDefender(runner.pos, defense);
  const ballDefender = closestDefender(pass.targetPoint, defense);
  const separation = nearest.range;
  const offset = distance(runner.pos, [x, y]);
  const inBounds = x > FIELD.left && x < FIELD.right && y > situation.ownGoal - 10 && y < situation.goal + 10;
  const model = pass.expected + clamp((separation - pass.expectedGap) * .045, -.22, .16);
  const chance = clamp(model - offset * .085, .05, .97);
  const canPlayBall = ballDefender.range <= 1.45 && ballDefender.found?.player.kind !== "blitz";
  const underneath = canPlayBall && ballDefender.range <= offset + .28
    && distance(ballDefender.found.pos, pass.origin) <= distance(pass.targetPoint, pass.origin) + .25;
  const pickChance = !canPlayBall ? 0 : underneath
    ? clamp(.018 + (.98 - model) * .10 + (offset - ballDefender.range) * .043, 0, .15)
    : clamp((.98 - model) * .026, .005, .028);

  if (inBounds && canPlayBall && pass.turnoverRoll < pickChance) {
    return { interception: ballDefender.found, spot: [...pass.targetPoint] };
  }
  if (inBounds && offset <= 1.65 && pass.catchRoll < chance) return { runner, separation, spot: [...runner.pos] };

  const broken = inBounds && offset < 1.55 && separation < 1.8;
  const title = broken ? "Pass broken up" : "Incomplete pass";
  const note = broken ? label(nearest.found.player) + " contested the throw to " + runner.player.label + "."
    : !inBounds || offset > 1.12 ? "The throw missed " + runner.player.label + "’s catch window."
    : runner.player.label + " did not complete the catch.";
  return { code: "incomplete", yards: 0, kind: "defense", title, note };
}

function advanceCatch(catchRun, defense, situation) {
  const { runner } = catchRun;
  const [x, y] = runner.pos;
  const inside = x * .97;
  const ways = [-1, 0, 1].map(side => clampPoint([inside + side * 2.25, y + 4.2]));
  const upfield = ways.reduce((best, spot) => {
    const score = closestDefender(spot, defense).range - Math.abs(spot[0] - x) * .24;
    return score > best.score ? { spot, score } : best;
  }, { spot: ways[1], score: -Infinity });
  const moved = travel(runner.pos, upfield.spot, runner.speed * .91 * STEP);
  runner.pos = [moved[0], Math.min(moved[1], situation.front)];
}

function finishCatch(catchRun, pressure, situation) {
  const { runner, separation, spot } = catchRun;
  const yards = Math.round(Math.min(situation.goal, runner.pos[1]));
  const yac = Math.max(0, yards - Math.round(Math.min(situation.goal, spot[1])));
  const extra = pressure ? " " + summarizePressure(pressure) : "";
  return spotResult({
    code: "complete", yards, yac, kind: yards >= 10 ? "offense" : "neutral", scorer: runner.player.label,
    title: "Complete to " + runner.player.label + " · " + yardsLabel(yards),
    note: separation.toFixed(1) + " yd of separation at the catch · " + yac + " yards after catch." + extra
  }, runner.pos[1], situation);
}

function finishRun(carrier, defender, outOfBounds, situation) {
  const yards = Math.round(carrier.pos[1]);
  const positive = yards >= 5;
  return spotResult({
    code: "run", yards, scorer: carrier.player.label, kind: positive ? "offense" : "defense",
    title: (yards < 0 ? "Tackle for loss" : carrier.player.id === "QB" ? "QB keeper" : "Run") + " · " + yardsLabel(yards),
    note: carrier.pos[1] >= situation.goal ? carrier.player.label + " broke the plane."
      : defender ? label(defender.player) + " made the stop." : outOfBounds ? "The runner reached the sideline." : "The runner reached the end of the displayed field."
  }, carrier.pos[1], situation);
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

function advanceScramble(quarterback, scramble, time, situation) {
  if (distance(quarterback.pos, scramble.exit) <= .45) scramble.turningUpfield = true;
  if (scramble.turningUpfield && distance(quarterback.pos, scramble.corner) <= .52) scramble.reachedCorner = true;
  const upfield = [scramble.corner[0], Math.min(29.5, situation.goal)];
  const goal = scramble.reachedCorner ? upfield : scramble.turningUpfield ? scramble.corner : scramble.exit;
  const acceleration = clamp(.71 + (time - scramble.start) * 1.35, .71, 1);
  quarterback.pos = travel(quarterback.pos, goal, 7.42 * STEP * acceleration);
}

function finishScramble(quarterback, defender, reachedEdge, situation) {
  const yards = Math.round(quarterback.pos[1]);
  const loss = quarterback.pos[1] < 0 && defender;
  const title = (loss ? "Sack on scramble" : "QB scramble") + " · " + yardsLabel(yards);
  let note = "The replay reached its 7.2 s limit.";
  if (defender) note = label(defender.player) + (defender.player.kind === "spy" ? " tracked the quarterback from a spy assignment." : " made the stop.");
  else if (quarterback.pos[1] >= situation.goal) note = "The quarterback broke the plane.";
  else if (reachedEdge) note = "The quarterback reached the edge of the displayed field.";
  return spotResult({ code: loss ? "sack" : "scramble", yards, scorer: "QB", kind: yards >= 5 ? "offense" : "defense", title, note },
    quarterback.pos[1], situation, quarterback.pos[1] >= situation.goal || Boolean(defender || reachedEdge));
}

function finishPick(takeaway, situation) {
  const { runner, spot } = takeaway;
  const touchback = spot[1] >= situation.goal;
  const returnYards = touchback ? 0 : Math.max(0, Math.round(spot[1] - runner.pos[1]));
  const score = !touchback && runner.pos[1] <= situation.ownGoal ? "pickSix" : null;
  const end = touchback ? situation.goal - 20 : runner.pos[1];
  return {
    code: "interception", yards: 0, spotY: 0, score, returnYards, interceptSpot: end, kind: "defense",
    title: score ? "Pick-six · " + label(runner.player) : touchback ? "Interception · touchback" : "Interception · " + returnYards + " yd return",
    note: label(runner.player) + (touchback ? " took a knee in the end zone." : " took the ball the other way.")
  };
}

export function simulate(setup, { seed = 0, recordFrames = true } = {}) {
  const situation = gameSituation(setup);
  const motion = buildMotion(setup);
  const play = { ...setup, ...situation, offense: motion?.offense || setup.offense, defense: motion?.defense || setup.defense };
  const keepInField = ([x, y]) => [x, clamp(y, situation.back, situation.front)];
  const preset = OFFENSIVE_CALLS[play.offenseCall];
  const isRun = preset.type === "run";
  const calledDraw = preset.run?.carrier === "QB";
  const roll = key => seed ? repRoll(seed, key) : .5;
  const variation = key => roll(key) - .5;
  const offense = play.offense.map(player => {
    const position = player.position || (player.id === "Y" ? "TE" : player.id === "RB" ? "RB" : player.id);
    const [, y] = keepInField(origin(player));
    return makeAthlete({ ...player, position, y }, variation);
  });
  const distribution = receiverDistribution(play.offense);
  const defense = play.defense.map(player => {
    const [, y] = keepInField(origin(player));
    const athlete = makeAthlete({ ...player, y }, variation);
    athlete.matchTarget = matchReceiver(player.match, distribution);
    return athlete;
  });
  const off = new Map(offense.map(athlete => [athlete.player.id, athlete]));
  const quarterback = off.get("QB");
  const carrier = off.get("RB");
  const snap = off.get("C");
  const blockers = offense.filter(athlete => {
    const { player } = athlete;
    const eligibleBlock = player.kind === "block" && player.id !== "QB" && !(isRun && player.id === "RB" && !calledDraw);
    athlete.isBlocking = eligibleBlock || Boolean(protectionJob(play, player.id));
    athlete.opponent = null;
    return athlete.isBlocking;
  });
  const movers = offense.filter(athlete => !athlete.isBlocking);
  const read = preset.run?.read ? { defender: defense.find(athlete => athlete.player.id === preset.run.read), decided: false } : null;
  const snapped = new Map();
  for (const { player, speed } of offense) {
    let route = player.path;
    if (player.id === "QB") {
      if (read) route = [[player.x + .43, player.y + .24]];
      else if (!route.length) route = [[player.x, player.y - (isRun ? .38 : play.offenseCall === "slants" ? 1.0 : 2.35)]];
    }
    const wait = player.id === "QB" && calledDraw ? .54 : player.id === "RB" && isRun ? .16 : .025;
    snapped.set(player.id, makeSampler(player, route.map(keepInField), player.id === "QB" && calledDraw ? 7.18 : speed, wait));
  }
  const routes = new Map(play.defense.map(player => [player.id, rushEntry(player, snap.pos[0])]));
  const frames = [];
  const events = [...(motion?.calls || []), { time: 0, text: "Snap" }];
  const checkRelease = protectionJob(play, "RB") === "check" && carrier.player.kind !== "block";
  let checkComplete = false;
  let ball = [...snap.pos];
  let pressure = null;
  let pass = null;
  let scramble = null;
  let result = null;
  const front = isRun ? null : protectionFront(play);
  const qbPlan = isRun ? null : buildReadPlan(play, preset, off, defense, variation);
  const context = { off, offense, snapped, isRun, calledDraw, carrier: calledDraw ? quarterback : carrier, quarterback, play, routes, situation,
    read, pass: null, scramble: null, catchRun: null, takeaway: null, front, label, events, qbPlan, variation, roll };
  if (front) {
    const direction = front.direction > 0 ? "right" : "left";
    const name = front.scheme.slide === "man" ? "5-0 man" : (front.scheme.slide === "full" ? "Full" : "Half") + " slide " + direction;
    events.push({ time: 0, text: name + (front.point ? " · point " + label(front.point) : "") + " · " + blockers.length + " in protection." });
  }

  let lastTick = 0;
  function record() {
    if (!recordFrames) return;
    frames.push({
      offense: offense.map(athlete => [...athlete.pos]), defense: defense.map(athlete => [...athlete.pos]),
      ball: [...ball], blocks: defense.flatMap((defender, index) => (
        defender.blocked ? [[offense.indexOf(defender.blocked.blocker), index]] : []
      ))
    });
  }

  record();
  for (let tick = 1; tick <= 432; tick++) {
    lastTick = tick;
    const time = tick * STEP;
    if (context.takeaway) {
      const returner = context.takeaway.runner;
      for (const player of offense) {
        const reaction = player.player.role === "receiver" ? .11 : .20;
        if (time >= context.takeaway.start + reaction) player.pos = keepInField(travel(player.pos, returner.pos, player.speed * .94 * STEP));
      }
    } else {
      for (const mover of movers) {
        if ((mover !== quarterback || !scramble) && mover !== context.catchRun?.runner) mover.pos = keepInField(snapped.get(mover.player.id)(time));
      }
      if (scramble) advanceScramble(quarterback, scramble, time, situation);
      if (context.catchRun) advanceCatch(context.catchRun, defense, situation);
    }

    releaseBlocks(defense, blockers, time, context);
    if (isRun) assignRunBlocks(blockers, defense, time, context);
    else {
      for (const defender of defense) defender.intent = defensiveGoal(defender, context, time);
      for (const blocker of blockers) {
        const path = blockingPath(blocker.player, play);
        blocker.drawnSet = path.length ? rushRoute(blocker, path, path.at(-1)) : null;
        blocker.followingPath = blocker.next < path.length - 1;
      }
      coordinateProtection(blockers, defense, time, context, engage);
    }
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
        snapped.set("RB", makeSampler(spot, carrier.player.path, carrier.speed, time));
        events.push({ time, text: carrier.player.path.length ? "RB checked for pressure and released." : "RB found no immediate rusher." });
      }
    }
    if (!context.takeaway) for (const blocker of blockers) {
      updateBlocker(blocker, isRun, time);
      blocker.pos = keepInField(blocker.pos);
    }

    const flightPoint = pass ? mix(pass.origin, pass.targetPoint, clamp((time - pass.start) / pass.airTime, 0, 1)) : null;
    for (const defender of defense) {
      const goal = defender.blocked
        ? isRun ? [defender.blocked.blocker.pos[0], defender.blocked.blocker.pos[1] + .80] : engagedRushPoint(defender)
        : isRun ? defensiveGoal(defender, context, time) : defender.intent;
      const burst = Math.min(1, .50 + time * 2.3);
      const speedRush = !isRun && defender.player.kind === "blitz" && defender.player.rushMove === "speed" ? 1.115 : 1;
      const speed = defender.speed * (defender.blocked ? .39 : speedRush);
      const old = defender.pos;
      defender.pos = keepInField(travel(old, goal, speed * STEP * burst));
      defender.velocity = [(defender.pos[0] - old[0]) / STEP, (defender.pos[1] - old[1]) / STEP];
    }

    readOption(context, time);
    if (time < .16) {
      ball = mix(origin(snap.player), quarterback.pos, time / .16);
    } else if (isRun && time < .60 && context.carrier === carrier) {
      ball = mix(quarterback.pos, carrier.pos, clamp((time - .29) / .31, 0, 1));
    } else if (isRun) {
      ball = [...context.carrier.pos];
    } else {
      ball = context.takeaway ? [...context.takeaway.runner.pos] : context.catchRun ? [...context.catchRun.runner.pos] : flightPoint || [...quarterback.pos];
    }

    if (tick === 24 && play.offenseCall === "boot") events.push({ time, text: "QB showed the run before booting right." });
    if (tick === 36 && isRun && !read) events.push({ time, text: calledDraw ? "QB took the draw." : "Handoff to RB" });
    if (isRun && time >= .60) {
      const runner = context.carrier;
      const nearest = closestDefender(runner.pos, defense);
      const reachedSideline = Math.abs(runner.pos[0]) >= FIELD.right - .48;
      if (nearest.range <= 1.06 || reachedSideline || runner.pos[1] >= Math.min(29.45, situation.goal)) {
        result = finishRun(runner, nearest.range <= 1.06 ? nearest.found : null, reachedSideline, situation);
      }
    }

    if (!isRun && pass && time >= pass.end) {
      if (!context.catchRun && !context.takeaway) {
        const outcome = resolvePass(pass, defense, situation);
        if (outcome.code) result = outcome;
        else if (outcome.interception) {
          const runner = outcome.interception;
          runner.pos = keepInField(outcome.spot);
          context.takeaway = { runner, spot: [...runner.pos], start: time };
          for (const defender of defense) defender.blocked = null;
          for (const blocker of blockers) blocker.opponent = null;
          ball = [...runner.pos];
          events.push({ time, text: label(runner.player) + " intercepted the pass." });
        } else {
          context.catchRun = { ...outcome, start: time };
          ball = [...outcome.runner.pos];
          events.push({ time, text: outcome.runner.player.label + " made the catch." });
        }
      }
      const caught = context.catchRun;
      const takeaway = context.takeaway;
      if (caught) {
        const point = caught.runner.pos;
        if (closestDefender(point, defense).range <= 1.10 || point[1] >= Math.min(30.45, situation.goal)
            || Math.abs(point[0]) >= FIELD.right - .48 || time >= caught.start + 1.25) {
          result = finishCatch(caught, pressure, situation);
        }
      }
      if (takeaway) {
        const point = takeaway.runner.pos;
        const tackle = closestDefender(point, offense).range <= 1.03 && time >= takeaway.start + .12;
        if (takeaway.spot[1] >= situation.goal || point[1] <= situation.ownGoal || point[1] <= FIELD.back + .06
            || tackle || time >= takeaway.start + 1.5) {
          result = finishPick(takeaway, situation);
        }
      }
    }
    if (!isRun && !pass && time >= .24) {
      const liveRush = defense.filter(athlete => rushActive(athlete, time));
      const nearest = closestDefender(quarterback.pos, liveRush);
      if (!pressure && nearest.range <= 2.45) {
        pressure = { time, player: nearest.found.player, free: !nearest.found.hasBeenBlocked };
        events.push({ time, text: "First pressure · " + summarizePressure(pressure) });
      }
      if (!scramble && quarterback.pos[1] >= .45) {
        const x = quarterback.pos[0];
        scramble = { start: time, side: x < snap.pos[0] ? -1 : 1, exit: [...quarterback.pos], corner: [x, 0], turningUpfield: true, reachedCorner: true };
        context.scramble = scramble;
        events.push({ time, text: "QB crossed the line of scrimmage as a runner." });
      }
      if (scramble) {
        const tackle = closestDefender(quarterback.pos, defense);
        const reachedEdge = quarterback.pos[1] >= Math.min(29.45, situation.goal) || Math.abs(quarterback.pos[0]) >= FIELD.right - .48;
        if (tackle.range <= 1.06 || reachedEdge) result = finishScramble(quarterback, tackle.range <= 1.06 ? tackle.found : null, reachedEdge, situation);
      } else if (nearest.range <= 1.03) {
        const yards = Math.round(quarterback.pos[1]);
        const tackler = label(nearest.found.player);
        const note = pressure.player.id === nearest.found.player.id
          ? tackler + (pressure.free ? " came through unblocked for the sack." : " beat their block for the sack.")
          : tackler + " made the sack. " + summarizePressure(pressure);
        result = spotResult({ code: "sack", yards, kind: "defense", title: "Sack · " + yardsLabel(yards), note }, quarterback.pos[1], situation);
      } else if (play.qbResponse === "escape" && time >= .64 && nearest.range <= 3.65) {
        scramble = beginScramble(quarterback, defense, time);
        context.scramble = scramble;
        events.push({ time, text: "QB broke " + (scramble.side < 0 ? "left" : "right") + " from the pocket." });
      } else {
        const freeLeak = nearest.found && !nearest.found.hasBeenBlocked
          && nearest.range <= (play.qbResponse === "quick" ? 4.7 : 4.08)
          && (!blockers.some(blocker => blocker.nextThreat === nearest.found) || nearest.range <= 2.85);
        pass = choosePass(context, defense, time, nearest.range <= 2.65 || freeLeak);
        context.pass = pass;
        const expiring = nearest.range <= 4 || defense.some(defender => defender.blocked && defender.blocked.until <= time + .18
          && distance(defender.pos, quarterback.pos) <= 4.4);
        const discarded = time >= 2.48 + variation("discard clock") * .32 && qbPlan.index >= 3 && expiring;
        if (!pass && (discarded || time >= 4.25)) {
          if (discarded) events.push({ time, text: "QB abandoned the progression as the pocket closed." });
          result = { code: "throwaway", yards: 0, kind: "defense", title: "Throwaway", note: discarded
            ? "The quarterback got rid of the ball as the pocket closed." : "The quarterback reached the end of the progression without taking a throw." };
        }
      }
    }
    record();
    if (result) break;
  }

  const duration = lastTick * STEP;
  if (!result && isRun) {
    const runner = context.carrier;
    const yards = Math.round(runner.pos[1]);
    result = spotResult({ code: "run", yards, kind: "neutral", title: (runner.player.id === "QB" ? "QB keeper" : "Run") + " · " + yardsLabel(yards), note: "The replay reached its 7.2 s limit." },
      runner.pos[1], situation, false);
  }
  if (!result && scramble) result = finishScramble(quarterback, null, false, situation);
  if (!result && context.catchRun) result = finishCatch(context.catchRun, pressure, situation);
  if (!result && context.takeaway) result = finishPick(context.takeaway, situation);
  if (!result) result = { code: "incomplete", yards: 0, kind: "neutral", title: "Play ended", note: "The replay reached its 7.2 s limit." };
  if (result.spotY === undefined) result.spotY = 0;
  events.push({ time: duration, text: result.title });
  return { frames, events, result, pressure, pass, scramble, motion: recordFrames ? motion : null, duration, seed,
    rushers: defense.filter(athlete => athlete.player.kind === "blitz").length, isRun };
}
