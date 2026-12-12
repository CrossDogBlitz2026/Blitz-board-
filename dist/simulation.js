import { meshLandmarks, readMesh, settlePosition } from "./mesh-choice.js?rev=88";
import { validEdgeSetup } from "./edge-profile.js?rev=88";
import { readManProfiles, startManExperiment, manOverride, recordManStep } from "./man-profile.js?rev=88";
import { stepPursuit, pursuitLimits } from "./pursuit-motion.js?rev=84";
import { startManReads, observeManReleases, manLeverage, edgeTightEndTarget, inheritedTightEndRush } from "./man-coverage.js?rev=88";
import { PROTECTIONS, closingCheckRush, coordinateProtection, engagedRushPoint, passSet, protectionFront, releasePassHelp, rushActive } from "./protection.js?rev=88";
import { repRoll } from "./rep-stats.js?rev=23";
import { BLOCKING_VERSION, COVERAGE_VERSION, PALMS_WHEEL_COVERAGE_VERSION, SPECIAL_WHEEL_COVERAGE_VERSION, RIP_WHEEL_COVERAGE_VERSION,
  EDGE_TIGHT_END_COVERAGE_VERSION, GREEN_DOG_CHECK_COVERAGE_VERSION, MAN_OBSERVATION_VERSION, HOOK_EXCHANGE_VERSION, EXPERIMENTAL_MAN_VERSION, STRICT_QB_PLAY_VERSION, OBSERVED_QB_PLAY_VERSION, MESH_PLAY_VERSION, EXPERIMENTAL_PURSUIT_VERSION, RUN_FIT_VERSION, PLAY_VERSION,
  OPTION_EXCHANGE_RUN_FIT_VERSION, JET_MOTION_RUN_FIT_VERSION,
  DELAYED_RUN_FIT_BLOCKING_VERSION, CHECK_RELEASE_BLOCKING_VERSION, RPO_KEEP_PLAY_VERSION,
  FIELD, gameSituation, putPlayerOnHash, shiftedPlayer, spotResult } from "./situation.js?rev=88";
import { buildMotion, receiverDistribution, matchReceiver } from "./motion.js?rev=88";
import { FORMATION_OFFENSE } from "./formation-offense.js?rev=76";
import { BUILT_IN_CONCEPTS } from "./playbook.js?rev=60";
import { qbObservations, QB_DELAY } from "./qb-observations.js?rev=88";
import { strictPlan, observedPocket } from "./strict-progression.js?rev=88";
import { breaksOnPass, buildReadPlan, choosePass, finishRead, releaseRpoBubble, releaseRpoGlance } from "./quarterback.js?rev=88";
import { fitsDuringMesh, observeRpo, rpoEnabled, RPO_PULL_TIME, startRpo } from "./rpo.js?rev=88";
import { DEFENSIVE_CALLS, ZONES } from "./defense-book.js?rev=76";
import { alignCoverage, checkMotionCoverage, coverageGoal, coverageLinks, coverageReview, readCoverage, startCoverage, zoneLinks } from "./coverage.js?rev=88";
import { alignRunFront, checkMotionFront, optionReadDefender, runFitPlan, startRunFits, runFitGoal, readRunFlow, runBlockLeverage,
  rateRunLane, advanceRunPursuit, markForceShed, runContact, logRunRead, logRunContact, runFitReview, logRunAction, logDelayedRunFit,
  pursuitPoint, backCoverageTarget, backManPoint } from "./run-fits.js?rev=88";
import { isAtTurn, leadBlockSpeed, runActionReview, runTrackPoint, startRunAction, stepRunAction } from "./run-action.js?rev=88";
import { coordinateRunLine, startRunLine } from "./run-blocking.js?rev=88";
import { DEFENSE_LINEUP, DEFENDER_TYPES, assignDefender, defensePackageID, defenderName } from "./defense-personnel.js?rev=26";
import { alignPress, canChip, usesChipRelease, startSnapContact, stepSnapContact, snapContactLinks } from "./snap-contact.js?rev=88";

export { DEFENSIVE_CALLS, FIELD, PROTECTIONS, ZONES, protectionFront };
export const STEP = 1 / 60;

export const PERSONNEL = {
  "11": { name: "11 · 3 WR, 1 TE, 1 RB" },
  "10": { name: "10 · 4 WR, 1 RB" },
  "00": { name: "00 · 5 WR" },
  "12": { name: "12 · 2 WR, 2 TE, 1 RB" },
  "21": { name: "21 · 2 WR, 1 TE, 2 backs" }
};

export const FORMATIONS = {
  doubles: { name: "Gun Doubles" },
  tripsRight: { name: "Gun Trips Right", spots: { H: [6.75, -1.7], Y: [12.55, -1.65] } },
  tripsLeft: { name: "Gun Trips Left", spots: { H: [-12.55, -1.65], Y: [-6.75, -1.7] } },
  bunchRight: { name: "Gun Bunch Right", spots: { H: [12.25, -2.85], Y: [8.65, -2.25], Z: [14.1, -.35] } },
  bunchLeft: { name: "Gun Bunch Left", spots: { H: [-8.65, -2.25], Y: [-12.25, -2.85], X: [-14.1, -.35] } },
  tight: { name: "Gun Tight Doubles", spots: { X: [-14.9, -.35], H: [-8.25, -1.7], Y: [8.25, -1.7], Z: [14.9, -.35] } },
  wingRight: { name: "Gun Wing Right", spots: { H: [8.15, -1.75], Y: [6.8, -1.2], Z: [17.4, -.35] } },
  wingLeft: { name: "Gun Wing Left", spots: { X: [-17.4, -.35], H: [-7.2, -1.55], Y: [7.2, -1.3] } },
  pistol: { name: "Pistol Doubles", spots: { QB: [0, -3.85], RB: [0, -7.1] } },
  pistolTripsRight: { name: "Pistol Trips Right", spots: { QB: [0, -3.85], RB: [0, -7.1], H: [6.75, -1.7], Y: [12.55, -1.65] } },
  pistolTripsLeft: { name: "Pistol Trips Left", spots: { QB: [0, -3.85], RB: [0, -7.1], H: [-12.55, -1.65], Y: [-6.75, -1.7] } },
  pistolI: { name: "Pistol I", personnel: "21", spots: { QB: [0, -3.55], RB: [0, -8.15], H: [0, -5.75], Y: [7.4, -1.45],
    X: [-16.6, -.35], Z: [16.6, -.35] } },
  singlebackAce: { name: "Singleback Ace", underCenter: true, personnel: "12", spots: { QB: [0, -1.33], RB: [0, -7.15],
    X: [-17.9, -1.55], H: [-6.35, -.35], Y: [6.35, -.35], Z: [17.9, -1.55] } },
  iRight: { name: "I Formation Right", underCenter: true, personnel: "21", spots: { QB: [0, -1.33], RB: [0, -7.2],
    X: [-18.4, -.35], H: [0, -3.8], Y: [6.35, -.35], Z: [18.4, -1.55] } },
  emptyRight: { name: "Empty 3×2 Right", empty: true, spots: { H: [-10.8, -1.65], Y: [8.1, -1.65], RB: [14.45, -1.65] } },
  emptyLeft: { name: "Empty 3×2 Left", empty: true, spots: { H: [10.8, -1.65], Y: [-8.1, -1.65], RB: [-14.45, -1.65] } },
  emptyBunchRight: { name: "Empty Bunch Right", empty: true, spots: { H: [-10.8, -1.65], Y: [8.65, -1.8], RB: [12.15, -2.45], Z: [14.2, -.35] } },
  emptyBunchLeft: { name: "Empty Bunch Left", empty: true, spots: { H: [10.8, -1.65], Y: [-8.65, -1.8], RB: [-12.15, -2.45], X: [-14.2, -.35] } }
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

export const OFFENSIVE_CALLS = {
  mesh: {
    name: "Mesh", group: "dropback", type: "pass", ready: 1.47, reads: ["H", "Y", "X", "RB", "Z"],
    note: "Shallow crossers run in opposite directions. A deeper route can open behind them.",
    routes: { X: [[-21.8, 9], [-11, 16]], H: [[-10.5, 4.6], [16, 5.5]], Y: [[10, 5.8], [-16, 6.4]], Z: [[21.7, 18], [20, 28]], RB: [[-4.8, -3.5], [-15.5, 2.5]] },
  },
  slants: {
    name: "Quick Slants", group: "quick", type: "pass", ready: 1.03, reads: ["X", "Z", "Y", "RB", "H"],
    note: "The outside receivers break inside early, with a flat outlet available against pressure.",
    routes: { X: [[-21.65, 3.4], [-7.5, 14]], H: [[-12, 2.5], [-21.7, 2.2]], Y: [[10.1, 7], [6.5, 18]], Z: [[21.7, 3.4], [7.8, 14]], RB: [[-10, -3.2], [-20, 1]] },
  },
  flood: {
    name: "Flood Right", group: "dropback", type: "pass", ready: 1.66, reads: ["Y", "Z", "RB", "H", "X"],
    note: "Three routes attack the right sideline at different depths to stretch the flat defender.",
    routes: { X: [[-21.1, 11], [-3.5, 19]], H: [[-8.5, 6], [18, 9]], Y: [[10.2, 10.5], [23, 14]], Z: [[23.5, 12.7], [23.5, 29.5]], RB: [[1, -4.15], [15.5, 1.4], [24.4, 2.8]] },
  },
  verts: {
    name: "Four Verticals", group: "shot", type: "pass", ready: 1.92, reads: ["Y", "H", "X", "Z", "RB"],
    note: "Two outside clears and two seams test how the safeties divide deep space.",
    routes: { X: [[-22.5, 12], [-22.5, 29.5]], H: [[-9.3, 9.5], [-8, 29.5]], Y: [[9.6, 12], [8, 29.5]], Z: [[22.3, 12], [22.3, 29.5]], RB: [[-5, -2.5], [-8.5, 2.7]] },
  },
  stick: {
    name: "Stick", group: "quick", type: "pass", ready: 1.16, reads: ["Y", "H", "RB", "Z", "X"],
    note: "A short inside sit and underneath outlets give the QB an early answer.",
    routes: { X: [[-22, 8], [-13, 18]], H: [[-14.9, 2.75], [-21.4, 4.25]], Y: [[10.2, 5.5], [12.2, 5.7]], Z: [[21.8, 13], [21.9, 29.5]], RB: [[-4, -2.8], [4.7, 2.15]] }
  },
  spacing: {
    name: "Spacing", group: "quick", type: "pass", ready: 1.42, reads: ["H", "Y", "RB", "Z", "X"],
    note: "Sit routes spread across the underneath zones to find open grass.",
    routes: { X: [[-21.85, 8.1], [-24.3, 6.9]], H: [[-10.65, 5.2], [-8.6, 4.25]], Y: [[10.1, 6.55], [8.1, 5.6]], Z: [[21.45, 9.35], [23.45, 7.5]], RB: [[-1.8, -3.5], [4.5, 3.1]] }
  },
  boot: {
    name: "Play-action Boot Right", group: "action", type: "pass", fake: -1, ready: 1.96, reads: ["Y", "H", "RB", "Z", "X"],
    note: "Fake the run left and move the launch point right behind a three-level stretch.",
    routes: { QB: [[-1.8, -5.65], [.1, -7.25], [6.7, -6.35], [12.6, -4.9]], X: [[-21.7, 13], [-2.1, 23]],
      H: [[-9.6, 5.3], [17.7, 11]], Y: [[10.1, 7.4], [22.5, 9.8]], Z: [[22.1, 18], [22.5, 28.5]],
      RB: [[-5.4, -4.25], [-9, -2.45], [-9.25, 2.7]] }
  },
  inside: {
    name: "Inside Zone", group: "run", type: "run", run: { shift: .72, combinations: "zone", cut: [2.1, -.65, 4.7] },
    note: "The back presses right, then takes the first clean interior lane.",
    routes: { X: [[-21.8, 13]], H: [[-10.8, 8]], Y: [[10.2, 7]], Z: [[21.8, 14]], RB: [[-1.2, -3.9], [1.25, .6], [2.1, 4.9], [4, 15], [5, 29.5]] },
  },
  stretch: {
    name: "Stretch Right", group: "run", type: "run", run: { shift: 2.65, combinations: "stretch", cut: [10.1, 6.5, 13.55], cutAt: .96, block: ["Y", "Z"] },
    note: "The front stretches toward the edge and the back can cut inside leverage.",
    routes: { X: [[-21.8, 13]], H: [[-9, 7.5]], Y: [[11.8, 1.5], [13.8, 4.2]], Z: [[21.5, 2.6], [20.9, 5.4]], RB: [[.4, -4.4], [8.8, -2.9], [13.3, 2.1], [16, 9.5], [17.5, 29.5]] },
  },
  power: {
    name: "Power Right", group: "run", type: "run", run: { shift: .45, combinations: "gap", landmarks: { RT: [3.6, 1.55], RG: [1.4, 1.4], Y: [8.1, 1.6] } },
    note: "A backside guard pulls to lead through the right-side gap.",
    routes: {
      X: [[-21, 14]], H: [[-10, 8]], Z: [[22, 12]],
      LG: [[-2.1, -1.64], [4.28, -1.59], [6.8, .85]],
      RB: [[-1.45, -4.95], [3.3, -3.85], [6.3, -.65], [6.8, 5], [7.6, 29.5]]
    }
  },
  counter: {
    name: "Counter Left", group: "run", type: "run", run: { counter: true, shift: -.58, combinations: "gap", block: ["H"], landmarks: { LT: [-5.2, 1.25], LG: [-.8, 1.45] },
      downBlocks: { LT: [-3.95, 1.5], C: [1.45, 1.43] } },
    note: "The back takes a counter step while the backside guard and tackle pull left.",
    routes: {
      X: [[-22, 16]], H: [[-11.75, .3], [-13, 3.45]], Y: [[11, 7]], Z: [[22, 15]],
      RG: [[2.1, -1.52], [-4.65, -1.50], [-7.45, .62]],
      RT: [[4.55, -2.08], [-4.11, -2.03], [-6.55, .13], [-6.75, 2.9]],
      RB: [[-1.4, -4.9], [-3.55, -4.8], [-6.12, -2.85], [-6.68, 1.75], [-7.55, 11], [-8.2, 29.5]]
    }
  },
  read: {
    name: "Read Option", group: "run", type: "run", run: { shift: -.75, combinations: "zone", read: "RE" },
    note: "Leave the right edge unblocked. The QB gives or keeps based on the edge defender.",
    routes: {
      X: [[-22, 16]], H: [[-10, 8]], Y: [[9.4, 8]], Z: [[24, 14]],
      QB: [[4.9, -4.3], [8.8, -2.45], [10.5, 2], [11.65, 8], [13, 29.5]],
      RB: [[-1.5, -4.85], [-2.75, -3.05], [-3.55, .45], [-4.2, 5.4], [-5.8, 29.5]]
    }
  },
  qbDraw: {
    name: "QB Draw", group: "run", type: "run", run: { shift: .1, carrier: "QB" },
    note: "Hold the linebackers with a pass look before the QB attacks the middle.",
    routes: { QB: [[.05, -4.9], [.9, -1], [2.8, 4.95], [4.5, 13], [4.9, 27]], X: [[-21.8, 15]], H: [[-9, 11]], Y: [[9.7, 10.5]], Z: [[22.6, 16]], RB: [[-4.6, -3.4], [-8, 2.75]] }
  },
  ...BUILT_IN_CONCEPTS,
  ...FORMATION_OFFENSE,
  blank: { name: "Blank Pass", group: "custom", type: "pass", ready: 1.45, reads: ["X", "Y", "H", "Z", "RB"], routes: {},
    note: "Start with a legal formation and draw your own routes and quarterback path." }
};

export const ELIGIBLE = ["X", "H", "Y", "Z", "RB"];

export function pickFormation(personnel = "11", id) {
  const empty = personnel === "00";
  const formation = FORMATIONS[id];
  if (formation && Boolean(formation.empty) === empty && (!formation.personnel || formation.personnel === personnel)) return id;
  return empty ? "emptyRight" : personnel === "21" ? "pistolI" : "doubles";
}

export function callFitsPersonnel(call, personnel = "11") {
  const preset = OFFENSIVE_CALLS[call];
  if (!preset || preset.personnel && preset.personnel !== personnel || preset.needsFB && personnel !== "21" || preset.needsTE && (personnel === "10" || personnel === "00")) return false;
  if (preset.formation && pickFormation(personnel, preset.formation) !== preset.formation) return false;
  return personnel !== "00" || !preset.needsBack && (preset.type === "pass" || preset.run.carrier === "QB");
}

export function formationForCall(call, personnel, current) {
  const preset = OFFENSIVE_CALLS[call];
  return pickFormation(personnel, preset.formation || (preset.chips && preset.defaultFormation ? preset.defaultFormation : current));
}

export function makeOffense(call, personnel = "11", shape, hash = "middle", hashProfile) {
  const preset = OFFENSIVE_CALLS[call];
  const formationID = pickFormation(personnel, shape || preset.formation || preset.defaultFormation);
  const formation = FORMATIONS[formationID];
  const install = preset.formation && preset.formation === formationID;
  return offenseLineup.map(([id, label, name, role, x, y, speed]) => {
    const isYReceiver = id === "Y" && (personnel === "10" || personnel === "00");
    const isWReceiver = id === "RB" && personnel === "00";
    const extraTE = id === "H" && personnel === "12";
    const fullback = id === "H" && personnel === "21";
    const position = fullback ? "FB" : (id === "Y" && !isYReceiver) || extraTE ? "TE" : role === "back" && !isWReceiver ? "RB"
      : role === "receiver" || isWReceiver ? "WR" : role === "qb" ? "QB" : id;
    const fullbackSpot = formation.spots?.QB ? [2.75, -5.3] : [2.25, -3.05];
    const defaultSpot = id === "Y" ? [personnel === "12" ? 6.75 : x, -1.45]
      : id === "Z" ? [x, -.35] : extraTE ? [-6.75, -1.45] : fullback ? fullbackSpot : [x, y];
    const [fx, fy] = (install && preset.installSpots?.[id]) || formation.spots?.[id] || defaultSpot;
    const route = preset.routes[id];
    const underCenter = id === "QB" && install && formation.underCenter && !route;
    const path = underCenter ? preset.type === "run"
      ? [[Math.sign(preset.run.shift) * .3, -2.45], [Math.sign(preset.run.shift) * .88, -4.15]]
      : [[0, -3.65], [0, -6.8]]
      : typeof route === "function" ? route(fx) : (route || []).map(([px, py]) => [px + fx - x, py + fy - y]);
    const blocks = role === "line" || preset.screen?.escorts.includes(id)
      || preset.run?.landmarks?.[id] && !isYReceiver || preset.run?.block?.includes(id) && !isWReceiver;
    const player = {
      id, label: fullback ? "FB" : isYReceiver ? "F" : isWReceiver ? "W" : label, position,
      name: fullback ? "Fullback" : isYReceiver ? "Inside wide receiver" : isWReceiver ? "Fifth wide receiver" : extraTE ? "Second tight end" : name,
      role: fullback ? "back" : isWReceiver ? "receiver" : role, x: fx, y: fy,
      speed: fullback ? 7.45 : position === "TE" ? 7.8 : isYReceiver || isWReceiver ? 8.45 : speed,
      kind: blocks ? "block" : "route",
      path: path.map(clampPoint),
      ...(preset.runBlocks?.[id] ? { runBlock: preset.runBlocks[id] } : {})
    };
    if (isWReceiver && route && !install) {
      const route = preset.group === "shot" ? "streak" : preset.group === "quick" ? "flat" : preset.type === "run" ? "curl" : "out";
      player.path = routeTemplate(player, route);
    }
    if (preset.chips?.[id] && canChip({ personnel }, player, preset.screen)) player.chipTarget = preset.chips[id];
    return putPlayerOnHash(player, hash, hashProfile, formationID);
  });
}

export function changePersonnel(play, personnel, shape) {
  const priorPersonnel = play.personnel || "11";
  const preset = OFFENSIVE_CALLS[play.offenseCall];
  const shapeID = pickFormation(personnel, shape);
  if (!callFitsPersonnel(play.offenseCall, personnel) || !play.customOffense && preset.formation && shapeID !== preset.formation) {
    play.offenseCall = "spacing";
    play.customOffense = false;
    play.qbRead = "auto";
    delete play.qbProgression;
    delete play.offenseLabel;
    delete play.runComboRule;
    delete play.runComboTag;
  }
  const rebuilt = makeOffense(play.offenseCall, personnel, shape, play.hash, play.hashProfile);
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
      if (old.runBlock) player.runBlock = old.runBlock;
      if (old.chipTarget) player.chipTarget = old.chipTarget;
      else delete player.chipTarget;
      if (old.chipTime !== undefined) player.chipTime = old.chipTime;
    }
  }
  play.personnel = personnel;
  play.formation = shapeID;
  play.offense = rebuilt;
  if (!canUseProtection(play, play.protection)) play.protection = "five";
}

export function stockOffense(play, call, personnel = play.personnel || "11", shape = play.formation) {
  const preset = OFFENSIVE_CALLS[call];
  if (!callFitsPersonnel(call, personnel)) {
    personnel = preset.personnel || (preset.needsFB ? "21" : "11");
  }
  const formation = formationForCall(call, personnel, shape);
  const setup = { ...play, offenseCall: call, personnel, formation,
    offense: makeOffense(call, personnel, formation, play.hash, play.hashProfile),
    customOffense: false, qbRead: "auto" };
  for (const field of ["qbProgression", "offenseLabel", "runTempo", "runComboRule", "runComboTag"]) delete setup[field];
  if (preset.formation) {
    setup.protection = "five";
    setup.motion = null;
  } else if (!canUseProtection(setup, setup.protection)) setup.protection = "five";
  return setup;
}

export function makeDefense(call, hash = "middle", hashProfile, prior) {
  const preset = DEFENSIVE_CALLS[call];
  const packageID = defensePackageID(prior);
  return DEFENSE_LINEUP.map(([id, label, name, role, x, y, speed]) => {
    const position = preset.align?.[id] || [x, y];
    const job = preset.jobs[id];
    const player = { id, label, name, role, x: position[0], y: position[1], speed, ...job, path: (job.path || []).map(point => [...point]) };
    const type = prior?.defense?.find(defender => defender.id === id)?.defenderType;
    const personnel = packageID === "nickel" && !type ? player : assignDefender(player, packageID, type);
    if (packageID === "odd34" && prior?.runFront === "oddUnder") {
      if (id === "NCB") Object.assign(personnel, { label: "SAM", name: "Sam outside linebacker" });
      if (id === "DT") Object.assign(personnel, { label: "J", name: "Jack outside linebacker" });
    }
    return putPlayerOnHash(personnel, hash, hashProfile);
  });
}

export function stockDefense(play, call, { resetFront = false } = {}) {
  const preset = DEFENSIVE_CALLS[call];
  const settings = preset.install
    ? { defensePackage: preset.defensePackage, runFront: preset.runFront, runEdge: preset.runEdge }
    : resetFront ? { runFront: undefined, runEdge: undefined } : {};
  const setup = { ...play, ...settings, defenseCall: call, customDefense: false };
  delete setup.defenseLabel;
  delete setup.edgeProfile;
  setup.defense = makeDefense(call, setup.hash, setup.hashProfile, setup);
  return setup;
}

export function createPlay(offenseCall = "mesh", defenseCall = "overload") {
  const preset = OFFENSIVE_CALLS[offenseCall];
  const personnel = preset.personnel || (preset.needsFB ? "21" : "11");
  const formation = pickFormation(personnel, preset.formation || preset.defaultFormation);
  return stockDefense({
    offenseCall, defenseCall, protection: "five", qbRead: "auto", qbResponse: "balanced",
    personnel, formation, protectionPoint: "auto", repMode: "varied",
    down: 1, toGo: 10, ballOn: 30, hash: "middle",
    offense: makeOffense(offenseCall, personnel, formation)
  }, defenseCall);
}

export function canUseProtection(play, id) {
  const scheme = PROTECTIONS[id];
  if (!scheme) return false;
  if (scheme.back && scheme.slide !== "full" && play.personnel === "00") return false;
  return !scheme.tightEnd || (play.personnel !== "10" && play.personnel !== "00");
}

export function protectionJob(play, id) {
  const call = OFFENSIVE_CALLS[play.offenseCall];
  if (call.type !== "pass" || call.screen?.target === id) return null;
  if (usesChipRelease(play, play.offense.find(player => player.id === id), call.screen)) return null;
  const scheme = PROTECTIONS[play.protection] || PROTECTIONS.five;
  if (id === "RB" && play.personnel !== "00") return scheme.back || null;
  if (id === "Y" && scheme.tightEnd && canUseProtection(play, play.protection)) return "block";
  return null;
}

export function applyStunt(defense, choice, centerX = 0, odd = false) {
  const stunt = STUNTS[choice];
  const sign = stunt.side;
  const tackle = odd ? "NT" : stunt.tackle;
  const looperIsEnd = stunt.looper === stunt.end;
  const jobs = looperIsEnd
    ? [
      [tackle, sign > 0 ? "bRight" : "bLeft", 0, [[sign * 5.9, .15], [sign * 5.5, -2.1]]],
      [stunt.end, sign > 0 ? "aRight" : "aLeft", .25, [[sign * 5.1, 1.65], [sign * 1.2, .25], [sign * 1.2, -2.1]]]
    ]
    : [
      [stunt.end, sign > 0 ? "bRight" : "bLeft", 0, [[sign * 3.65, .15], [sign * 3.6, -1.85]]],
      [tackle, sign > 0 ? "cRight" : "cLeft", .25, [[sign * 5.55, 2.25], [sign * 9.1, .25], [sign * 9.0, -2.65]]]
    ];
  for (const [id, gap, delay, path] of jobs) {
    const player = defense.find(defender => defender.id === id);
    Object.assign(player, { kind: "blitz", gap, delay, path: path.map(([x, y]) => clampPoint([x + centerX, y])), finish: "attack" });
  }
  return looperIsEnd ? stunt.end : tackle;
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
  const planned = player.frontRushX === undefined ? 0 : player.frontRushX - centerX;
  return Math.sign((drawn ? drawn[0] - centerX : planned) || GAPS[player.gap || defaultGap(player, centerX)].x);
}

function rushEntry(player, centerX) {
  if (player.path.length) return player.path;
  if (player.finish !== "contain" && player.frontRushX !== undefined) return [[player.frontRushX, .06]];
  const x = player.finish === "contain" ? rushSide(player, centerX) * 8.4 : GAPS[player.gap || defaultGap(player, centerX)].x;
  return [[centerX + x, .06]];
}

function containPoint(player, offenseCenterX, runner) {
  const side = rushSide(player, offenseCenterX);
  const runnerWidth = (runner[0] - offenseCenterX) * side;
  if (runnerWidth >= 8.05 || runner[1] >= .75) return runner;
  return clampPoint([offenseCenterX + side * Math.max(8.4, runnerWidth + 1.1), clamp(runner[1] + 1.2, -10.7, .85)]);
}

export function defensePath(player, offense, { personnel, defensePackage, coverageVersion = COVERAGE_VERSION, legacyCoverage = false } = {}) {
  if (player.kind === "zone") return player.path.length ? player.path : [zonePoint(player)];
  if (player.kind === "man") {
    return backCoverageTarget(player, offense) || !legacyCoverage && coverageVersion >= EDGE_TIGHT_END_COVERAGE_VERSION
      && inheritedTightEndRush(player, { offense, personnel, defensePackage }) ? [] : player.path;
  }
  const quarterback = offense.find(player => player.id === "QB");
  if (player.kind === "spy") return player.path.length ? player.path : [spyPoint(player, quarterback.x)];
  const center = offense.find(player => player.id === "C");
  const finish = player.finish === "contain"
    ? containPoint(player, center.x, origin(quarterback))
    : [quarterback.x, quarterback.y - 1.7];
  return [...rushEntry(player, center.x), finish];
}

export function routeTemplate(player, type, centerX = 0) {
  const [x, y] = origin(player);
  const side = x < centerX ? -1 : 1;
  const pointsByType = {
    streak: [[x, y + 28]],
    slant: [[x, y + 4.2], [x - side * 13, y + 15]],
    out: [[x, y + 8], [x + side * 11, y + 9.2]],
    in: [[x, y + 8], [x - side * 15, y + 8]],
    post: [[x, y + 10], [x - side * 14, y + 25]],
    corner: [[x, y + 9], [x + side * 11, y + 23]],
    flat: [[x + side * 5, y + 2.5], [x + side * 12, y + 4]],
    curl: [[x, y + 11], [x - side * 2, y + 8.4]],
    cross: [[x, y + 4.7], [centerX - side * 14, y + 6.6]],
    drag: [[x - side * 2.5, y + 2.7], [centerX - side * 16, y + 4.5]],
    comeback: [[x, y + 14], [x + side * 3.75, y + 11.2]],
    wheel: [[x + side * 4.25, y + 2.6], [x + side * 8.1, y + 7.4], [x + side * 8.35, y + 27]],
    pivot: [[x - side * 3.6, y + 4.2], [x + side * 7.4, y + 4.9]],
    seam: [[x - side * 1.8, y + 6.75], [x - side * 1.3, y + 28.5]],
    sit: [[x, y + 5.4], [x - side * 2, y + 5.4], [x - side * 2.15, y + 4.9]],
    swing: [[x + side * 4.25, y + .53], [x + side * 12, y + 1.85]],
    fade: [[x + side * 1.75, y + 7.25], [x + side * 3.55, y + 30]]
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
  const sample = time => {
    const elapsed = Math.max(0, time - wait);
    const covered = (elapsed - .09 * (1 - Math.exp(-elapsed / .09))) * speed;
    const leg = legs.find(segment => segment.end > covered);
    if (!leg) return [...path.at(-1)];
    return mix(leg.start, leg.point, (covered - leg.prior) / (leg.end - leg.prior));
  };
  sample.end = path.at(-1);
  return sample;
}

function makeAthlete(player, variation) {
  const key = player.role + ":" + player.id;
  const body = DEFENDER_TYPES[player.defenderType || player.baseDefenderType];
  return {
    player, pos: origin(player), speed: player.speed * (1 + variation(key + ":speed") * .104),
    blockGrade: variation(key + ":block") * .47 + (body?.anchor || 0), next: 0, blocked: null, hasBeenBlocked: false, beaten: new Set()
  };
}

export function blockingPath(player, play) {
  if (protectionJob(play, player.id) && player.blockPath?.length) return player.blockPath;
  return player.kind === "block" ? player.path : [];
}

export function blockingPoint(player, play, liveRun = true) {
  const run = OFFENSIVE_CALLS[play.offenseCall].run;
  const path = blockingPath(player, play);
  if (path.length) return path.at(-1);
  if (!run) return passSet(player, play);
  const landmark = (liveRun && run.downBlocks?.[player.id]) || run.landmarks?.[player.id];
  if (landmark) {
    const center = play.offense.find(p => p.id === "C");
    const [x, y] = landmark;
    return [x + center.x, y];
  }
  if (player.role !== "line") return [player.x, 2.0];
  return [player.x + run.shift, 1.65];
}

function rushRoute(athlete, path, fallback) {
  if (athlete.next >= path.length) return fallback;
  const waypoint = path[athlete.next];
  if (distance(athlete.pos, waypoint) < .46) athlete.next++;
  return path[athlete.next] || fallback;
}

function defensiveGoal(athlete, playContext, time) {
  const { off, snapped, isRun, carrier, quarterback, pass, routes, scramble, events, exchange, fake, liveCoverageReads } = playContext;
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
  if (playContext.catchRun) {
    const runner = playContext.catchRun.runner;
    return liveCoverageReads ? pursuitPoint(athlete, runner) : runner.pos;
  }
  const readRun = isRun && (!playContext.rpo || playContext.rpo.review || fitsDuringMesh(athlete, playContext));
  if (readRun && playContext.runFits) {
    const fits = playContext.runFits;
    const holdingBlitz = player.kind === "blitz" && !rushActive(athlete, time);
    if (holdingBlitz) {
      const optionSettled = (!playContext.read || playContext.read.decided) && (!playContext.rpo || playContext.rpo.review);
      const runKey = fits.cue || time >= exchange.end + .06;
      if (fits.version < 4 || !optionSettled || !runKey) return pos;
      if (!athlete.readRunBeforeRush && playContext.liveRun && playContext.blockingVersion >= DELAYED_RUN_FIT_BLOCKING_VERSION) {
        logDelayedRunFit(fits, athlete, time);
      }
      athlete.readRunBeforeRush = true;
    }
    const job = fits.jobs.get(player.id);
    const goal = runFitGoal(fits, athlete, playContext, time);
    const followsRushPath = !athlete.readRunBeforeRush && player.kind === "blitz" && player.path.length && athlete.next < player.path.length
      && !playContext.runFits.pursuing?.has(player.id)
      && (playContext.runFits.version < 2 || (!job.option && (!player.runRole || player.runRole === "auto")))
      && time < exchange.end + .20 && !["dive", "keeper"].includes(job.role);
    if (followsRushPath) return rushRoute(athlete, routes.get(player.id), goal || pos);
    if (goal) return goal;
  }
  if (athlete.greenDog) return quarterback.pos;
  if (player.kind === "blitz") {
    if (athlete.chuck) return athlete.chuck.aim || pos;
    if (!rushActive(athlete, time)) return pos;
    const pursuit = isRun && time >= exchange.end + .05 ? carrier.pos : quarterback.pos;
    if (athlete.counterPoint) {
      if (distance(pos, athlete.counterPoint) > .46) return athlete.counterPoint;
      athlete.counterPoint = null;
    }
    const finish = player.finish === "contain" ? containPoint(player, off.get("C").player.x, pursuit) : pursuit;
    return rushRoute(athlete, routes.get(player.id), finish);
  }

  const runReaction = exchange.draw ? 1.02 : Math.max(.68, exchange.end + .15);
  if (isRun && !playContext.runFits && time >= runReaction + (player.role === "safety" ? .18 : 0)) return carrier.pos;

  if (scramble) {
    const reaction = player.kind === "spy" ? .12 : player.role === "safety" ? .65 : .48;
    const seesRunner = liveCoverageReads && player.kind !== "spy"
      ? quarterback.pos[1] >= .65 || scramble.turningUpfield && time >= (scramble.turnAt ?? scramble.start) + reaction
      : time >= scramble.start + reaction || quarterback.pos[1] >= 0;
    if (seesRunner) {
      if (player.kind === "spy") {
        const [x, y] = quarterback.pos;
        return scramble.turningUpfield ? [x, y + .66] : [x + scramble.side * .92, y + .34];
      }
      return liveCoverageReads ? pursuitPoint(athlete, quarterback) : quarterback.pos;
    }
  }

  if (pass && breaksOnPass(athlete, pass, time)) return pass.targetPoint;
  if (athlete.press) return athlete.press.aim;
  if (athlete.coverage && athlete.matched) return coverageGoal(playContext.coverage, athlete, time);
  if (athlete.backKey) return backManPoint(athlete, off.get(athlete.backKey), off.get("C").player.x, playContext.coverageVersion);

  if (player.kind === "spy") {
    const shadow = spyPoint(player, quarterback.pos[0]);
    return rushRoute(athlete, player.path, shadow);
  }
  if (!athlete.ignoreManPath && athlete.next < player.path.length) {
    return rushRoute(athlete, player.path, player.kind === "zone" ? zonePoint(player) : off.get(player.target).pos);
  }
  if (player.kind === "man") {
    const readLag = .12 + (player.role === "linebacker" ? .07 : 0);
    const target = off.get(player.target);
    if (!target) return origin(player);
    const override = playContext.manReads?.delays && manOverride(athlete, playContext, time);
    const observed = manLeverage(playContext.manReads, athlete, off.get("C").player.x, override);
    if (observed) return observed;
    const point = target.isBlocking ? target.pos : snapped.get(target.player.id)(Math.max(0, time - readLag));
    return [point[0] - Math.sign(point[0]) * .35, point[1] + .65];
  }

  if (fake && player.kind === "zone" && player.role === "linebacker" && time >= .16 && time < .56) {
    return [player.x + fake * .75, Math.max(1.75, player.y - 1.55)];
  }

  if (athlete.coverage) return coverageGoal(playContext.coverage, athlete, time);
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
    if (!rusher.blocked || time < rusher.blocked.until && !pursuitShed(rusher, context, time)) continue;
    const blocker = rusher.blocked.blocker;
    const helper = rusher.blocked.helper;
    if (helper) {
      if (context.isRun) rusher.beaten.add(helper.player.id);
      else releasePassHelp(helper, context, time);
    }
    blocker.opponent = null;
    rusher.beaten.add(blocker.player.id);
    if (context.liveRun && context.isRun && !context.read && !context.rpo) markForceShed(context.runFits, rusher);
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

function pursuitShed(defender, context, time) {
  if (!context.liveRun || time < context.exchange.end + .16) return false;
  const { blocker, start } = defender.blocked;
  if (time - start < .78) return false;
  const [rx, ry] = context.carrier.pos;
  const [vx, vy] = context.carrier.velocity || [0, 0];
  const clear = ry > defender.pos[1] + 1.3 && ry > blocker.pos[1] + 1.5 && vy > 1;
  const wide = Math.abs(rx - blocker.pos[0]) > 6.1 && (rx - blocker.pos[0]) * vx > 6.5;
  return clear || wide;
}

function engage(blocker, defender, time, context, lineAction) {
  const stayedOnCheck = blocker === context.checkBack && !blocker.tookBlock;
  let hold = blocker.player.role === "line" ? 2.25 : blocker.player.position === "TE" ? 1.43 : 1.24;
  const leverage = Math.abs(blocker.pos[0] - defender.pos[0]);
  if (context.isRun || context.rpo || blocker.screenEscort) hold -= .42;
  else if (defender.player.rushMove === "speed") hold += leverage >= .68 ? -.3 : .12;
  else if (defender.player.rushMove === "bull") hold -= Math.max(0, .49 - leverage * .27);
  else if (defender.player.rushMove === "counter") hold -= .23;
  hold += blocker.blockGrade - defender.blockGrade - leverage * .18;
  const runLever = context.runFits ? runBlockLeverage(context.runFits, blocker, defender, time) : null;
  const runAnchor = context.liveRun ? runBlockAnchor(blocker, defender, context, runLever) : null;
  defender.blocked = { blocker, start: time, until: time + Math.max(.68, hold + (runLever?.hold || 0) + (runAnchor?.hold || 0)), runLever, runAnchor };
  defender.hasBeenBlocked = true;
  blocker.opponent = defender;
  blocker.tookBlock = true;
  context.events.push({ time, text: blocker.player.label + " picked up " + label(defender.player) + (stayedOnCheck ? " and stayed in." : "."),
    ...(lineAction || stayedOnCheck ? { lineAction: lineAction || "pickup", links: [[blocker.player.id, defender.player.id]] } : {}) });
}

function runBlockAnchor(blocker, defender, context, leverage) {
  const near = blocker.pos;
  const type = blocker.runLead?.type;
  const defenderRole = context.runFits.jobs.get(defender.player.id).role;
  const lane = context.runAction?.gate?.point[0];
  const inside = Number.isFinite(lane) ? Math.sign(defender.pos[0] - lane) : 0;
  const onPath = inside && Math.abs(defender.pos[0] - lane) > .65 && (near[0] - defender.pos[0]) * inside <= .20;
  const seal = onPath && defenderRole !== "spill" && !leverage.edgeKick;
  const kick = type === "kick" && defenderRole !== "spill";
  const lateral = seal ? inside * (kick ? .85 : .55) : leverage.x;
  const point = [(near[0] + defender.pos[0] - lateral) * .5, (near[1] + defender.pos[1] - .8) * .5];
  const width = seal ? inside * (kick ? .76 : .19) : clamp(context.run.shift * .23, -.62, .62);
  const strongBase = blocker.player.role === "line";
  const drive = strongBase ? .62 : .32;
  const push = clamp(drive + (blocker.blockGrade - defender.blockGrade) * 1.15 - (kick ? .28 : 0), -.16, 1.12);
  return { point, width, push, lateral, hold: strongBase ? .13 + (seal ? .39 : 0) : seal ? .15 : 0 };
}

function runBlockPoint(block, time, defender = false) {
  const { point, width, push, lateral } = block.runAnchor;
  const elapsed = time - block.start;
  const team = block.runDouble;
  const together = team ? (team.end ?? time) - team.start : 0;
  return [point[0] + width * elapsed + (team ? team.width * together : 0) + (defender ? lateral : 0),
    point[1] + push * elapsed + (team ? team.push * together : 0) + (defender ? .8 : 0)];
}

function assignRunBlocks(blockers, defense, time, context) {
  const combo = context.runLine?.combos.length ? coordinateRunLine(context.runLine, time, context, engage) : null;
  const readsEarlyFits = context.liveRun && context.blockingVersion >= DELAYED_RUN_FIT_BLOCKING_VERSION;
  const candidates = [];
  for (const blocker of blockers) {
    if (blocker.opponent || combo?.jobs.has(blocker)) continue;
    if (context.runLine) blocker.fit = null;
    const { blockRoute: path, runLandmark: landmark } = blocker;
    const lead = blocker.runLead;
    const lane = lead?.type === "wrap" && blocker.next >= path.length ? [landmark[0], landmark[1] + 2.1] : landmark;
    const setPoint = context.exchange.draw && time < .39 ? [blocker.player.x, -1.4]
      : rushRoute(blocker, path, lane);
    blocker.setPoint = setPoint;
    blocker.followingPath = blocker.next < path.length - 1;
    if (!lead && blocker.followingPath) continue;
    const turning = lead && isAtTurn(lead, 1.0);
    const nextFoot = lead && !turning ? travel(blocker.pos, setPoint, 1.05) : null;
    const maxReach = blocker.player.id === "RB" ? 4.15 : blocker.player.id === "Y" ? 3.15 : 2.55;
    const [bx, by] = blocker.pos;
    for (const defender of defense) {
      if (context.read?.defender === defender || context.rpo?.key === defender || defender.blocked
          || defender.beaten.has(blocker.player.id) || combo?.reserved.has(defender)) continue;
      if (!rushActive(defender, time) && time < .60 && !(readsEarlyFits && defender.readRunBeforeRush)) continue;
      const [dx, dy] = defender.pos;
      if (Math.abs(dx - bx) > maxReach || Math.abs(dy - by) > maxReach) continue;
      const distanceNow = distance(blocker.pos, defender.pos);
      if (nextFoot && (distanceNow > 1.15 || distance(nextFoot, defender.pos) > .65)) continue;
      if (distanceNow > maxReach) continue;
      const distanceToSet = distance(setPoint, defender.pos);
      if (distanceToSet > maxReach + 1.1) continue;
      const fit = context.runFits?.version >= 2 ? context.runFits.jobs.get(defender.player.id) : null;
      const kick = lead?.type === "kick" && defender.player.role === "front" ? fit?.role === "spill" ? -.9 : -.45 : 0;
      const wrap = lead?.type === "wrap" && defender.player.role === "linebacker" ? -.24 : 0;
      candidates.push({ blocker, defender, distanceNow, score: distanceNow + distanceToSet * .35 + kick + wrap });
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

  if (context.runLine || !context.run?.duo || time > 1.04) return;
  for (const pair of [["LG", "C"], ["RG", "RT"]]) {
    const jobs = pair.map(id => context.off.get(id));
    const engaged = jobs.find(blocker => blocker.opponent);
    const helper = jobs.find(blocker => !blocker.opponent && !blocker.nextThreat && !blocker.helped);
    if (!engaged || !helper) continue;
    const defender = engaged.opponent;
    const shoulder = [defender.pos[0] + Math.sign(helper.player.x - engaged.player.x) * 1.25, defender.pos[1] - .65];
    if (distance(helper.pos, shoulder) > 1.65) continue;
    helper.setPoint = shoulder;
    if (distance(helper.pos, shoulder) <= .75) {
      helper.helped = true;
      defender.blocked.until += .24;
      context.events.push({ time, text: helper.player.label + " helped " + engaged.player.label + " on the double team." });
    }
  }
}

function cutRunner(context, defense, time) {
  const { run, cut, carrier, off, snapped, events, situation, runFits, runAction } = context;
  if (!cut || cut.decided) return;
  const spill = runFits?.spill;
  const leadRead = !run.cut && !spill && runAction?.pace && runAction.releasedAt !== null && carrier.pos[1] >= -2.1;
  if (run.cut ? time < (run.cutAt || .83) : (!spill && !leadRead) || time < context.exchange.end + .05) return;
  if (runAction?.pace && !runAction.releasedAt && !spill) return;
  if (!run.cut && spill && Math.abs(carrier.pos[0] - spill.x) > 3.5) return;
  cut.decided = true;
  if (carrier.pos[1] >= (run.cut ? 1.2 : 1.95)) return;
  const center = off.get("C").player.x;
  const edge = Math.min(situation.goal + .24, 2.25);
  const next = Math.max(carrier.pos[1] + .4, edge);
  const landmark = (spill?.x ?? runAction?.gate?.point[0] ?? center) - center;
  const offsets = run.cut || (spill ? [landmark - spill.side * .80, landmark + spill.side * 2.45]
    : [landmark, landmark - 1.65, landmark + 1.65]);
  const lanes = offsets.map((offset, index) => {
    const x = center + offset;
    const room = runFits ? rateRunLane(runFits, defense, x, next)
      : Math.min(closestDefender([x, next], defense).range, 6) + Math.min(closestDefender([x, next + 2], defense).range, 6) * .26;
    return { x, offset, grade: room - Math.abs(x - carrier.pos[0]) * .29 + (index ? 0 : leadRead ? .56 : .28) };
  }).sort((a, b) => b.grade - a.grade);
  const lane = lanes[0];
  if (leadRead && lane.offset === offsets[0]) return;
  const points = [[lane.x, next], [lane.x, Math.max(next, Math.min(situation.front, 12))], [lane.x, situation.front - .3]];
  snapped.set(carrier.player.id, makeSampler({ x: carrier.pos[0], y: carrier.pos[1] }, points.map(clampPoint), carrier.speed, time));
  if (runAction) runAction.tookOff = true;
  const read = Math.abs(lane.offset - offsets[0]) < .01 ? "hit the designed lane"
    : Math.abs(lane.offset) < Math.abs(offsets[0]) ? "cut inside the flow" : "bounced outside";
  if (runFits) logRunRead(runFits, carrier, points[0], time, "read the blocks and " + read);
  else events.push({ time, text: carrier.player.label + " read the blocks and " + read + "." });
}

function updateBlocker(blocker, isRun, time) {
  const base = blocker.setPoint;
  if (blocker.opponent) {
    const block = blocker.opponent.blocked;
    if (block?.runAnchor) {
      blocker.pos = travel(blocker.pos, runBlockPoint(block, time), STEP * blocker.speed * .68);
      return;
    }
    const contact = blocker.opponent.pos;
    const drivenBack = !isRun && blocker.opponent.player.rushMove === "bull" ? block.helper ? .06 : .22 : 0;
    const mirror = isRun ? .44 : .72;
    const goal = [contact[0] * mirror + base[0] * (1 - mirror), contact[1] - .82 - drivenBack];
    blocker.pos = travel(blocker.pos, goal, STEP * blocker.speed * .68);
    return;
  }
  const threat = blocker.nextThreat;
  const goal = blocker.fit || (threat ? [threat.pos[0], threat.pos[1] - .52] : base);
  const adjustment = threat || isRun ? 1 : .87;
  const pathSpeed = blocker.followingPath && isRun ? 1.52 : 1;
  const speed = blocker.runLead ? leadBlockSpeed(blocker, time)
    : blocker.speed * adjustment * pathSpeed * (time < .10 ? .78 : 1.10);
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

function yardsLabel(yards) {
  if (yards === 0) return "0 yd";
  return (yards > 0 ? "+" : "−") + Math.abs(yards) + " yd";
}

function label(player) {
  return player ? defenderName(player) : "";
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
    ? clamp(.018 + (.98 - model) * .10 + (offset - ballDefender.range) * .043 + pass.lane * .027, 0, .16)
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

function advanceCatch(catchRun, defense, situation, fullField) {
  const { runner } = catchRun;
  const [x, y] = runner.pos;
  const inside = x * .97;
  const ways = [-1, 0, 1].map(side => {
    const xAim = inside + side * 2.25;
    return fullField ? [clamp(xAim, FIELD.left + .45, FIELD.right - .45), Math.min(y + 4.2, situation.goal)]
      : clampPoint([xAim, y + 4.2]);
  });
  const upfield = ways.reduce((best, spot) => {
    const score = closestDefender(spot, defense).range - Math.abs(spot[0] - x) * .24;
    return score > best.score ? { spot, score } : best;
  }, { spot: ways[1], score: -Infinity });
  const moved = travel(runner.pos, upfield.spot, runner.speed * .91 * STEP);
  runner.pos = [moved[0], Math.min(moved[1], fullField ? situation.goal : situation.front)];
  runner.velocity = [(runner.pos[0] - x) / STEP, (runner.pos[1] - y) / STEP];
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

function keepOptionBall(context, time) {
  const { quarterback, snapped } = context;
  context.carrier = quarterback;
  const [x, y] = quarterback.pos;
  snapped.set("QB", makeSampler({ x, y }, quarterback.player.path, 7.42, time));
}

function readOption(context, time) {
  const { read, quarterback, events, runFits } = context;
  if (!read || read.decided || context.rpo || time < .56) return;
  read.decided = true;
  const defensiveEnd = read.defender;
  const endJob = runFits?.jobs.get(defensiveEnd.player.id);
  const edgeX = runFits?.gaps[runFits.edgeGaps[endJob.side]];
  const kept = runFits ? (defensiveEnd.pos[0] - edgeX) * endJob.side < (runFits.version >= 2 ? -.37 : .38)
    : defensiveEnd.pos[0] - quarterback.pos[0] < 5.9;
  const currentExchange = context.liveRun && context.runFitVersion >= OPTION_EXCHANGE_RUN_FIT_VERSION;
  if (kept) {
    keepOptionBall(context, time);
    if (currentExchange && context.cut) context.cut.decided = true;
  }
  const action = kept ? "QB kept it" : "Handoff to RB";
  const readText = label(defensiveEnd.player) + (kept ? " closed inside." : " held width.");
  const swap = runFits && [...runFits.jobs.values()].find(job => job.role === "keeper");
  if (swap) {
    const assignment = currentExchange && !kept ? " holds the QB edge through the mesh." : " scrapes outside for the QB.";
    const note = { time, text: action + " · " + readText + " " + label(swap.player) + assignment,
      fit: { id: swap.id, point: [swap.x + swap.side * 1.25, .8] } };
    events.push(note);
    runFits.notes.push(note);
  } else if (runFits) logRunRead(runFits, kept ? quarterback : context.carrier, [context.carrier.pos[0], 0], time, "has the ball · " + readText.slice(0, -1));
  else events.push({ time, text: action + " · " + readText });
}

function readBackProtection(context, dogs, time) {
  for (const defender of dogs) {
    const back = context.off.get(defender.backKey);
    const protecting = back.isBlocking && !back.chip;
    if (defender.greenDog && !protecting) {
      defender.greenDog = false;
      context.events.push({ time, text: label(defender.player) + " peeled back to " + back.player.label + " on release.",
        technique: "green-dog", links: [[defender.player.id, back.player.id]] });
      continue;
    }
    if (defender.greenDog || !protecting) continue;
    const rusher = back.opponent;
    const block = rusher?.blocked;
    const engaged = block?.blocker === back && time >= block.start + .10;
    const checking = context.checkBack === back;
    const confirmPickup = checking && context.coverageVersion >= GREEN_DOG_CHECK_COVERAGE_VERSION;
    // The depth of a check-release back does not establish whether he has stayed in to block.
    const stayed = !confirmPickup && (!checking || back.tookBlock) && time >= 1.23 && back.pos[1] < -1.2;
    if ((!engaged && !stayed) || distance(back.pos, defender.pos) > 9.3) continue;
    defender.greenDog = true;
    defender.addedToRush = true;
    const links = [[defender.player.id, back.player.id]];
    if (confirmPickup) links.push([rusher.player.id, back.player.id]);
    const reason = confirmPickup ? " held the block on " + label(rusher.player) : " stayed in";
    context.events.push({ time, text: label(defender.player) + " added to the rush after " + back.player.label + reason + ".",
      technique: "green-dog", links });
  }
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

function advanceScramble(quarterback, scramble, time, situation, fullField) {
  if (!scramble.turningUpfield && distance(quarterback.pos, scramble.exit) <= .45) {
    scramble.turningUpfield = true;
    scramble.turnAt = time;
  }
  if (scramble.turningUpfield && distance(quarterback.pos, scramble.corner) <= .52) scramble.reachedCorner = true;
  const upfield = [scramble.corner[0], fullField ? situation.goal : Math.min(29.5, situation.goal)];
  const goal = scramble.reachedCorner ? upfield : scramble.turningUpfield ? scramble.corner : scramble.exit;
  const acceleration = clamp(.71 + (time - scramble.start) * 1.35, .71, 1);
  const previous = quarterback.pos;
  quarterback.pos = travel(previous, goal, 7.42 * STEP * acceleration);
  quarterback.velocity = [(quarterback.pos[0] - previous[0]) / STEP, (quarterback.pos[1] - previous[1]) / STEP];
}

function finishScramble(quarterback, defender, reachedEdge, situation, fullField = false) {
  const yards = Math.round(quarterback.pos[1]);
  const loss = quarterback.pos[1] < 0 && defender;
  const title = (loss ? "Sack on scramble" : "QB scramble") + " · " + yardsLabel(yards);
  let note = fullField ? "The play reached the simulation time limit." : "The replay reached its 7.2 s limit.";
  if (defender) note = label(defender.player) + (defender.player.kind === "spy" ? " tracked the quarterback from a spy assignment." : " made the stop.");
  else if (quarterback.pos[1] >= situation.goal) note = "The quarterback broke the plane.";
  else if (reachedEdge) note = fullField ? "The quarterback reached the sideline." : "The quarterback reached the edge of the displayed field.";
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

function usesCoverZeroAlignment(play, coverageVersion, legacyCoverage) {
  return !legacyCoverage && coverageVersion >= 11 && DEFENSIVE_CALLS[play.defenseCall]?.pattern === "zero";
}

export function alignPassCoverage(play, { coverageVersion = COVERAGE_VERSION, legacyCoverage = false } = {}) {
  if (!usesCoverZeroAlignment(play, coverageVersion, legacyCoverage)) return alignPress(play);
  const center = play.offense.find(player => player.id === "C").x;
  const defense = play.defense.map(player => {
    if (player.kind !== "man" || (player.fixedAlignment ?? Boolean(player.path.length))) return player;
    const receiver = play.offense.find(target => target.id === player.target && target.role === "receiver");
    if (!receiver) return player;
    const x = clamp(receiver.x + Math.sign(center - receiver.x) * .65, FIELD.left + .55, FIELD.right - .55);
    return shiftedPlayer(player, x - player.x);
  });
  return alignPress({ ...play, defense });
}

export function planMotion(standing, {
  coverageVersion = COVERAGE_VERSION, runFitVersion = RUN_FIT_VERSION, legacyCoverage = false, legacyRun = false
} = {}) {
  const adjustCoverage = !legacyCoverage && coverageVersion >= 8;
  const call = OFFENSIVE_CALLS[standing.offenseCall];
  const motionCall = standing.motion;
  let runFitHolds;
  if (!legacyRun && runFitVersion >= JET_MOTION_RUN_FIT_VERSION && call?.type === "run"
      && motionCall?.player && motionCall.style !== "set" && motionCall.response !== "hold") {
    const { jobs } = runFitPlan(standing, { prepared: true, readID: call.run.read,
      version: runFitVersion, coverageVersion, backManRules: !legacyCoverage && coverageVersion >= 3 });
    // A jet bump can move coverage outside the box without redistributing the interior fits.
    runFitHolds = new Set([...jobs.values()].filter(job => job.role === "gap" || job.role === "cutback").map(job => job.id));
  }
  const planned = buildMotion(standing, { keepZoneSpots: adjustCoverage, runFitHolds });
  const motion = adjustCoverage ? checkMotionCoverage(standing, planned) : planned;
  return !legacyRun && runFitVersion >= 3
    ? checkMotionFront(standing, motion, { version: runFitVersion, keepManAlignments: usesCoverZeroAlignment(standing, coverageVersion, legacyCoverage) })
    : motion;
}

function installMesh(play, off, policy, current) {
  const h = off.get("H");
  if (!current || !policy?.active || play.offenseCall !== "mesh" || play.personnel !== "11" ||
      play.formation !== "doubles" || play.qbResponse === "escape" || play.customOffense ||
      !policy.order.includes("H") || h.isBlocking || off.get("Y").isBlocking) return null;
  const stock = makeOffense("mesh", "11", "doubles", play.hash, play.hashProfile);
  for (const base of stock) {
    const p = off.get(base.id)?.player;
    if (!p || p.chipTarget || p.role !== base.role || p.kind !== base.kind || p.position !== base.position ||
        Math.abs(p.x - base.x) > 1e-8 || Math.abs(p.y - base.y) > 1e-8 ||
        p.path.length !== base.path.length || p.path.some((pt,i) => distance(pt, base.path[i]) > 1e-8)) return null;
  }
  const plan = meshLandmarks(off.get("C").pos[0], h.player.path);
  return plan && Object.freeze({ ...plan, end: Object.freeze([...h.player.path[1]]) });
}

export function simulate(setup, {
  seed = 0, recordFrames = true, manProfiles, onManStep, onManRead, onHookExchange, onPursuit, onQBDecision, onMeshDecision, legacyCoverage = false, coverageVersion = COVERAGE_VERSION, legacyRun = false, legacyRunTiming = false,
  runFitVersion = legacyRunTiming ? 1 : RUN_FIT_VERSION, blockingVersion = BLOCKING_VERSION, playVersion = PLAY_VERSION
} = {}) {
  if (!validEdgeSetup(setup)) throw new TypeError("Invalid run-edge profile or conflicting edge setting.");
  if (coverageVersion === EXPERIMENTAL_MAN_VERSION || manProfiles !== undefined) {
    manProfiles = readManProfiles(setup, manProfiles, coverageVersion, legacyCoverage);
    if (!manProfiles) throw new TypeError("Coverage v19 requires valid synthetic man profiles and a compatible replay.");
  }
  const situation = gameSituation(setup);
  const fullField = playVersion >= 1;
  const bounds = fullField ? { front: situation.goal + 9.9, back: situation.ownGoal - 9.9 } : situation;
  const players = legacyCoverage ? setup.defense : alignCoverage(setup);
  const aligned = legacyRun ? players : alignRunFront({ ...setup, defense: players }, { version: runFitVersion });
  const defenseAtSet = alignPassCoverage({ ...setup, defense: aligned }, { coverageVersion, legacyCoverage });
  const standing = { ...setup, defense: defenseAtSet };
  const motion = planMotion(standing, { coverageVersion, runFitVersion, legacyCoverage, legacyRun });
  const play = { ...setup, ...situation, offense: motion?.offense || setup.offense, defense: motion?.defense || defenseAtSet };
  const keepInField = point => {
    const y = clamp(point[1], situation.back, situation.front);
    return y === point[1] ? point : [point[0], y];
  };
  const onField = point => {
    if (!fullField) return keepInField(point);
    const y = clamp(point[1], bounds.back, bounds.front);
    return y === point[1] ? point : [point[0], y];
  };
  const preset = OFFENSIVE_CALLS[play.offenseCall];
  const isRun = preset.type === "run";
  const { run, screen } = preset;
  const qbRun = run?.carrier === "QB";
  const exchange = {
    end: run?.delay || (run?.exchange === "pitch" ? .48 : .60),
    draw: Boolean(run?.delay || qbRun && !run.direct),
    pitch: run?.exchange === "pitch"
  };
  const roll = key => seed ? repRoll(seed, key) : .5;
  const variation = key => roll(key) - .5;
  const offense = play.offense.map(player => {
    const position = player.position || (player.id === "Y" ? "TE" : player.id === "RB" ? "RB" : player.id);
    const [, y] = keepInField(origin(player));
    return makeAthlete({ ...player, position, y }, variation);
  });
  const distribution = legacyCoverage ? receiverDistribution(play.offense) : null;
  const defense = play.defense.map(player => {
    const [, y] = keepInField(origin(player));
    const athlete = makeAthlete({ ...player, y }, variation);
    if (distribution) athlete.matchTarget = matchReceiver(player.match, distribution);
    return athlete;
  });
  const off = new Map(offense.map(athlete => [athlete.player.id, athlete]));
  const quarterback = off.get("QB");
  const carrier = off.get("RB");
  const snap = off.get("C");
  const blockers = offense.filter(athlete => {
    const { player } = athlete;
    const eligibleBlock = player.kind === "block" && player.id !== "QB" && !(isRun && player.id === "RB" && !qbRun);
    athlete.isBlocking = eligibleBlock || Boolean(protectionJob(play, player.id));
    athlete.screenEscort = Boolean(screen?.escorts.includes(player.id));
    athlete.opponent = null;
    return athlete.isBlocking;
  });
  const movers = offense.filter(athlete => !athlete.isBlocking);
  const readID = optionReadDefender(play, run?.read);
  const read = readID ? { defender: defense.find(athlete => athlete.player.id === readID), decided: false } : null;
  const rpo = rpoEnabled(preset, playVersion) ? startRpo(play, defense, preset, readID) : null;
  const hasCut = run && (run.cut || !legacyRun) && !play.customOffense;
  const snapped = new Map();
  let runnerRoute;
  for (const { player, speed } of offense) {
    let route = player.path;
    if (player.id === "QB") {
      if (read) route = [[player.x + (rpo?.side ?? 1) * .43, player.y + .24]];
      else if (!route.length) route = [[player.x, player.y - (isRun ? .38 : preset.group === "quick" ? 1.10 : 2.35)]];
    }
    const wait = player.id === "QB" && qbRun ? (run.direct ? .11 : .54)
      : player.id === "RB" && isRun ? (exchange.pitch ? .075 : run.delay ? .44 : .16)
      : preset.releaseDelays?.[player.id] || .025;
    const points = route.map(keepInField);
    const routeSpeed = player.id === "QB" && qbRun ? 7.18 : speed;
    if (isRun && player.id === (qbRun ? "QB" : "RB")) runnerRoute = { points, wait, speed: routeSpeed };
    snapped.set(player.id, makeSampler(player, points, routeSpeed, wait));
  }
  const routes = new Map(play.defense.map(player => [player.id, rushEntry(player, snap.pos[0])]));
  const frames = [];
  const events = [...(motion?.calls || []), { time: 0, text: "Snap" }];
  if (rpo && read) events.push({ time: 0, text: "RPO assignment · QB reads " + label(read.defender.player) + " for the give or keep.",
    fit: { id: read.defender.player.id, point: [...read.defender.pos] } });
  if (rpo?.key) events.push({ time: 0, text: "RPO assignment · QB reads " + label(rpo.key.player) + (read ? " on the pull." : " at the mesh."),
    fit: { id: rpo.key.player.id, point: [...rpo.key.pos] } });
  const hasPassRoutes = !isRun || Boolean(rpo);
  const liveCoverageReads = hasPassRoutes && !legacyCoverage && coverageVersion >= 2;
  const backManRules = !legacyCoverage && coverageVersion >= 3;
  const currentCoverage = !legacyCoverage && coverageVersion >= 4;
  const coverage = legacyCoverage ? null : startCoverage(play, offense, defense, events, label,
    { legacyReads: !liveCoverageReads, coordinatedCaps: currentCoverage,
      matchExchanges: liveCoverageReads && coverageVersion >= 6, boxCarryNeedsLeverage: liveCoverageReads && coverageVersion >= 7,
      readPoachWheels: liveCoverageReads && coverageVersion >= 9, holdRipCrossers: liveCoverageReads && coverageVersion >= 10,
      hookExchanges: liveCoverageReads && coverageVersion >= HOOK_EXCHANGE_VERSION, onHookExchange,
      readPalmsWheels: liveCoverageReads && coverageVersion >= PALMS_WHEEL_COVERAGE_VERSION,
      readSpecialWheel: liveCoverageReads && coverageVersion >= SPECIAL_WHEEL_COVERAGE_VERSION,
      readRipWheel: liveCoverageReads && coverageVersion >= RIP_WHEEL_COVERAGE_VERSION });
  const calledCheck = protectionJob(play, "RB") === "check" && carrier.player.kind !== "block";
  const liveCheck = calledCheck && blockingVersion >= CHECK_RELEASE_BLOCKING_VERSION;
  const checkRelease = calledCheck && (!liveCheck || carrier.player.path.length > 0);
  let checkComplete = false;
  let checkThreat = null;
  let escortsReleased = false;
  let ballExchanged = false;
  let ball = [...snap.pos];
  let pressure = null;
  let pass = null;
  let scramble = null;
  let result = null;
  const front = isRun ? null : protectionFront(play);
  const qbPlan = rpo ? { order: off.get(rpo.target).player.path.length ? [rpo.target] : [], review: null }
    : isRun ? null : buildReadPlan(play, preset, off, ELIGIBLE, variation);
  const adaptive = playVersion === MESH_PLAY_VERSION;
  const delayed = playVersion === OBSERVED_QB_PLAY_VERSION || adaptive;
  const policy = delayed || playVersion === STRICT_QB_PLAY_VERSION ? strictPlan(play, preset, qbPlan, STEP) : null;
  if (policy?.active) qbPlan.strict = policy;
  const context = { off, offense, snapped, isRun, carrier: qbRun ? quarterback : carrier, quarterback, play, routes, situation,
    read, run, cut: hasCut ? { decided: false } : null, exchange, runFitVersion, coverageVersion, fake: play.personnel === "00" ? 0 : preset.fake,
    pass: null, scramble: null, catchRun: null, takeaway: null, front, label, events, qbPlan, onQBDecision, variation, roll, coverage, liveCoverageReads, backManRules,
    blockingVersion, playVersion, rpo, ...(liveCheck && checkRelease ? { checkBack: carrier } : {}) };
  const contact = hasPassRoutes ? startSnapContact(context, defense, screen) : null;
  const runFits = isRun && !legacyRun ? startRunFits(play, context) : null;
  context.runFits = runFits;
  if (runFits && fullField && !read && !rpo && runFitVersion === EXPERIMENTAL_PURSUIT_VERSION) {
    runFits.pursuitStep = { dt: STEP, bounds: { ...bounds, left: FIELD.left, right: FIELD.right } };
  }
  const trackedBacks = new Set();
  const backLinks = [];
  if (backManRules) {
    for (const defender of defense) {
      const target = backCoverageTarget(defender.player, play.offense, coverageVersion);
      if (!target || (isRun && runFits?.jobs.get(defender.player.id).role !== "back")) continue;
      defender.backKey = target.id;
      trackedBacks.add(target.id);
      const link = [defender.player.id, target.id];
      backLinks.push(link);
      const event = { time: 0, text: label(defender.player) + " keyed " + target.label + " at the snap.",
        technique: "back-man", links: [link] };
      if (runFits) {
        event.fit = { id: defender.player.id, point: origin(target) };
        runFits.notes.push(event);
      }
      events.push(event);
    }
  }
  if (liveCoverageReads && coverageVersion >= EDGE_TIGHT_END_COVERAGE_VERSION) {
    for (const defender of defense) {
      const target = edgeTightEndTarget(defender.player, play);
      if (!target) continue;
      defender.ignoreManPath = inheritedTightEndRush(defender.player, play, target);
      if (defender.player.path.length && !defender.ignoreManPath) continue;
      const link = [defender.player.id, target.id];
      (context.tightEndManLinks ??= []).push(link);
      events.push({ time: 0, text: label(defender.player) + " keyed " + target.label + " at the snap.", technique: "te-man", links: [link] });
    }
  }
  const experiment = manProfiles && startManExperiment(manProfiles, defense, context, screen);
  const manReads = hasPassRoutes && !legacyCoverage && coverageVersion >= 5 ? startManReads(defense, off, STEP, {
    delayedBlocks: coverageVersion >= MAN_OBSERVATION_VERSION, situation, onManRead, delays: experiment?.delays
  }) : null;
  context.manReads = manReads;
  const dogs = !isRun && currentCoverage ? defense.filter(defender => defender.backKey && defender.player.greenDog) : [];
  const declaredRush = defense.filter(defender => defender.player.kind === "blitz").length;
  const shownRush = play.defense.filter(player => player.y <= 2.8 && Math.abs(player.x - snap.pos[0]) <= 11.8
    && (player.role !== "corner" || player.kind === "blitz")).length;
  const sentRush = hasPassRoutes ? new Set() : null;
  if (currentCoverage && !isRun && shownRush >= 5 && shownRush > declaredRush) {
    events.push({ time: 0, text: shownRush + " near the line · " + declaredRush + " called rushers." });
  }
  context.liveRun = Boolean(runFits && !legacyRunTiming);
  for (const blocker of blockers) {
    blocker.blockRoute = blockingPath(blocker.player, play);
    if (isRun || blocker.screenEscort) blocker.runLandmark = blockingPoint(blocker.player, play, context.liveRun);
    if (front) blocker.passLandmark = passSet(blocker.player, play, front);
  }
  const runAction = context.liveRun ? startRunAction(context, blockers, runnerRoute) : null;
  context.runAction = runAction;
  if (context.liveRun && blockingVersion >= 1) context.runLine = startRunLine(context, defense);
  const screenRelease = screen?.breakAt ?? (blockingVersion >= 1 ? screen?.release : undefined);
  if (front) {
    const direction = front.direction > 0 ? "right" : "left";
    const name = front.scheme.slide === "man" ? "5-0 man" : (front.scheme.slide === "full" ? "Full" : "Half") + " slide " + direction;
    events.push({ time: 0, text: name + (front.point ? " · point " + label(front.point) : "") + " · " + blockers.length + " in protection." });
  }
  if (liveCheck && !checkRelease) events.push({ time: 0, text: "RB stayed in protection with no release route drawn.", lineAction: "check" });

  let lastTick = 0;
  function record() {
    if (!recordFrames) return;
    const contacts = snapContactLinks(contact);
    const zones = liveCoverageReads && !context.isRun && !context.catchRun && !context.takeaway && !scramble ? zoneLinks(coverage) : [];
    const matches = coverage ? coverageLinks(coverage) : [];
    if (!context.catchRun && !context.takeaway && !scramble && (!context.isRun || lastTick * STEP < exchange.end)) {
      if (manReads) matches.push(...manReads.links);
      for (const link of backLinks) if (!dogs.some(defender => defender.player.id === link[0] && defender.greenDog)) matches.push(link);
    }
    frames.push({
      offense: offense.map(athlete => [...athlete.pos]), defense: defense.map(athlete => [...athlete.pos]),
      ball: [...ball], matches, blocks: defense.flatMap(({ blocked }, index) => {
        if (!blocked) return [];
        const primary = [offense.indexOf(blocked.blocker), index];
        return blocked.helper ? [primary, [offense.indexOf(blocked.helper), index]] : [primary];
      }), ...(contacts.length ? { contacts } : {}), ...(zones.length ? { zones } : {})
    });
  }

  const plan = adaptive && installMesh(play, off, policy, !legacyCoverage && coverageVersion >= HOOK_EXCHANGE_VERSION && !motion);
  const mesh = !adaptive ? null : plan ? { id: "H", ...plan, route: off.get("H").player.path.map(p => [...p]) }
    : { id: "H", exclusion: "Requires stock 11 Gun Doubles Mesh, current coverage and a pocket progression" };
  const crosser = plan && off.get("H");
  const partner = plan && off.get("Y");
  let priorH;
  const observations = delayed && policy.active ? qbObservations(defense.map(d => d.player.id), QB_DELAY, policy.order, plan) : null;
  observations?.capture(0, defense, off, snapped);
  if (observations) context.qbView = () => observations.delivered(lastTick);
  const presentation = observations?.delivered(0)?.shell;
  record();
  for (let tick = 1; tick <= (fullField && (context.isRun || context.catchRun || scramble) ? 1320 : 432); tick++) {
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
        if ((mover === quarterback && scramble) || mover === context.catchRun?.runner || mover.chip) continue;
        const previous = mover.pos;
        const timed = runTrackPoint(runAction, mover, time, STEP);
        const sample = snapped.get(mover.player.id);
        const settling = mover === crosser && mesh.decision?.branch === "settle";
        const position = settling ? settlePosition(mesh.decision, mesh.stop, tick) : timed || sample(time);
        if (mover === crosser) {
          priorH = previous;
          if (settling && !mesh.stopTick && tick - mesh.decision.tick >= mesh.decision.brake.seconds * 60) {
            mesh.stopTick = tick;
            events.push({ time, text: "H reached the settle landmark." });
          }
        }
        const last = fullField && context.isRun && mover === context.carrier
          ? timed ? runAction.track.segments.at(-1).end : sample.end : null;
        if (last && (mover.pastLandmark || last[1] >= 1.25 && distance(previous, last) <= .018)) {
          // The final drawn waypoint sets the lane. Continue upfield once the runner reaches it.
          mover.pos = [previous[0], Math.min(situation.goal, previous[1] + mover.speed * STEP)];
          mover.pastLandmark = true;
          if (runAction) runAction.tookOff = true;
        } else mover.pos = keepInField(position);
        if (mover === quarterback || runFits && mover === carrier || trackedBacks.has(mover.player.id)) {
          mover.velocity = [(mover.pos[0] - previous[0]) / STEP, (mover.pos[1] - previous[1]) / STEP];
        }
      }
      if (scramble) advanceScramble(quarterback, scramble, time, situation, fullField);
      if (context.catchRun) advanceCatch(context.catchRun, defense, situation, fullField);
    }

    stepSnapContact(contact, context, time, STEP, makeSampler);
    if (!context.catchRun && !context.takeaway && !scramble) observeManReleases(manReads);
    if (coverage && (!context.isRun || rpo && !rpo.review) && !pass && !scramble) readCoverage(coverage, time, situation.goal);
    releaseBlocks(defense, blockers, time, context);
    if (dogs.length && !pass && !scramble) readBackProtection(context, dogs, time);
    if (isRun) {
      if (runFits) {
        if (context.isRun) readRunFlow(runFits, context, time, defense);
        for (const defender of defense) defender.intent = defensiveGoal(defender, context, time);
      }
      assignRunBlocks(blockers, defense, time, context);
    }
    else {
      for (const defender of defense) defender.intent = defensiveGoal(defender, context, time);
      if (screen && !escortsReleased && time >= screenRelease) {
        escortsReleased = true;
        for (const blocker of blockers.filter(player => player.screenEscort)) {
          releasePassHelp(blocker, context, time);
          if (blocker.opponent) {
            const helper = blocker.opponent.blocked?.helper;
            if (helper) releasePassHelp(helper, context, time);
            blocker.opponent.blocked = null;
          }
          blocker.opponent = null;
          blocker.fit = null;
          blocker.next = 0;
        }
        events.push({ time, text: "Screen blockers released in front of " + off.get(screen.target).player.label + ".",
          ...(blockingVersion >= 1 ? { lineAction: "screen" } : {}) });
      }
      const pocket = escortsReleased ? blockers.filter(blocker => !blocker.screenEscort) : blockers;
      for (const blocker of pocket) {
        const path = blocker.screenEscort ? [] : blocker.blockRoute;
        blocker.drawnSet = path.length ? rushRoute(blocker, path, path.at(-1)) : null;
        blocker.followingPath = blocker.next < path.length - 1;
      }
      coordinateProtection(pocket, defense, time, context, engage);
      if (escortsReleased) assignRunBlocks(blockers.filter(blocker => blocker.screenEscort), defense, time, context);
    }
    if (checkRelease && !checkComplete && time >= 1.12 && !pass && !scramble) {
      if (carrier.tookBlock) {
        checkComplete = true;
        if (!liveCheck) events.push({ time, text: "RB stayed in after taking a rusher." });
      } else {
        const threat = carrier.nextThreat || (liveCheck ? closingCheckRush(carrier, blockers, defense, context, time) : null);
        if (threat) {
          if (liveCheck && checkThreat !== threat) {
            checkThreat = threat;
            events.push({ time, text: "RB held his check for " + label(threat.player) + ".",
              lineAction: "check", links: [["RB", threat.player.id, true]] });
          }
        } else {
          checkComplete = true;
          carrier.isBlocking = false;
          blockers.splice(blockers.indexOf(carrier), 1);
          movers.push(carrier);
          const spot = { x: carrier.pos[0], y: carrier.pos[1] };
          snapped.set("RB", makeSampler(spot, carrier.player.path, carrier.speed, time));
          const handled = checkThreat?.blocked?.blocker;
          if (liveCheck) events.push({ time,
            text: handled ? "RB released after " + handled.player.label + " picked up " + label(checkThreat.player) + "."
              : "RB cleared the protection lane and released.",
            lineAction: "release", fit: { id: "RB", team: "offense", point: [...carrier.pos] } });
          else events.push({ time, text: carrier.player.path.length ? "RB checked for pressure and released." : "RB found no immediate rusher." });
        }
      }
    }
    // Keep the automatic zone climb close to the line while the downfield tag is live.
    const glancePending = rpo?.route === "glance" && !pass && (!rpo.review || rpo.review.decision === "pull");
    if (!context.takeaway) for (const blocker of blockers) {
      updateBlocker(blocker, isRun || escortsReleased && blocker.screenEscort, time);
      blocker.pos = keepInField(blocker.pos);
      if (glancePending && blocker.player.role === "line") {
        if (!blocker.blockRoute.length) blocker.pos[1] = Math.min(blocker.pos[1], 1.65, situation.goal - .05);
        if (blocker.pos[1] > 2 || blocker.pos[1] >= situation.goal) rpo.downfield ??= blocker.player.label;
      }
    }
    if (runAction) stepRunAction(runAction, time, (at, text, player, point) => logRunAction(runFits, at, text, player, point), exchange, situation);

    const flightPoint = pass ? mix(pass.origin, pass.targetPoint, clamp((time - pass.start) / pass.airTime, 0, 1)) : null;
    const replacementForce = runFits?.perimeterHelp?.athlete;
    for (const defender of defense) {
      const contact = defender.blocked?.blocker.pos;
      let goal = defender.blocked
        ? defender.blocked.runAnchor ? runBlockPoint(defender.blocked, time, true)
          : isRun ? [contact[0] + (defender.blocked.runLever?.x || 0), contact[1] + .80] : engagedRushPoint(defender)
        : isRun && !runFits ? defensiveGoal(defender, context, time) : defender.intent;
      const burst = Math.min(1, .50 + time * 2.3);
      const speedRush = !isRun && defender.player.kind === "blitz" && defender.player.rushMove === "speed" ? 1.115 : 1;
      const chipped = defender.chipHit;
      const inContact = chipped && time < chipped.end;
      const slowdown = inContact ? .43 : chipped && time < chipped.end + .14 ? .76 : 1;
      if (inContact && !defender.blocked) goal = [goal[0] + chipped.shade * .63, goal[1]];
      const profile = experiment?.actors.get(defender);
      const read = profile && manReads.assignments.get(profile.slot);
      const override = profile && (manOverride(defender, context, time)
        || (read?.goal === goal ? null : pass ? "break on pass" : "assignment change"));
      const speed = profile && !override ? profile.manSpeed : defender.speed * (defender.blocked ? .39 : speedRush * slowdown);
      const old = defender.pos;
      const accelerating = defender.runPursuit || defender.forceRecovery?.started || defender === replacementForce;
      // A replacement returning to the alley retains momentum through the change of job.
      const free = context.isRun && !defender.blocked;
      let next;
      if (free && runFits?.pursuitStep && (accelerating || defender.forceRecovery || defender.inPursuitMotion)) {
        defender.inPursuitMotion = true;
        const limits = pursuitLimits(speed * burst, defender.player.pursuitProfile);
        const move = stepPursuit({ ...runFits.pursuitStep, pos: old, velocity: defender.velocity, goal, limits });
        next = move.pos;
        if (onPursuit) onPursuit({ id: defender.player.id, time, goal: [...goal], from: [...old],
          previous: [...defender.velocity], limits, ...move, pos: [...next] });
      } else {
        next = accelerating && free ? advanceRunPursuit(defender, goal, speed * burst, STEP)
          : travel(old, goal, speed * STEP * burst);
      }
      defender.pos = (fullField && (isRun || context.catchRun || scramble) ? onField : keepInField)(next);
      defender.velocity = [(defender.pos[0] - old[0]) / STEP, (defender.pos[1] - old[1]) / STEP];
      if (profile) recordManStep(profile, override, read, tick, goal, old, defender.pos, speed * STEP * burst, onManStep);
    }

    // Capture before physical resolution. The world can still end the play
    // before a scan. Only a delivered view may reach the v8 selector.
    if (observations && !pass && !scramble) {
      observations.capture(tick, defense, off, snapped);
      if (plan && !mesh.exclusion && !mesh.decision) {
        if (crosser.wasChucked) mesh.exclusion = "Contact delayed H · fixed release";
        else if (crosser.pos[0] >= plan.gate[0]) {
          const cue = mesh.gateTick != null && tick >= mesh.gateTick + QB_DELAY ? observations.meshCue(tick) : null;
          const choice = readMesh(mesh, tick, crosser.pos, priorH, crosser.pos[0] >= partner.pos[0], cue);
          if (tick === mesh.gateTick) events.push({ time, text: "H cleared the Mesh gate · awaiting evidence." });
          if (choice) events.push({ time, text: "H · " + choice.branch + " · " + choice.reason });
        }
      }
      if (plan && !mesh.recognition) {
        const seen = observations.recognize(tick);
        if (seen) {
          mesh.recognition = seen;
          events.push({ time, text: "QB saw H " + seen.branch + " from delivered movement." });
        }
      }
      const pocket = context.qbPocket = observations.pocket(tick, quarterback.pos, play.qbResponse);
      policy.evidence = { delay: QB_DELAY, presentation, shell: pocket.shell, cueTick: pocket.cueTick,
        availableTick: pocket.availableTick, tick, key: pocket.key, hot: pocket.hot,
        range: Number.isFinite(pocket.range) ? pocket.range : null };
    }
    readOption(context, time);
    if (observeRpo(context, defense, time) === "keep") {
      keepOptionBall(context, time);
      if (context.cut) context.cut.decided = true;
    }
    if (context.isRun) cutRunner(context, defense, time);
    if (time < .16) {
      ball = mix(origin(snap.player), quarterback.pos, time / .16);
    } else if (rpo && time < exchange.end) {
      ball = mix(quarterback.pos, carrier.pos, .52 * clamp((time - exchange.end + .31) / .31, 0, 1));
    } else if (rpo?.review?.decision === "pull" && !pass) {
      ball = mix(quarterback.pos, carrier.pos, .52 * clamp(1 - (time - rpo.review.time) / RPO_PULL_TIME, 0, 1));
    } else if (isRun && time < exchange.end && context.carrier === carrier) {
      const duration = exchange.pitch ? .23 : .31;
      ball = mix(quarterback.pos, carrier.pos, clamp((time - exchange.end + duration) / duration, 0, 1));
    } else if (context.isRun || isRun && playVersion < RPO_KEEP_PLAY_VERSION) {
      // Play v4 and older drew the run carrier through the bubble flight.
      ball = [...context.carrier.pos];
    } else {
      ball = context.takeaway ? [...context.takeaway.runner.pos] : context.catchRun ? [...context.catchRun.runner.pos] : flightPoint || [...quarterback.pos];
    }

    if (tick === 24 && context.fake) events.push({ time, text: "QB sold the run fake " + (context.fake < 0 ? "left." : "right.") });
    if (context.isRun && time >= exchange.end) {
      if (!ballExchanged && !read && !rpo) {
        ballExchanged = true;
        events.push({ time, text: qbRun ? (run.direct ? "QB kept behind the pulling guard." : "QB took the draw.")
          : exchange.pitch ? "QB pitched to RB." : exchange.draw ? "Delayed handoff to RB." : "Handoff to RB." });
      }
      const runner = context.carrier;
      const contact = runFits ? runContact(runner, defense, roll) : null;
      const nearest = runFits ? null : closestDefender(runner.pos, defense);
      const tackler = contact?.finish ? contact.defender : nearest?.range <= 1.06 ? nearest.found : null;
      if (contact && runner.pos[1] < situation.goal) logRunContact(runFits, runner, contact.defender, time);
      const reachedSideline = Math.abs(runner.pos[0]) >= FIELD.right - .48;
      if (tackler || reachedSideline || runner.pos[1] >= (fullField ? situation.goal : Math.min(29.45, situation.goal))) {
        result = finishRun(runner, tackler, reachedSideline, situation);
      }
    }

    if (!context.isRun && pass && time >= pass.end) {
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
        if (closestDefender(point, defense).range <= 1.10 || point[1] >= (fullField ? situation.goal : Math.min(30.45, situation.goal))
            || Math.abs(point[0]) >= FIELD.right - .48 || !fullField && time >= caught.start + 1.25) {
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
    if (!context.isRun && !pass && time >= .24) {
      const liveRush = [];
      for (const athlete of defense) {
        if (!rushActive(athlete, time)) continue;
        if (!scramble) sentRush.add(athlete.player.id);
        if (!(time < athlete.chipHit?.end)) liveRush.push(athlete);
      }
      const nearest = closestDefender(quarterback.pos, liveRush);
      if (!pressure && nearest.range <= 2.45) {
        pressure = { time, player: nearest.found.player, free: !nearest.found.hasBeenBlocked };
        events.push({ time, text: "First pressure · " + summarizePressure(pressure) });
      }
      if (!rpo && !scramble && quarterback.pos[1] >= .45) {
        finishRead(context, defense, time, "QB crossed the line of scrimmage");
        const x = quarterback.pos[0];
        scramble = { start: time, side: x < snap.pos[0] ? -1 : 1, exit: [...quarterback.pos], corner: [x, 0], turningUpfield: true, reachedCorner: true };
        context.scramble = scramble;
        events.push({ time, text: "QB crossed the line of scrimmage as a runner." });
      }
      if (scramble) {
        const tackle = closestDefender(quarterback.pos, defense);
        const reachedEdge = quarterback.pos[1] >= (fullField ? situation.goal : Math.min(29.45, situation.goal)) || Math.abs(quarterback.pos[0]) >= FIELD.right - .48;
        if (tackle.range <= 1.06 || reachedEdge) result = finishScramble(quarterback, tackle.range <= 1.06 ? tackle.found : null, reachedEdge, situation, fullField);
      } else if (nearest.range <= 1.03) {
        finishRead(context, defense, time, "Sacked before the release");
        const yards = Math.round(quarterback.pos[1]);
        const tackler = label(nearest.found.player);
        const note = pressure.player.id === nearest.found.player.id
          ? tackler + (pressure.free ? " came through unblocked for the sack." : " beat their block for the sack.")
          : tackler + " made the sack. " + summarizePressure(pressure);
        result = spotResult({ code: "sack", yards, kind: "defense", title: "Sack · " + yardsLabel(yards), note }, quarterback.pos[1], situation);
      } else if (rpo) {
        if (time >= rpo.review.time + RPO_PULL_TIME) {
          const glance = rpo.route === "glance";
          const release = glance ? releaseRpoGlance : releaseRpoBubble;
          pass = release(context, defense, time, nearest.range <= 2.65);
          context.pass = pass;
          if (pass) rpo.review.releaseAt = time;
          else {
            const reason = rpo.downfield ? rpo.downfield + " was downfield before the glance release."
              : glance ? "The glance window closed after the pull." : "The bubble left the legal window behind the line.";
            finishRead(context, defense, time, reason);
            result = { code: "throwaway", yards: 0, kind: "defense", title: "Throwaway", note: reason };
          }
        }
      } else {
        // The world still resolves sacks above. A strict QB sees proximity and
        // closing movement, without the caller's rush list or future shed time.
        const pocket = observations ? context.qbPocket
          : qbPlan.strict ? observedPocket(quarterback.pos, defense, play.qbResponse) : null;
        const visible = observations ? null : defense;
        const freeLeak = !pocket && nearest.found && !nearest.found.hasBeenBlocked
          && nearest.range <= (play.qbResponse === "quick" ? 4.7 : 4.08)
          && (!blockers.some(blocker => blocker.nextThreat === nearest.found) || nearest.range <= 2.85);
        const expiring = pocket ? pocket.range <= 4 : nearest.range <= 4 || defense.some(defender => defender.blocked && defender.blocked.until <= time + .18
          && distance(defender.pos, quarterback.pos) <= 4.4);
        const discarded = time >= 2.56 + variation("discard clock") * .29 && expiring;
        const late = discarded || time >= 3.95;
        pass = choosePass(context, visible, time, pocket ? { ...pocket, late } : {
          hot: nearest.range <= 2.65 || freeLeak, closing: nearest.range <= 2.15 || freeLeak && nearest.range <= 2.8,
          late, rusher: nearest.found
        });
        context.pass = pass;
        if (!pass && play.qbResponse === "escape" && time >= .64 && (pocket || nearest).range <= 3.65) {
          finishRead(context, defense, time, "QB escaped the pocket");
          scramble = beginScramble(quarterback, observations ? context.qbView().defenders : defense, time);
          context.scramble = scramble;
          events.push({ time, text: "QB broke " + (scramble.side < 0 ? "left" : "right") + " from the pocket." });
        } else if (!pass && late) {
          finishRead(context, defense, time, discarded ? "Pocket closed" : "QB reached the end of the progression");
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
  if (!result && context.isRun) {
    const runner = context.carrier;
    const yards = Math.round(runner.pos[1]);
    result = spotResult({ code: "run", yards, kind: "neutral", title: (runner.player.id === "QB" ? "QB keeper" : "Run") + " · " + yardsLabel(yards),
      note: fullField ? "The play reached the simulation time limit." : "The replay reached its 7.2 s limit." },
      runner.pos[1], situation, false);
  }
  if (!result && scramble) result = finishScramble(quarterback, null, false, situation, fullField);
  if (!result && context.catchRun) result = finishCatch(context.catchRun, pressure, situation);
  if (!result && context.takeaway) result = finishPick(context.takeaway, situation);
  if (!result) result = { code: "incomplete", yards: 0, kind: "neutral", title: "Play ended", note: "The replay reached its 7.2 s limit." };
  if (result.spotY === undefined) result.spotY = 0;
  events.push({ time: duration, text: result.title });
  if (mesh) {
    if (pass) mesh.release = { tick: Math.round(pass.start / STEP), target: pass.id };
    if (onMeshDecision) onMeshDecision(structuredClone(mesh));
  }
  return { frames, events, result, pressure, pass, scramble, ...(mesh && { meshReview: mesh }),
    ...(policy ? { qbPolicy: { requested: delayed ? "strict-delivered" : "strict", active: policy.active, exclusion: policy.exclusion } } : {}),
    reads: qbPlan?.review, coverage: coverage && coverageReview(coverage),
    runFit: runFits && runFitReview(runFits, runActionReview(runAction)),
    motion: recordFrames ? motion : null, duration, seed, coverageVersion, runFitVersion, blockingVersion, playVersion,
    ...(experiment ? { manReview: experiment.review } : {}),
    replay: { seed, coverageVersion, runFitVersion, blockingVersion, playVersion, legacyCoverage, legacyRun, legacyRunTiming,
      ...(manProfiles ? { manProfiles } : {}) },
    runLine: recordFrames ? context.runLine?.plan : undefined,
    rushers: declaredRush, rush: !context.isRun && sentRush ? { shown: shownRush, sent: sentRush.size, added: dogs.filter(defender => defender.addedToRush).length } : null,
    ...(rpo ? { rpo: rpo.review } : {}), isRun: context.isRun };
}
