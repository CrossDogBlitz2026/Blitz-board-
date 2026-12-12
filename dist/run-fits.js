import { forceArrival, pursuitLimits } from "./pursuit-motion.js?rev=84";
import { COVERAGE_VERSION, FIELD, RUN_FIT_VERSION, SPILL_SUPPORT_RUN_FIT_VERSION, OPTION_EXCHANGE_RUN_FIT_VERSION,
  TWO_TE_RUN_FIT_VERSION, RUN_PURSUIT_VERSION, FORCE_RECOVERY_RUN_FIT_VERSION, PERIMETER_SUPPORT_RUN_FIT_VERSION } from "./situation.js?rev=87";
import { DEFENSIVE_CALLS } from "./defense-book.js?rev=76";
import { defensePackageID } from "./defense-personnel.js?rev=26";

export const RUN_FRONTS = {
  drawn: { name: "As drawn", note: "Fit the gaps from the defensive alignment and rush lanes on the board." },
  over: { name: "Even Over", note: "Put the 3-technique (outside shoulder of the guard) toward the formation strength." },
  under: { name: "Even Under", note: "Put the nose toward the strength and the 3-technique away from it." },
  oddUnder: { name: "3–4 Under", note: "Shade the nose to strength, play the weak end at 3-technique and the strong end at 5. Sam and Jack handle the outside." },
  bear: { name: "Bear", note: "Cover the center and both guards, with two players setting the edges." },
  odd: { name: "Odd · 4–0–4", note: "Cover both tackles and the center. The ends fit B gaps in this call and the outside linebackers handle the edges." },
  tite: { name: "Tite · 4i–0–4i", note: "Put two linemen on the inside shoulders of the tackles and the nose over the center. Edge defenders support outside." },
  wide: { name: "Wide 9", note: "Widen both ends. The second level has more ground to cover inside." }
};

export const RUN_EDGES = {
  box: { name: "Box", note: "The edge keeps his outside shoulder free and turns the run back toward the inside fits." },
  spill: { name: "Spill", note: "Squeeze the edge and wrong-arm a kick-out block. A force defender stays outside and an alley player fits between them." },
  scrape: { name: "Scrape exchange", note: "On zone read, the read defender squeezes the dive and a linebacker replaces him outside for the quarterback." }
};

export const RUN_ROLES = {
  auto: { name: "From the run plan" },
  gap: { name: "Fill a gap" },
  force: { name: "Set the edge" },
  spill: { name: "Spill the puller" },
  alley: { name: "Fit inside the force" },
  cutback: { name: "Hold the cutback" },
  deep: { name: "Deep support" }
};

export const RUN_GAPS = {
  dLeft: { name: "Left D", short: "L D" },
  cLeft: { name: "Left C", short: "L C" },
  bLeft: { name: "Left B", short: "L B" },
  aLeft: { name: "Left A", short: "L A" },
  aRight: { name: "Right A", short: "R A" },
  bRight: { name: "Right B", short: "R B" },
  cRight: { name: "Right C", short: "R C" },
  dRight: { name: "Right D", short: "R D" }
};

export const RUN_PACKAGES = {
  overBox: { name: "Over · Box", front: "over", edge: "box" },
  overSpill: { name: "Over · Spill", front: "over", edge: "spill" },
  underBox: { name: "Under · Box", front: "under", edge: "box" },
  oddBox: { name: "Odd · Box", front: "odd", edge: "box" },
  oddUnderBox: { name: "3–4 Under · Box", front: "oddUnder", edge: "box" },
  oddUnderSpill: { name: "3–4 Under · Spill", front: "oddUnder", edge: "spill" },
  bearBox: { name: "Bear · Box", front: "bear", edge: "box" },
  oddSpill: { name: "Odd · Spill", front: "odd", edge: "spill" },
  titeBox: { name: "Tite · Box", front: "tite", edge: "box" },
  wideBox: { name: "Wide 9 · Box", front: "wide", edge: "box" },
  scrape: { name: "As drawn · Scrape", front: "drawn", edge: "scrape" }
};

const clamp = (n, low, high) => Math.max(low, Math.min(high, n));
const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const signed = n => n < 0 ? -1 : 1;
const gapName = (letter, side) => letter + (side < 0 ? "Left" : "Right");
const inside = ["aLeft", "bLeft", "aRight", "bRight"];
const sides = [-1, 1];
const safeX = x => clamp(x, FIELD.left + .58, FIELD.right - .58);
const perimeterSupport = player => player.kind === "zone" && ["flat", "curl"].some(zone => player.zone?.startsWith(zone));
const conventionalRush = { LE: "cLeft", NT: "aLeft", DT: "bRight", RE: "cRight" };
const fitWidths = { force: .9, spill: -.55, keeper: 1.25, alley: -.7 };
const fitDepths = { gap: .25, cutback: 1.3, dive: .2, force: .7, spill: .18, keeper: .85, alley: 3.3 };
const forceDepth = .66;
const forceWidth = .82;
const pursuitRamp = .20;

function lineGeometry(offense) {
  const x = id => offense.find(player => player.id === id).x;
  const center = x("C");
  const left = x("LT");
  const right = x("RT");
  const leftEdge = Math.min(left, ...offense.filter(p => p.position === "TE" && p.x < left && p.x >= left - 2.9 && p.y > -2.8).map(p => p.x));
  const rightEdge = Math.max(right, ...offense.filter(p => p.position === "TE" && p.x > right && p.x <= right + 2.9 && p.y > -2.8).map(p => p.x));
  const split = offense.filter(p => p.role === "receiver");
  const rightCount = split.filter(p => p.x > center).length;
  const strength = left - leftEdge > rightEdge - right + .15 ? -1 : rightEdge - right > left - leftEdge + .15 ? 1
    : rightCount * 2 >= split.length ? 1 : -1;
  const gaps = {
    aLeft: (center + x("LG")) / 2, aRight: (center + x("RG")) / 2,
    bLeft: (left + x("LG")) / 2, bRight: (right + x("RG")) / 2,
    cLeft: leftEdge < left ? (leftEdge + left) / 2 : left - 1.1,
    cRight: rightEdge > right ? (rightEdge + right) / 2 : right + 1.1
  };
  if (leftEdge < left) gaps.dLeft = leftEdge - 1.1;
  if (rightEdge > right) gaps.dRight = rightEdge + 1.1;
  return { center, left, right, leftGuard: x("LG"), rightGuard: x("RG"), strength, gaps, edgeGaps: { [-1]: leftEdge < left ? "dLeft" : "cLeft", 1: rightEdge > right ? "dRight" : "cRight" } };
}

function nearestGap(line, keys, x) {
  return keys.reduce((best, key) => Math.abs(line.gaps[key] - x) < Math.abs(line.gaps[best] - x) ? key : best);
}

function forceCandidate(player, side, line) {
  const width = (player.x - line.center) * side;
  if (player.role === "front" || width < 3 || player.y > 14) return false;
  if (["deep", "halfLeft", "halfRight", "thirdLeft", "thirdRight", "quarterLO", "quarterRO"].includes(player.zone)) return false;
  return perimeterSupport(player) || width >= 5.1 && player.role !== "corner";
}

function assignmentSide(player) {
  if (!player) return 0;
  const lane = player.kind === "zone" ? player.zone : player.kind === "blitz" ? player.gap : "";
  return lane?.endsWith("Left") ? -1 : lane?.endsWith("Right") ? 1 : 0;
}

const relativeSide = (key, strength) => key.startsWith("strong") ? strength : -strength;
const sideLabel = side => side < 0 ? "Left" : "Right";
const weakSafety = player => player.role === "safety" && player.kind === "zone" && ["weakCurl", "weakFlat"].includes(player.frontZone);
const underTwoEdges = (front, line, version) => version >= TWO_TE_RUN_FIT_VERSION && (front === "under" || front === "oddUnder")
  && line.gaps.dLeft !== undefined && line.gaps.dRight !== undefined;

function relativeCoverage(drawn, line, twoEdges) {
  const weakSupport = twoEdges && weakSafety(drawn) && (!drawn.runRole || drawn.runRole === "auto");
  const start = drawn.frontStart ?? (weakSupport ? "weak" : undefined);
  const player = !drawn.fixedAlignment && !drawn.path.length && ["strong", "weak"].includes(start)
    ? { ...drawn, x: safeX(line.center + Math.abs(drawn.x - line.center) * relativeSide(start, line.strength)) }
    : drawn;
  if (typeof player.frontZone !== "string" || !/^(strong|weak)(Hook|Curl|Flat)$/.test(player.frontZone) || player.kind !== "zone") return player;
  const side = relativeSide(player.frontZone, line.strength);
  const landmark = player.frontZone.match(/[A-Z][a-z]+$/)[0].toLowerCase();
  const coverageSlot = player.coverageSlot?.replace(/^(left|right)/, sideLabel(side).toLowerCase());
  return { ...player, zone: landmark + sideLabel(side), ...(coverageSlot ? { coverageSlot } : {}) };
}

function relativePressure(player, line) {
  if (typeof player?.frontLane !== "string" || !/^(strong|weak)(A|B|Edge)$/.test(player.frontLane)) return undefined;
  const side = relativeSide(player.frontLane, line.strength);
  return player.frontLane.endsWith("Edge") ? line.edgeGaps[side] : gapName(player.frontLane.at(-1).toLowerCase(), side);
}

function frontSpots(play, line) {
  const { front: name } = runFitSettings(play);
  const packageID = defensePackageID(play);
  const { center, strength, gaps, edgeGaps } = line;
  if (name === "oddUnder") {
    const weak = -strength;
    const weakEnd = weak < 0 ? "LE" : "RE";
    const strongEnd = strength < 0 ? "LE" : "RE";
    const strongTackle = strength < 0 ? line.left : line.right;
    const nose = gapName("a", strength), weakB = gapName("b", weak), strongC = gapName("c", strength);
    const weakA = gapName("a", weak), strongB = gapName("b", strength);
    return {
      [weakEnd]: [gaps[weakB] + weak * .13, 1.27, weakB],
      NT: [gaps[nose] - strength * .30, 1.26, nose],
      [strongEnd]: [strongTackle + strength * .70, 1.34, strongC],
      DT: [gaps[edgeGaps[weak]] + weak * 1.25, 1.98, edgeGaps[weak]],
      NCB: [gaps[edgeGaps[strength]] + strength * 1.15, 2.35, edgeGaps[strength]],
      WILL: [gaps[weakA] + weak * .45, 4.55, weakA],
      MIKE: [gaps[strongB] - strength * .38, 4.52, strongB]
    };
  }
  if (name === "bear") return {
    LE: [gaps[edgeGaps[-1]] - .8, 1.47, edgeGaps[-1]], WILL: [line.leftGuard, 1.38, "bLeft"],
    NT: [center, 1.24, gapName("a", strength)], DT: [line.rightGuard, 1.38, "bRight"],
    RE: [gaps[edgeGaps[1]] + .8, 1.47, edgeGaps[1]]
  };
  if (packageID === "odd34") {
    const tite = name === "tite";
    const fieldSide = assignmentSide(play.defense.find(player => player.id === "NCB")) || -1;
    const outside = side => [gaps[edgeGaps[side]] + side * 1.25, 2.52, edgeGaps[side]];
    return {
      LE: [line.left + (tite ? .55 : 0), 1.23, "bLeft"],
      NT: [center, 1.2, gapName("a", strength)],
      RE: [line.right - (tite ? .55 : 0), 1.23, "bRight"],
      DT: outside(-fieldSide),
      NCB: outside(fieldSide),
      WILL: [gaps.aLeft - .7, 4.55, "aLeft"],
      MIKE: [gaps.aRight + .7, 4.55, "aRight"]
    };
  }
  if (name === "tite") return { LE: [gaps.bLeft - .35, 1.23, "bLeft"], NT: [center, 1.2, gapName("a", strength)],
    DT: [gaps.bRight + .35, 1.23, "bRight"], RE: [gaps[edgeGaps[1]] + 1.4, 2, edgeGaps[1]] };
  if (!["over", "under", "wide"].includes(name)) return {};
  const shade = name === "under" ? strength : -strength;
  const nose = gapName("a", shade);
  const tackle = gapName("b", -shade);
  const width = name === "wide" ? 2.7 : .65;
  const spots = {
    LE: [gaps[edgeGaps[-1]] - width, 1.63, edgeGaps[-1]], NT: [gaps[nose], 1.36, nose],
    DT: [gaps[tackle], 1.36, tackle], RE: [gaps[edgeGaps[1]] + width, 1.63, edgeGaps[1]]
  };
  if (packageID === "even43") {
    const sam = play.defense.find(player => player.id === "NCB");
    const samSide = relativePressure(sam, line) ? relativeSide(sam.frontLane, strength) : assignmentSide(sam) || strength;
    spots.WILL = [center - strength * 4.35, 4.55, gapName("b", -strength)];
    spots.MIKE = [center + strength * .28, 4.75, gapName("a", strength)];
    spots.NCB = [gaps[edgeGaps[samSide]] + samSide * 1.45, 3.7, edgeGaps[samSide]];
    if (name === "under" && DEFENSIVE_CALLS[play.defenseCall]?.install === "even43:under") {
      const strongEnd = strength < 0 ? "LE" : "RE";
      const tackleX = strength < 0 ? line.left : line.right;
      const weakA = gapName("a", -strength), strongB = gapName("b", strength);
      spots[strongEnd] = [tackleX + strength * .70, 1.37, gapName("c", strength)];
      spots.WILL = [gaps[weakA] - strength * .55, 4.55, weakA];
      spots.MIKE = [gaps[strongB] - strength * .35, 4.65, strongB];
      spots.NCB = [gaps[edgeGaps[strength]] + strength * 1.15, 2.25, edgeGaps[strength]];
    }
  }
  return spots;
}

export function alignRunFront(play, { version = RUN_FIT_VERSION } = {}) {
  const { front } = runFitSettings(play);
  if (front === "drawn") return play.defense;
  const line = lineGeometry(play.offense);
  const spots = frontSpots(play, line);
  const twoEdges = underTwoEdges(front, line, version);
  const base = defensePackageID(play) !== "nickel";
  return play.defense.map(drawn => {
    const player = relativeCoverage(drawn, line, twoEdges);
    const spot = spots[player.id];
    const held = player.fixedAlignment ?? Boolean(player.path.length);
    const coverageCheck = base && player.kind === "zone"
      && ["apex", "inside", "weakHook"].includes(player.coverageSlot);
    if (coverageCheck) return player;
    const authoredLane = relativePressure(player, line);
    const automaticLane = player.kind === "blitz" && !player.path.length && !player.rushGapOverride
      && (authoredLane || spot && (player.frontRush || base
        && (player.rushGapOverride === false || !held && player.gap === conventionalRush[player.id])));
    const gap = automaticLane ? authoredLane || spot[2] : undefined;
    const lane = gap ? { frontFitGap: gap, frontRushX: safeX(line.gaps[gap]) } : {};
    if (!spot || held) return gap ? { ...player, ...lane } : player;
    const linebackerBlitz = base && player.kind === "blitz" && player.role === "linebacker" && !automaticLane;
    const insideMug = linebackerBlitz && player.gap && !player.gap.startsWith("c") ? line.gaps[player.gap] : undefined;
    const x = safeX(insideMug ?? spot[0]), y = spot[1];
    const path = player.path.length ? player.path.map(([px, py]) => [
      safeX(px + x - player.x), clamp(py + y - player.y, FIELD.back + .05, FIELD.front - .05)
    ]) : player.path;
    return { ...player, x, y, path, ...(!base ? { frontFitGap: spot[2] } : {}), ...lane };
  });
}

function snapFrontGap(player, line) {
  if (player.path.length || player.rushGapOverride || !RUN_GAPS[player.frontFitGap]) return undefined;
  const gap = player.frontFitGap;
  return Object.hasOwn(line.gaps, gap) ? gap : line.edgeGaps[gap.endsWith("Left") ? -1 : 1];
}

export function checkMotionFront(play, motion, { keepManAlignments = false, version = RUN_FIT_VERSION } = {}) {
  if (!motion) return motion;
  const before = lineGeometry(play.offense);
  const line = lineGeometry(motion.offense);
  const newStrength = line.strength !== before.strength;
  const newEdge = sides.some(side => line.gaps[line.edgeGaps[side]] !== before.gaps[before.edgeGaps[side]]);
  if (!newStrength && !newEdge) return motion;

  const { front } = runFitSettings(play);
  const adjust = motion.hold && play.motion.response !== "hold" && front !== "drawn";
  const snapped = adjust ? alignRunFront({ ...play, offense: motion.offense, defense: motion.defense }, { version }) : motion.defense;
  const twoEdges = underTwoEdges(front, line, version);
  const atSet = adjust && twoEdges ? motion.frame(-motion.hold).defense : null;
  const shifted = [];
  const defense = motion.defense.map((player, index) => {
    const automatic = player.kind === "blitz" && !player.path.length && !player.rushGapOverride;
    const oddUnderSupport = front === "oddUnder" && (player.role === "linebacker" || player.frontZone || player.frontStart);
    const support = !player.path.length && (oddUnderSupport || (twoEdges && weakSafety(player)));
    const eligible = !player.fixedAlignment && !(keepManAlignments && player.kind === "man")
      && (support || automatic && (player.role === "front" || player.frontRushX !== undefined));
    let snap = adjust && eligible ? snapped[index] : player;
    const setOrigin = atSet && weakSafety(player) && snap.x !== player.x ? atSet[index] : null;
    if (setOrigin) {
      const reach = player.speed * motion.hold;
      snap = { ...snap, x: clamp(snap.x, setOrigin[0] - reach, setOrigin[0] + reach) };
    }
    if (setOrigin || snap.x !== player.x || snap.y !== player.y) shifted.push([index, snap, setOrigin]);
    const gap = snapFrontGap(snap, line);
    if (!gap || !automatic) return snap;
    return { ...snap, frontFitGap: gap,
      ...(snap.frontRushX !== undefined ? { frontRushX: safeX(line.gaps[gap]) } : {}) };
  });
  if (!shifted.length) return { ...motion, defense };

  const calls = [...motion.calls, { time: -motion.hold, text: "The defensive front reset its lanes after the shift." }]
    .sort((a, b) => a.time - b.time);
  return {
    ...motion, defense, calls,
    frame(time) {
      const frame = motion.frame(time);
      const step = clamp(1 + time / motion.hold, 0, 1);
      if (!step) return frame;
      for (const [index, player, setOrigin] of shifted) {
        const [x, y] = setOrigin ?? frame.defense[index];
        frame.defense[index] = [x + (player.x - x) * step, y + (player.y - y) * step];
      }
      return frame;
    }
  };
}

export function runFrontFitsPackage(play, front) {
  const key = defensePackageID(play);
  if (key === "odd34") return ["odd", "oddUnder", "tite"].includes(front);
  if (key === "even43") return ["over", "under", "wide"].includes(front);
  return !["odd", "oddUnder"].includes(front) && Object.hasOwn(RUN_FRONTS, front);
}

export function runFitSettings(play) {
  const key = defensePackageID(play);
  const defaultFront = key === "odd34" ? "odd" : key === "even43" ? "over" : "drawn";
  return {
    front: runFrontFitsPackage(play, play.runFront) ? play.runFront : defaultFront,
    edge: RUN_EDGES[play.runEdge] ? play.runEdge : "box"
  };
}

export function optionReadDefender(play, readID) {
  if (defensePackageID(play) !== "odd34" || !["LE", "RE"].includes(readID)) return readID;
  const end = play.defense.find(player => player.id === readID);
  const sign = readID === "LE" ? -1 : 1;
  const edge = play.defense.find(player => ["NCB", "DT"].includes(player.id) && (player.x - end.x) * sign > .4);
  return edge?.id || readID;
}

export function backCoverageTarget(player, offense, version = COVERAGE_VERSION) {
  if (player.kind !== "man" || version < 4 && player.role !== "front" && player.id !== "DT") return null;
  return offense.find(receiver => receiver.id === player.target && receiver.role === "back");
}

export function backManPoint(defender, back, center, version = COVERAGE_VERSION) {
  const [x, y] = back.pos;
  const [vx, vy] = back.velocity || [0, 0];
  const releasingWide = Math.abs(x - center) >= 5.65 && ((x - center) * vx > 3 || Math.abs(x - back.player.x) > 1.65);
  const released = !back.isBlocking && (releasingWide || y >= -.6);
  const width = x + clamp(vx * .22, -1.65, 1.65) + Math.sign(center - x) * .42;
  const line = version < 4 || defender.player.role === "front" || defender.player.y <= 3.1;
  const hold = line ? clamp(defender.player.y, .62, 1.35) : clamp(defender.player.y - .65, 2.2, 8.75);
  const depth = released ? y + .72 + clamp(vy * .11, -.5, .72) : hold;
  return [safeX(width), depth];
}

export function runFitPlan(play, { readID, prepared = false, backManRules = true, version = RUN_FIT_VERSION,
  coverageVersion = COVERAGE_VERSION } = {}) {
  const line = lineGeometry(play.offense);
  const { center, gaps, strength, edgeGaps } = line;
  const { front, edge } = runFitSettings(play);
  const defense = prepared ? play.defense : alignRunFront(play, { version });
  const odd = defensePackageID(play) === "odd34";
  const readFits = version >= 2;
  readID = optionReadDefender({ ...play, defense }, readID);
  const jobs = new Map();
  const claimed = new Set();
  const fitGaps = inside.concat(["cLeft", "cRight"].filter(key => !Object.values(edgeGaps).includes(key)));
  const put = (player, role, side, gap, level = "support") => {
    const edgeX = gaps[edgeGaps[side]];
    const x = gaps[gap] ?? edgeX;
    const job = { id: player.id, player, role, side, gap, x, level };
    jobs.set(player.id, job);
    if (gap && (role === "gap" || role === "cutback" || role === "force" || role === "spill")) claimed.add(gap);
    return job;
  };
  const sortFrom = (players, x) => players.sort((a, b) =>
    (Math.abs(a.x - x) + a.y * .27) - (Math.abs(b.x - x) + b.y * .27));
  for (const p of defense) {
    if (!RUN_ROLES[p.runRole] || p.runRole === "auto") continue;
    const side = RUN_GAPS[p.runGap] ? (p.runGap.endsWith("Left") ? -1 : 1) : signed(p.x - center);
    const gap = ["force", "spill"].includes(p.runRole) ? edgeGaps[side]
      : ["gap", "cutback"].includes(p.runRole) ? gaps[p.runGap] !== undefined ? p.runGap
        : p.runGap?.startsWith("d") ? edgeGaps[side]
          : readFits ? nearestGap(line, fitGaps.filter(key => key.endsWith(side < 0 ? "Left" : "Right")), p.x) : gapName("b", side)
        : undefined;
    put(p, p.runRole, side, gap, p.role === "front" || p.kind === "blitz" ? "line" : "support");
  }
  if (backManRules) {
    for (const p of defense) {
      if (jobs.has(p.id)) continue;
      const target = backCoverageTarget(p, play.offense, coverageVersion);
      if (target) put(p, "back", signed(p.x - center)).target = target.id;
    }
  }
  for (const p of defense) {
    if (jobs.has(p.id) || p.kind !== "blitz") continue;
    const finish = p.path.at(-1)?.[0] ?? p.x;
    const sign = signed(finish - center);
    const gap = (version >= 3 ? snapFrontGap(p, line) : p.frontFitGap) || (p.path.length
      ? nearestGap(line, Object.keys(gaps), finish)
      : p.gap?.startsWith("c") ? (readFits && p.role === "front" && edgeGaps[sign] !== p.gap
        && (p.x - gaps[p.gap]) * sign <= .85 && p.finish !== "contain" && !p.rushGapOverride
          ? p.gap : edgeGaps[p.gap.endsWith("Left") ? -1 : 1])
        : gaps[p.gap] !== undefined ? p.gap : gapName("b", sign));
    const side = signed(gaps[gap] - center);
    const wide = gap === edgeGaps[side] || p.finish === "contain";
    put(p, wide ? edge === "spill" ? "spill" : "force" : "gap", side, wide ? edgeGaps[side] : gap, "line");
  }
  if (odd) {
    for (const p of defense.filter(player => ["NCB", "DT"].includes(player.id) && !jobs.has(player.id))) {
      const side = signed(p.x - center);
      put(p, "force", side, edgeGaps[side]);
    }
  }
  const optionEnd = jobs.get(readID);
  if (edge === "scrape" && optionEnd && optionEnd.role !== "back" && (!optionEnd.player.runRole || optionEnd.player.runRole === "auto")) {
    const scraper = sortFrom(defense.filter(p => p.role === "linebacker" && !jobs.has(p.id)
      && (!readFits || (p.x - center) * optionEnd.side >= -.5)), optionEnd.x)[0];
    if (scraper) {
      const dive = put(optionEnd.player, "dive", optionEnd.side, gapName("b", optionEnd.side), optionEnd.level);
      const keeper = put(scraper, "keeper", optionEnd.side, edgeGaps[optionEnd.side]);
      if (readFits) keeper.exchange = dive.id;
    }
  }
  if (readFits && optionEnd && !["back", "deep", "alley"].includes(optionEnd.role)
      && jobs.get(readID) === optionEnd && (!optionEnd.player.runRole || optionEnd.player.runRole === "auto")) {
    put(optionEnd.player, "force", optionEnd.side, edgeGaps[optionEnd.side], optionEnd.level).option = "quarterback";
  }
  if (readFits && optionEnd) {
    claimed.clear();
    for (const job of jobs.values()) if (job.gap) claimed.add(job.gap);
  }
  for (const sign of sides) {
    if ([...jobs.values()].some(j => ["force", "keeper"].includes(j.role) && j.side === sign)) continue;
    const edgeGap = edgeGaps[sign];
    const edgeX = gaps[edgeGap];
    const candidates = defense.filter(p => !jobs.has(p.id) && (p.x - center) * sign >= -.55 &&
      (p.role === "safety" || p.role === "corner" || p.role === "linebacker") && p.y < 14.8);
    const near = candidates.filter(p => p.y < 9 && Math.abs(p.x - edgeX) < 9);
    const force = candidates.filter(p => forceCandidate(p, sign, line));
    const first = readFits
      ? sortFrom(force.filter(perimeterSupport), edgeX)[0] || sortFrom(force, edgeX)[0]
      : sortFrom(near.filter(perimeterSupport), edgeX)[0] || sortFrom(near, edgeX)[0] || sortFrom(candidates, edgeX)[0];
    if (first) put(first, "force", sign, edgeGap);
  }
  const backers = defense.filter(p => !jobs.has(p.id) && (p.role === "linebacker" || p.role === "front"));
  for (const p of backers) {
    const open = fitGaps.filter(key => !claimed.has(key) && (!readFits || Math.abs(p.x - gaps[key]) <= (p.role === "front" ? 4.2 : 7.25)));
    const pool = open.length ? open : fitGaps;
    const gap = nearestGap(line, pool, p.x);
    const side = signed(gaps[gap] - center);
    put(p, "gap", side, gap);
  }
  const twoEdges = underTwoEdges(front, line, version);
  if (front === "oddUnder" || twoEdges) {
    const weak = -strength;
    const outside = gapName("c", weak);
    if (outside !== edgeGaps[weak] && !claimed.has(outside)) {
      const safety = sortFrom(defense.filter(p => !jobs.has(p.id) && p.role === "safety"
        && p.kind === "zone" && p.y <= 14 && assignmentSide(p) === weak
        && (!twoEdges || (p.x - center) * weak > 0)
        && ["curl", "flat", "hook"].some(zone => p.zone?.startsWith(zone))), gaps[outside])[0];
      if (safety) {
        put(safety, "alley", weak, outside);
        claimed.add(outside);
      }
    }
  }
  for (const p of defense) {
    if (jobs.has(p.id)) continue;
    const side = signed(p.x - center);
    const alley = readFits ? (p.role === "safety" || p.id === "NCB") && p.zone !== "deep" && p.y <= 13.5
      : p.role === "safety" || p.id === "NCB";
    const c = gapName("c", side);
    const between = readFits && alley && p.y <= 8.25 && fitGaps.includes(c) && !claimed.has(c)
      && Math.abs(p.x - gaps[c]) <= 6.85;
    put(p, alley ? "alley" : "deep", side, between ? c : undefined);
    if (between) claimed.add(c);
  }
  const uncovered = Object.keys(gaps).filter(key => ![...jobs.values()].some(job => job.gap === key));
  const missingForce = sides.filter(sign => ![...jobs.values()].some(job => job.side === sign && ["force", "keeper"].includes(job.role)));
  return { ...line, front, edge, jobs, uncovered, missingForce, version };
}

export function jobText(job) {
  if (job.role === "back") return "Key " + job.target;
  if (job.role === "dive") return "Crash the dive";
  if (job.role === "keeper") return "Scrape for the QB";
  if (job.option === "quarterback") return "Hold the QB on the read";
  if (job.role === "gap") return RUN_GAPS[job.gap].name + " gap";
  if (job.role === "force") return job.side < 0 ? "Left force" : "Right force";
  if (job.role === "spill") return "Spill puller";
  if (job.role === "alley") return job.gap ? "Alley · " + RUN_GAPS[job.gap].name : "Alley support";
  if (job.role === "cutback") return "Hold " + RUN_GAPS[job.gap].name + " cutback";
  return "Deep support";
}

export function fitLandmark(job) {
  const width = job.role === "alley" && job.gap ? 0 : fitWidths[job.role] || 0;
  return [safeX(job.x + job.side * width), fitDepths[job.role] ?? 0];
}

function emit(unit, time, text, player, point) {
  const note = { time, text, ...(player && point ? { fit: { id: player.id, point } } : {}) };
  unit.notes.push(note);
  unit.events.push(note);
}

export function startRunFits(play, context) {
  const plan = runFitPlan(play, { readID: context.read?.defender.player.id, prepared: true, backManRules: context.backManRules,
    version: context.runFitVersion, coverageVersion: context.coverageVersion });
  if (plan.version >= 2) for (const job of plan.jobs.values()) job.landmark = fitLandmark(job);
  const unit = { ...plan, events: context.events, notes: [], logged: new Set(), flow: null, contact: null, spill: null, label: context.label };
  emit(unit, 0, RUN_FRONTS[plan.front].name + " · " + RUN_EDGES[plan.edge].name + ".");
  if (underTwoEdges(plan.front, plan, plan.version)) {
    const safety = [...plan.jobs.values()].find(job => weakSafety(job.player) && job.side === -plan.strength
      && (job.role === "force" || job.role === "alley" && job.gap));
    if (safety) {
      const gap = RUN_GAPS[safety.gap].name;
      const assignment = safety.role === "force" ? gap + " force" : "the " + gap + " alley";
      emit(unit, 0, unit.label(safety.player) + " has " + assignment + ".", safety.player, safety.landmark);
    }
  }
  return unit;
}

export function readRunFlow(unit, context, time, defense) {
  if (unit.version >= 2 && context.liveRun) {
    readFitKeys(unit, context, time);
    if (unit.version >= SPILL_SUPPORT_RUN_FIT_VERSION && context.run?.counter && context.carrier.player.id === "RB") {
      readSpillSupport(unit, context.carrier, time, defense);
    } else if (unit.version >= PERIMETER_SUPPORT_RUN_FIT_VERSION && !context.read && !context.rpo
        && (context.exchange.pitch || context.run?.combinations === "stretch")) {
      readPerimeterSupport(unit, context, time, defense);
    }
    return;
  }
  if (time < context.exchange.end + .07) return;
  const x = context.carrier.pos[0] - unit.center;
  const vx = context.carrier.velocity?.[0] || 0;
  const lean = x + vx * .29;
  if (unit.flow) {
    if (!context.liveRun || signed(lean) === unit.flow || Math.abs(x) < 1.65 || Math.abs(lean) < 2.45) {
      unit.flowChangeAt = null;
      return;
    }
    unit.flowChangeAt ??= time;
    if (time < unit.flowChangeAt + .16) return;
    unit.flow = signed(lean);
    unit.flowChangeAt = null;
    emit(unit, time, "Ball cut back " + (unit.flow < 0 ? "left." : "right."));
    return;
  }
  if (Math.abs(lean) < 1.10 && time < 1.02) return;
  unit.flow = Math.abs(lean) >= 1.10 ? signed(lean) : unit.strength;
  const edge = [...unit.jobs.values()].find(job => ["force", "keeper"].includes(job.role) && job.side === unit.flow);
  const read = Math.abs(lean) < 1.10 ? "Interior flow" : unit.flow < 0 ? "Flow left" : "Flow right";
  emit(unit, time, read + (edge ? " · " + unit.label(edge.player) + " has outside leverage." : "."),
    edge?.player, edge && [edge.x + edge.side * .9, .65]);
}

function runCue(context) {
  const guards = ["LG", "RG"].map(id => context.off.get(id));
  const pull = guards.find(guard => guard.pos[1] < guard.player.y - .50 && Math.abs(guard.pos[0] - guard.player.x) >= .95);
  if (pull) return { side: signed(pull.pos[0] - pull.player.x), player: pull.player };
  const steps = guards.map(guard => guard.pos[0] - guard.player.x);
  if (steps[0] * steps[1] > 0 && Math.abs(steps[0] + steps[1]) >= 1.18) return { side: signed(steps[0]) };
  return null;
}

function fitCutback(unit, side, time) {
  if (unit.cutbackSide === side) return;
  unit.cutbackSide = side;
  const backside = [...unit.jobs.values()].filter(job => job.side === -side && job.gap && !unit.pursuing?.has(job.id)
    && (job.role === "cutback" || job.role === "gap" && job.level === "support" && job.player.role === "linebacker"));
  unit.cutback = backside.find(job => job.role === "cutback") || backside.sort((a, b) => Math.abs(a.x - unit.center) - Math.abs(b.x - unit.center))[0];
  const job = unit.cutback;
  if (job) emit(unit, time, unit.label(job.player) + " holds the backside " + RUN_GAPS[job.gap].name + " cutback.",
    job.player, [job.x, 1.3]);
  else emit(unit, time, "No dedicated backside cutback player.");
}

function readFitKeys(unit, context, time) {
  const { exchange, carrier, read } = context;
  if (!unit.cue && time >= .20 && !exchange.draw && time <= exchange.end + .05) {
    unit.cue = runCue(context);
    if (unit.cue) {
      const { player, side } = unit.cue;
      emit(unit, time, (player ? player.label + " pulls " : "Guard steps show flow ") + (side < 0 ? "left." : "right."));
      // An underneath drop can still take the backside linebacker out of the fit before a glance read.
      if (!read && context.rpo?.route !== "glance") fitCutback(unit, side, time);
    }
  }
  if (time < exchange.end + .05 || read && !read.decided) return;
  const [x, y] = carrier.pos;
  const vx = carrier.velocity?.[0] || 0;
  const lean = x - unit.center + vx * .31;
  const side = signed(lean);
  if (!unit.flow) {
    if (Math.abs(lean) < 1.0 && time < exchange.end + .43) return;
    if (!read && unit.cue && side !== unit.cue.side && y < -1.35 && time < exchange.end + .31) return;
    unit.flow = Math.abs(lean) < 1.0 ? unit.cue?.side || unit.strength : side;
    fitCutback(unit, unit.flow, time);
    const edge = [...unit.jobs.values()].find(job => ["force", "keeper"].includes(job.role) && job.side === unit.flow);
    emit(unit, time, "Ball declares " + (Math.abs(lean) < 1 ? "inside" : unit.flow < 0 ? "left" : "right")
      + (edge ? " · " + unit.label(edge.player) + " has force." : " · force is open."), edge?.player, edge && fitLandmark(edge));
    return;
  }
  const bends = side !== unit.flow && Math.abs(lean) >= 2.25 && (x - unit.center) * side > .7;
  if (!bends) {
    unit.flowChangeAt = null;
    return;
  }
  unit.flowChangeAt ??= time;
  if (time < unit.flowChangeAt + .13) return;
  unit.flow = side;
  unit.flowChangeAt = null;
  emit(unit, time, "Ball cuts back " + (side < 0 ? "left." : "right."));
  fitCutback(unit, side, time);
}

const canLeaveAlley = (unit, job) => job.role === "alley" && (!job.player.runRole || job.player.runRole === "auto")
  && !unit.pursuing?.has(job.id);

function controlsForce(athlete, point, runnerX, side) {
  return athlete.blocked && distance(athlete.pos, point) <= 1.34
    && (athlete.pos[0] - runnerX) * side >= .35
    && (athlete.pos[0] - athlete.blocked.blocker.pos[0]) * side >= .26;
}

function readSpillSupport(unit, carrier, time, defense) {
  const { spill } = unit;
  if (!spill || spill.forceHelp || time < spill.time + .10
      || Math.abs(carrier.pos[0] - spill.x) > 3.7
      || spill.defender?.blocked?.blocker.runLead?.type !== "kick") return;

  const [rx, ry] = carrier.pos;
  const [vx, vy] = carrier.velocity || [0, 0];
  if (vy < 1) return;
  const depth = .66;
  const timeToLane = (depth - ry) / vy;
  if (timeToLane < .12 || timeToLane > 1.25) return;
  const runnerX = safeX(rx + vx * timeToLane);
  if ((runnerX - spill.x) * spill.side < .45) return;

  const point = [safeX(runnerX + spill.side * .82), depth];
  const arrival = athlete => distance(athlete.pos, point) / athlete.speed;
  const available = athlete => !athlete.blocked && arrival(athlete) <= timeToLane + .18;
  const sameSide = defense.filter(athlete => unit.jobs.get(athlete.player.id).side === spill.side);
  const force = sameSide.filter(athlete => unit.jobs.get(athlete.player.id).role === "force");
  if (!force.length || force.some(athlete => available(athlete) || controlsForce(athlete, point, runnerX, spill.side))) return;

  const help = sameSide.filter(athlete => canLeaveAlley(unit, unit.jobs.get(athlete.player.id)) && available(athlete))
    .sort((a, b) => arrival(a) - arrival(b))[0];
  if (!help) return;
  spill.forceHelp = { id: help.player.id, point };
  const primary = force[0];
  const reason = unit.label(primary.player) + (primary.blocked ? " is blocked." : " is too far to set the edge.");
  emit(unit, time, unit.label(help.player) + " replaces on force outside the wrong-arm. " + reason, help.player, point);
}

function perimeterLane(unit, carrier, side) {
  const edge = unit.gaps[unit.edgeGaps[side]];
  const [rx, ry] = carrier.pos;
  const [vx, vy] = carrier.velocity || [0, 0];
  if (vy < 1 || vx * side < -.9 || (rx - edge) * side < -2) return null;
  const seconds = (forceDepth - ry) / vy;
  if (seconds < .12 || seconds > 1.05) return null;
  const runnerX = rx + vx * seconds;
  const x = safeX(runnerX + side * forceWidth);
  if ((runnerX - edge) * side < .35 || (x - runnerX) * side < .65) return null;
  return { point: [x, forceDepth], runnerX, seconds };
}

function inPositionForForce(athlete, point, runnerX, side, runnerDepth) {
  return distance(athlete.pos, point) <= 1.12 && (athlete.pos[0] - runnerX) * side >= .35
    && athlete.pos[1] >= runnerDepth + .35;
}

function readPerimeterSupport(unit, { carrier, exchange }, time, defense) {
  const side = unit.flow;
  if (!side || time < exchange.end + .24) return;
  const lane = perimeterLane(unit, carrier, side);
  const active = unit.perimeterHelp;
  if (active) {
    const { athlete, primary } = active;
    if (active.side === side && lane) active.point = lane.point;
    const runnerX = active.point[0] - active.side * forceWidth;
    const beforeEdge = carrier.pos[1] < forceDepth;
    const lost = beforeEdge && athlete.blocked && !controlsForce(athlete, active.point, runnerX, active.side);
    const originalReady = beforeEdge && !active.set && !primary.blocked
      && !unit.pursuing?.has(primary.player.id)
      && inPositionForForce(primary, active.point, runnerX, active.side, carrier.pos[1]);
    const cutsInside = beforeEdge && !active.set && (carrier.velocity?.[0] || 0) * active.side < -.9;
    if (active.side === side && !lost && !originalReady && !cutsInside) {
      if (beforeEdge && !active.set && !unit.pursuing?.has(athlete.player.id)
          && inPositionForForce(athlete, active.point, runnerX, side, carrier.pos[1])) {
        active.set = true;
        emit(unit, time, unit.label(athlete.player) + " sets replacement force.", athlete.player, [...athlete.pos]);
      }
      return;
    }
    if (lost && active.side === side) {
      emit(unit, time, unit.label(athlete.player) + " is blocked out of the force fit.", athlete.player, [...athlete.pos]);
    } else if (originalReady && active.side === side) {
      emit(unit, time, unit.label(primary.player) + " reclaims force · " + unit.label(athlete.player) + " returns to the alley.",
        primary.player, [...primary.pos]);
    } else if (cutsInside && active.side === side) {
      emit(unit, time, unit.label(athlete.player) + " returns to the alley as the runner cuts inside.", athlete.player, [...athlete.pos]);
    }
    unit.perimeterHelp = null;
  }
  if (!lane) return;

  const { point, runnerX, seconds } = lane;
  const sameSide = defense.filter(athlete => unit.jobs.get(athlete.player.id).side === side);
  const force = sameSide.filter(athlete => unit.jobs.get(athlete.player.id).role === "force");
  if (!force.length || force.some(athlete => !athlete.blocked || controlsForce(athlete, point, runnerX, side))) return;

  const arrivals = unit.pursuitStep ? new Map() : null;
  const arrival = athlete => arrivals ? arrivals.get(athlete) : distance(athlete.pos, point) / athlete.speed;
  const help = sameSide.filter(athlete => {
    const job = unit.jobs.get(athlete.player.id);
    if (!canLeaveAlley(unit, job) || job.gap || job.player.path.length || athlete.blocked) return false;
    if (!arrivals) return canReachForcePoint(athlete, point, seconds);
    const eta = forecastForce(unit, athlete, point, seconds);
    arrivals.set(athlete, eta);
    return Number.isFinite(eta);
  }).sort((a, b) => arrival(a) - arrival(b))[0];
  if (!help) return;
  const primary = force[0];
  unit.perimeterHelp = { athlete: help, primary, side, point };
  emit(unit, time, unit.label(help.player) + " widens to replace force · " + primary.blocked.blocker.player.label
    + " has " + unit.label(primary.player) + " blocked.", help.player, point);
}

function scrapeExchangeGoal(unit, job, defender, context, time, live, outside) {
  if (defender.blocked) return defender.pos;
  const { carrier, quarterback, exchange } = context;
  const [rx, ry] = carrier.pos;
  const [qx, qy] = quarterback.pos;
  const giving = live && carrier !== quarterback;
  const released = unit.pursuing?.has(job.id);
  const separated = (qx - rx) * job.side > 1.5 && ry > qy + 1;
  if (giving && (released || time >= exchange.end + .16 && (separated || ry >= .35))) {
    const goal = pursuitPoint(defender, carrier);
    if ((defender.pos[0] - rx) * job.side > 2.2) goal[1] = Math.max(goal[1], Math.min(defender.pos[1], 3.35));
    if (!released) {
      unit.pursuing ??= new Set();
      unit.pursuing.add(job.id);
      emit(unit, time, unit.label(job.player) + " folds back in pursuit after the give.", job.player, goal);
    }
    return goal;
  }
  if (defender.scrapeTurned || live && !giving && ry >= -.8 && distance(defender.pos, carrier.pos) <= 1.85) return null;
  const turn = unit.gaps[unit.edgeGaps[job.side]] - job.side * .45;
  if ((turn - defender.pos[0]) * job.side > .16) {
    return [safeX(turn), Math.max(3.4, defender.player.y - .45)];
  }
  defender.scrapeTurned = true;
  emit(unit, time, unit.label(job.player) + " clears the dive fit and turns downhill for the QB.", job.player, [outside, .78]);
  return null;
}

export function markForceShed(unit, defender) {
  if (unit.version < FORCE_RECOVERY_RUN_FIT_VERSION) return;
  const id = defender.player.id;
  if (unit.jobs.get(id).role === "force" && !unit.pursuing?.has(id)) {
    defender.forceRecovery = { blocker: defender.blocked.blocker.player.label };
  }
}

function recoverForce(unit, job, defender, carrier, time, landmark, close) {
  const recovery = defender.forceRecovery;
  if (!recovery || defender.blocked || unit.pursuing?.has(job.id)) return null;
  const { side } = job;
  const [rx, ry] = carrier.pos;
  if ((rx - unit.center) * side < 1) return null;
  const [x, y] = defender.pos;
  const hasShoulder = (x - rx) * side >= .65 && y >= ry + .35;
  if (recovery.started && hasShoulder && !recovery.set) {
    recovery.set = true;
    emit(unit, time, unit.label(job.player) + " regains outside leverage.", job.player, [...defender.pos]);
  }
  if (close || ry >= forceDepth || (!recovery.started && hasShoulder)) return null;

  const [vx, vy] = carrier.velocity || [0, 0];
  const available = Math.min(.75, (forceDepth - ry) / Math.max(2.5, vy));
  const projected = rx + vx * available;
  const outside = Math.max(landmark * side, Math.max(rx * side, projected * side) + forceWidth);
  const point = [safeX(outside * side), forceDepth];
  if ((point[0] - projected) * side < .65) return null;

  if (unit.pursuitStep) {
    if (!Number.isFinite(forecastForce(unit, defender, point, available))) {
      if (!recovery.started && !recovery.missed) {
        recovery.missed = true;
        emit(unit, time, unit.label(job.player) + " cannot reach the outside shoulder in " + available.toFixed(2)
          + " s from " + distance(defender.pos, point).toFixed(2) + " yd at the current angle and speed.", job.player, point);
      }
      return null;
    }
  } else if (!canReachForcePoint(defender, point, available)) return null;

  if (!recovery.started) {
    recovery.started = true;
    emit(unit, time, unit.label(job.player) + " works back outside after shedding " + recovery.blocker + ".", job.player, point);
  }
  return point;
}

function forecastForce(unit, athlete, goal, seconds) {
  return forceArrival({ ...unit.pursuitStep, pos: athlete.pos, velocity: athlete.velocity, goal,
    limits: pursuitLimits(athlete.speed, athlete.player.pursuitProfile) }, seconds);
}

// Historical v10–11 scalar projection.
function canReachForcePoint(defender, point, seconds) {
  const [x, y] = defender.pos;
  const remaining = distance(defender.pos, point);
  const [vx, vy] = defender.velocity;
  const projectedSpeed = (vx * (point[0] - x) + vy * (point[1] - y)) / Math.max(.001, remaining);
  const approach = clamp(projectedSpeed, -defender.speed, defender.speed);
  const acceleration = defender.speed / pursuitRamp;
  const ramp = Math.min(seconds, (defender.speed - approach) / acceleration);
  const reach = (approach + acceleration * ramp / 2) * ramp + defender.speed * (seconds - ramp);
  return remaining <= reach;
}

function readFitGoal(unit, job, defender, context, time) {
  const { carrier, quarterback, exchange, read, off } = context;
  const line = job.level === "line";
  const support = !line && ["gap", "cutback", "alley", "force"].includes(job.role);
  const [rx, ry] = carrier.pos;
  const [vx] = carrier.velocity || [0, 0];
  const live = time >= exchange.end + (line ? .035 : defender.player.role === "safety" || job.role === "deep" ? .24 : .10)
    && (!read || read.decided);
  if (exchange.draw && time < (line ? .42 : .85)) return null;
  const perimeter = unit.perimeterHelp;
  const replacing = perimeter?.athlete === defender;
  const forceHelp = replacing || unit.spill?.forceHelp?.id === job.id;
  const [x, y] = replacing ? perimeter.point : forceHelp ? unit.spill.forceHelp.point : job.landmark;
  const flank = (rx - unit.center) * job.side;
  const playSide = unit.flow || unit.cue?.side;

  if (job.role === "dive" && !live) {
    const [bx] = off.get("RB").pos;
    return [clamp(x + (bx - x) * .25, x - .85, x + .85), -.18];
  }
  if (job.role === "keeper" || job.option === "quarterback") {
    const edge = unit.gaps[unit.edgeGaps[job.side]] + job.side * .9;
    const outside = safeX(Math.max(x * job.side, edge * job.side, quarterback.pos[0] * job.side + .9) * job.side);
    if (time < exchange.end - .16 && job.exchange) return [safeX(defender.player.x + job.side * .48), defender.player.y - .45];
    if (job.exchange && unit.version >= OPTION_EXCHANGE_RUN_FIT_VERSION && !context.rpo) {
      const goal = scrapeExchangeGoal(unit, job, defender, context, time, live, outside);
      if (goal) return goal;
    }
    if (!live || carrier === quarterback && flank < Math.abs(x - unit.center) - .8 && ry < -.9) return [outside, .78];
  }
  if (!live) {
    if (support) {
      const readStep = time >= .17 ? (job.role === "gap" ? .95 : .55) : .22;
      const shuffle = clamp(x - defender.player.x, -readStep, readStep);
      const key = job.role === "gap" && playSide ? playSide * .48 : 0;
      return [safeX(defender.player.x + shuffle + key), Math.max(2.8, defender.player.y - (time >= .24 ? 1.18 : .48))];
    }
    return job.role === "deep" ? [defender.player.x, defender.player.y] : [x, job.role === "gap" ? -.22 : y];
  }

  const range = distance(defender.pos, carrier.pos);
  const cutback = job.id === unit.cutback?.id || job.role === "cutback" && (!playSide || job.side !== playSide);
  const behindDefender = ry >= defender.pos[1] + .46 && ry >= -.35;
  const close = range <= 1.85 && ry >= -.85;
  if (replacing && ry < forceDepth && !close && !unit.pursuing?.has(job.id)) return [x, y];
  if (perimeter?.set && perimeter.primary === defender && !defender.blocked && (!job.player.runRole || job.player.runRole === "auto")) {
    const goal = pursuitPoint(defender, carrier);
    goal[0] = safeX(Math.min(goal[0] * job.side, rx * job.side - .55) * job.side);
    if (!unit.logged.has("inside-force:" + job.id)) {
      unit.logged.add("inside-force:" + job.id);
      unit.pursuing ??= new Set();
      unit.pursuing.add(job.id);
      defender.runPursuit = true;
      emit(unit, time, unit.label(job.player) + " folds inside the replacement force.", job.player, goal);
    }
    return goal;
  }
  const recovery = defender.forceRecovery && recoverForce(unit, job, defender, carrier, time, x, close);
  if (recovery) return recovery;
  const wide = Math.abs(rx - unit.center) >= 8.8 && ((rx - unit.center) * vx > 8 || ry > .2);
  const force = forceHelp || job.role === "force" || job.role === "keeper" || job.option === "quarterback";
  const outside = force && flank > Math.abs(x - unit.center) + .95;
  const edgeBeat = outside || force && ry > 2.15;
  const gate = cutback ? 1.70 : force ? 2.1 : 1.12;
  let release = behindDefender || close || ry >= gate || wide && (!cutback || ry > -.25 || time >= exchange.end + .64);
  if (force && playSide !== job.side && ry < 1.6 && !behindDefender) release = close;
  if (replacing && ry >= forceDepth) release = true;
  if (job.role === "dive" && carrier === quarterback && time < exchange.end + .18) return [x, .2];

  const trackPursuit = unit.version >= RUN_PURSUIT_VERSION && !read && !context.rpo && (cutback || force);
  if (trackPursuit && cutback) release = close || ry >= gate;
  unit.pursuing ??= new Set();
  if (unit.pursuing.has(job.id) || ((release || edgeBeat) && (!trackPursuit || !defender.blocked))) {
    unit.pursuing.add(job.id);
    if (trackPursuit && !defender.blocked && !defender.runPursuit) {
      defender.runPursuit = true;
      const fit = cutback ? "the cutback" : "force";
      const recovered = defender.forceRecovery?.set;
      const reason = outside && !recovered ? "the runner gets outside the fit" : close ? "the runner is within reach"
        : ry >= gate || behindDefender || (recovered || replacing) && ry >= forceDepth ? "the runner clears the fit depth" : "the runner widens";
      emit(unit, time, unit.label(job.player) + " leaves " + fit + " to pursue · " + reason + ".", job.player, [rx, ry]);
    }
    const goal = pursuitPoint(defender, carrier);
    if (force && !behindDefender && ry < 2.7) goal[0] = safeX(goal[0] + job.side * .45);
    return goal;
  }
  if (cutback) return [x, 1.32];
  if (force) return [safeX(unit.center + job.side * Math.max(Math.abs(x - unit.center), flank + forceWidth)), forceDepth];
  if (job.role === "alley") {
    const spill = unit.spill?.side === job.side ? unit.spill : null;
    const width = Math.max(job.gap ? Math.abs(x - unit.center) : 1.3,
      flank + .60, spill ? Math.abs(spill.x - unit.center) + 1.0 : 0);
    return [safeX(unit.center + width * job.side), Math.max(2.35, ry + 1.18)];
  }
  if (job.role === "deep") return [safeX(rx + (defender.player.x - rx) * .27), Math.max(3.4, ry + 2.1)];
  if (!line && job.side === playSide && context.offense.some(blocker =>
    blocker.opponent && blocker.pos[1] > -.65 && Math.abs(blocker.pos[0] - x) < 1.08) && (rx - x) * job.side > .55) {
    const goal = [safeX(x + job.side * clamp((rx - x) * job.side * .54, 1.3, 3.7)), 2.05];
    if (!unit.logged.has("scrape:" + job.id)) {
      unit.logged.add("scrape:" + job.id);
      emit(unit, time, unit.label(job.player) + " scrapes over a blocked fit.", job.player, goal);
    }
    return goal;
  }
  return [x, line && job.role === "gap" ? -.22 : y];
}

function pursuitGoal(unit, defender, context, time) {
  const { exchange, carrier, quarterback, read } = context;
  const p = defender.player;
  const job = unit.jobs.get(p.id);
  const line = job.level === "line";
  const confirmed = time >= exchange.end + (line ? .07 : p.role === "safety" ? .31 : .16);
  if (!confirmed || defender.blocked) return null;

  const [rx, ry] = carrier.pos;
  const [vx, vy] = carrier.velocity || [0, 0];
  const range = distance(defender.pos, carrier.pos);
  const width = Math.abs(rx - unit.center);
  const away = Math.abs(rx - job.x) > 3.8 && (rx - job.x) * vx > 3.5;
  const wide = width > 6.6 && (Math.abs(vx) > 2.25 || ry >= -.55) && time >= exchange.end + .28;
  const past = ry >= Math.max(-.82, defender.pos[1] + .52) && vy > .35;
  const through = ry >= (job.role === "cutback" ? 1.03 : .62);
  const near = range < 2.1 && ry >= -1.80;
  let release = through || wide || past || near;
  if (job.role === "cutback") release = through || wide || near;
  else if (job.role === "force" || job.role === "spill") {
    const outside = (rx - job.x) * job.side > .95 && (vx * job.side > 1.15 || ry > -.15);
    const crossedFace = near && range < 1.55 && ry >= -.68;
    release = outside || crossedFace || past || ry >= (unit.flow === job.side ? 1.45 : .65) || wide && away;
  } else if (job.role === "dive" || job.role === "keeper") {
    const wrongKey = (carrier === quarterback) === (job.role === "dive");
    release = Boolean(read?.decided) && (wrongKey ? time >= exchange.end + .25 && (away || through || near)
      : near || through || job.role === "keeper" && (rx - job.x) * job.side >= 0);
  } else if (job.role === "alley" || job.role === "deep") release = true;

  unit.pursuing ??= new Set();
  if (!unit.pursuing.has(p.id)) {
    if (!release) return null;
    unit.pursuing.add(p.id);
    const leftFit = !["alley", "deep", "dive", "keeper"].includes(job.role);
    if (leftFit && (away || past || wide) && (unit.pursuitNotes || 0) < 3) {
      unit.pursuitNotes = (unit.pursuitNotes || 0) + 1;
      const overTop = ry < defender.pos[1] && Math.abs(rx - defender.pos[0]) > 3;
      const text = overTop ? " scrapes across in pursuit." : " turns to pursue the runner.";
      emit(unit, time, unit.label(p) + text, p, [rx, ry]);
    }
  }

  return pursuitPoint(defender, carrier);
}

export function pursuitPoint(defender, carrier) {
  const [rx, ry] = carrier.pos;
  const [vx, vy] = carrier.velocity || [0, 0];
  const range = distance(defender.pos, carrier.pos);
  const lead = clamp((range - 1.35) / (defender.speed * 1.6), 0, .51);
  const hip = Math.sign(defender.pos[0] - rx) * Math.min(.26, lead * .85);
  return [safeX(rx + vx * lead + hip), ry + vy * lead + Math.min(.28, lead * .80)];
}

export function advanceRunPursuit(defender, goal, speed, step) {
  const [x, y] = defender.pos;
  const remaining = distance(defender.pos, goal);
  const acceleration = speed / pursuitRamp;
  const pace = Math.min(speed, remaining / step, Math.sqrt(2 * acceleration * remaining));
  const target = remaining > 0 ? [(goal[0] - x) * pace / remaining, (goal[1] - y) * pace / remaining] : [0, 0];
  const [vx, vy] = moveToward(defender.velocity, target, acceleration * step);
  return [x + vx * step, y + vy * step];
}

export function runFitGoal(unit, defender, context, time) {
  const job = unit.jobs.get(defender.player.id);
  const line = job.level === "line";
  const { carrier, quarterback, off, exchange, read } = context;
  if (job.role === "back") {
    return time >= exchange.end && (!read || read.decided)
      ? pursuitPoint(defender, carrier)
      : backManPoint(defender, off.get(job.target), unit.center, context.coverageVersion);
  }
  if (unit.version >= 2 && context.liveRun) return readFitGoal(unit, job, defender, context, time);
  const [rx, ry] = carrier.pos;
  const fakePass = exchange.draw && time < (line ? .42 : .91);
  if (fakePass) return null;
  if (context.liveRun) {
    const pursuit = pursuitGoal(unit, defender, context, time);
    if (pursuit) return pursuit;
  }
  if (!line && job.role !== "keeper" && time < Math.min(.46, exchange.end)) return null;
  const live = time >= exchange.end + (line ? .02 : .16 + (defender.player.role === "safety" ? .17 : 0));
  if (job.role === "dive") {
    if (read?.decided && carrier === quarterback && ry > 2.7) return [rx, ry];
    const dive = off.get("RB").pos;
    return [clamp(dive[0], unit.center - 4.2, unit.center + 4.2), Math.max(-2.25, dive[1] + .65)];
  }
  if (job.role === "keeper") {
    if (read?.decided && carrier !== quarterback && time >= exchange.end + .26) return [rx, ry + .55];
    const edge = unit.gaps[unit.edgeGaps[job.side]] + job.side * 1.25;
    const width = Math.max(Math.abs(edge - unit.center), (quarterback.pos[0] - unit.center) * job.side + .62);
    return [safeX(unit.center + width * job.side), Math.max(-1.6, quarterback.pos[1] + .85)];
  }
  if (job.role === "force" || job.role === "spill") {
    const edge = unit.gaps[unit.edgeGaps[job.side]];
    const later = ry > 2.55 || unit.flow && unit.flow !== job.side && ry > 1.08;
    if (live && later) return [rx + job.side * .36, ry + .18];
    const reach = (rx - edge) * job.side;
    const wide = job.role === "spill" ? -.58 : .72;
    return [safeX(edge + job.side * Math.max(wide, reach + .82)), line ? Math.max(-1.1, ry + 1.1) * .39 + .02 : 1.05];
  }
  if (job.role === "gap" || job.role === "cutback") {
    const holdBackside = job.role === "cutback" || !line && unit.flow && job.side !== unit.flow;
    const move = live && (ry > (holdBackside ? 1.8 : .82) || !holdBackside && Math.abs(rx - job.x) <= 1.65);
    if (move) return [rx + job.side * (holdBackside ? .48 : .18), ry + .33];
    return [job.x, line ? -.22 : holdBackside ? 1.22 : .76];
  }
  if (!live) return null;
  if (job.role === "alley") {
    if (ry >= 5.6 || distance(defender.pos, carrier.pos) <= 2.15) return [rx, ry + .24];
    const width = Math.max(1.2, (rx - unit.center) * job.side + .75);
    const x = unit.center + width * job.side;
    return [safeX(x), Math.max(2.2, ry + .85)];
  }
  return [rx, ry + (ry < 4 ? 2.25 : .48)];
}

export function runBlockLeverage(unit, blocker, defender, time) {
  const job = unit.jobs.get(defender.player.id);
  if (unit.version >= 2) return leverageOnRunBlock(unit, job, blocker, defender, time);
  const puller = blocker.runLead ? ["kick", "wrap"].includes(blocker.runLead.type) : blocker.player.role === "line" && blocker.player.path.length >= 2 &&
    Math.abs(blocker.player.path.at(-1)[0] - blocker.player.x) >= 3.6 &&
    Math.abs(blocker.pos[0] - blocker.player.x) >= 2.0;
  if (puller && !unit.logged.has(defender.player.id) && ["force", "spill"].includes(job.role)) {
    unit.logged.add(defender.player.id);
    const spill = job.role === "spill";
    if (spill) unit.spill = { side: job.side, x: defender.pos[0], time };
    emit(unit, time, unit.label(defender.player) + (spill ? " wrong-arms " : " boxes ") + blocker.player.label +
      (spill ? " · ball can spill outside." : " · outside shoulder stays free."), defender.player, [...defender.pos]);
  }
  if (job.role === "force" || job.role === "keeper") return { x: job.side * .74, hold: puller ? -.11 : .02 };
  if (job.role === "spill") return { x: job.side * (puller ? -.82 : -.23), hold: puller ? -.17 : .05 };
  return { x: clamp((job.x - blocker.pos[0]) * .50, -.65, .65), hold: 0 };
}

function leverageOnRunBlock(unit, job, blocker, defender, time) {
  const kick = blocker.runLead?.type === "kick";
  const box = ["force", "keeper"].includes(job.role) || job.option === "quarterback";
  const spill = job.role === "spill" || kick && unit.edge === "spill" && job.level === "line" && job.role === "gap";
  if (kick && (box || spill) && !unit.logged.has(job.id)) {
    unit.logged.add(job.id);
    if (spill) unit.spill = { side: job.side, x: defender.pos[0], time, defender };
    emit(unit, time, unit.label(job.player) + (spill ? " wrong-arms the kick-out by " : " boxes the kick-out by ") +
      blocker.player.label + ".", job.player, [...defender.pos]);
  }
  if (box || spill) return { x: job.side * (box ? .74 : kick ? -.85 : -.27), hold: kick ? -.14 : .03, edgeKick: kick };
  return { x: clamp((job.x - blocker.pos[0]) * .50, -.65, .65), hold: 0 };
}

export function runContact(runner, defense, roll) {
  let contact = null;
  let margin = Infinity;
  for (const defender of defense) {
    const range = distance(runner.pos, defender.pos);
    if (range > 1.34) continue;
    let finish = 1.06;
    let canWrap = true;
    if (defender.blocked) {
      const blocker = defender.blocked.blocker;
      const lateral = defender.pos[0] - blocker.pos[0];
      const lineOpen = Math.abs(lateral) >= .26 && (runner.pos[0] - blocker.pos[0]) * signed(lateral) >= .45;
      if (!lineOpen || runner.pos[1] < blocker.pos[1] - .40 || range > 1.10) continue;
      finish = .92;
      const seal = defender.blocked.helper && Math.abs(runner.pos[0] - defender.blocked.helper.pos[0]) < 1.15 ? .22 : 0;
      const grade = clamp(.45 + Math.abs(lateral) * .19 + (defender.blockGrade - blocker.blockGrade) * .46 - seal, seal ? .20 : .27, .79);
      canWrap = roll("arm tackle:" + defender.player.id + ":" + blocker.player.id) <= grade;
    }
    const fit = range - finish + (canWrap ? 0 : .4);
    if (fit >= margin) continue;
    contact = { defender, finish: canWrap && range <= finish };
    margin = fit;
  }
  return contact;
}

export function rateRunLane(unit, defense, x, y) {
  let threat = 6;
  let support = 6;
  for (const d of defense) {
    const job = unit.jobs.get(d.player.id);
    const projected = moveToward(d.pos, d.intent, d.speed * .27);
    const reach = d.blocked ? 1.85 : 0;
    threat = Math.min(threat, distance(projected, [x, y]) + reach);
    if (job.role !== "deep") support = Math.min(support, distance(projected, [x, y + 2.1]) + reach);
  }
  return threat + support * .30;
}

function moveToward(from, goal, amount) {
  const length = goal ? distance(from, goal) : 0;
  if (length <= .001) return from;
  const share = Math.min(1, amount / length);
  return [from[0] + (goal[0] - from[0]) * share, from[1] + (goal[1] - from[1]) * share];
}

export function logRunRead(unit, carrier, lane, time, text) {
  unit.lane = { x: lane[0], depth: lane[1], text };
  emit(unit, time, carrier.player.label + " " + text + ".");
}

export function logRunContact(unit, carrier, defender, time) {
  if (unit.contact || !defender) return;
  const job = unit.jobs.get(defender.player.id);
  const depth = Math.round(carrier.pos[1] * 100) / 100;
  unit.contact = { id: defender.player.id, name: unit.label(defender.player), depth, time, role: job.role };
  const description = depth < -.04 ? Math.abs(depth).toFixed(1) + " yd behind the line" : Math.max(0, depth).toFixed(1) + " yd downfield";
  emit(unit, time, unit.contact.name + " makes first contact · " + description + ".", defender.player, [...carrier.pos]);
}

export function logRunAction(unit, time, text, player, point) {
  const event = { time, text, fit: { id: player.id, point: [...point], team: "offense" } };
  unit.notes.push(event);
  unit.events.push(event);
}

export function logDelayedRunFit(unit, defender, time) {
  const { player, pos } = defender;
  const job = unit.jobs.get(player.id);
  const key = unit.cue?.player ? unit.cue.player.label + " pulling" : unit.cue ? "the guard steps" : "the ball after the exchange";
  emit(unit, time, unit.label(player) + " reads " + key + " and leaves the blitz delay · " + jobText(job) + ".",
    player, job.gap ? job.landmark : [...pos]);
}

export function runFitReview(unit, action) {
  return { front: unit.front, edge: unit.edge, contact: unit.contact, lane: unit.lane || null,
    notes: unit.notes, flow: unit.flow, ...(unit.version >= 2 ? { cutback: unit.cutback?.id, cue: unit.cue?.side } : {}),
    ...(action ? { action } : {}) };
}
