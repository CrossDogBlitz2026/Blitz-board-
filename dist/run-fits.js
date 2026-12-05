import { FIELD } from "./situation.js?rev=13";
import { defensePackageID } from "./defense-personnel.js?rev=15";

export const RUN_FRONTS = {
  drawn: { name: "As drawn", note: "Fit the gaps from the defensive alignment and rush lanes on the board." },
  over: { name: "Even Over", note: "Put the 3-technique (outside shoulder of the guard) toward the formation strength." },
  under: { name: "Even Under", note: "Put the nose toward the strength and the 3-technique away from it." },
  odd: { name: "Odd · 4–0–4", note: "Cover both tackles and the center. The ends fit B gaps in this call and the outside linebackers handle the edges." },
  tite: { name: "Tite · 4i–0–4i", note: "Put two linemen on the inside shoulders of the tackles and the nose over the center. Edge defenders support outside." },
  wide: { name: "Wide 9", note: "Widen both ends. The second level has more ground to cover inside." }
};

export const RUN_EDGES = {
  box: { name: "Box", note: "The edge keeps his outside shoulder free and turns the run back toward the inside fits." },
  spill: { name: "Spill", note: "The edge gets under a pulling blocker. A second defender outside is responsible for force." },
  scrape: { name: "Scrape exchange", note: "Against Read Option, the end takes the back while a linebacker loops outside for the quarterback." }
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
  return { center, left, right, strength, gaps, edgeGaps: { [-1]: leftEdge < left ? "dLeft" : "cLeft", 1: rightEdge > right ? "dRight" : "cRight" } };
}

function assignmentSide(player) {
  if (!player) return 0;
  const lane = player.kind === "zone" ? player.zone : player.kind === "blitz" ? player.gap : "";
  return lane?.endsWith("Left") ? -1 : lane?.endsWith("Right") ? 1 : 0;
}

function frontSpots(play, line) {
  const { front: name } = runFitSettings(play);
  const packageID = defensePackageID(play);
  const { center, strength, gaps, edgeGaps } = line;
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
    const samSide = assignmentSide(play.defense.find(player => player.id === "NCB")) || strength;
    spots.WILL = [center - strength * 4.35, 4.55, gapName("b", -strength)];
    spots.MIKE = [center + strength * .28, 4.75, gapName("a", strength)];
    spots.NCB = [gaps[edgeGaps[samSide]] + samSide * 1.45, 3.7, edgeGaps[samSide]];
  }
  return spots;
}

export function alignRunFront(play) {
  if (runFitSettings(play).front === "drawn") return play.defense;
  const line = lineGeometry(play.offense);
  const spots = frontSpots(play, line);
  const base = defensePackageID(play) !== "nickel";
  return play.defense.map(player => {
    const spot = spots[player.id];
    if (!spot) return player;
    const held = player.fixedAlignment ?? Boolean(player.path.length);
    const coverageCheck = base && player.kind === "zone" && ["stubbie", "box"].includes(play.defenseCall)
      && ["apex", "inside", "weakHook"].includes(player.coverageSlot);
    if (coverageCheck) return player;
    const automaticLane = base && player.kind === "blitz" && !player.path.length && !player.rushGapOverride
      && (player.rushGapOverride === false || !held && player.gap === conventionalRush[player.id]);
    const lane = automaticLane ? { frontFitGap: spot[2], frontRushX: safeX(line.gaps[spot[2]]) } : {};
    if (held) return automaticLane ? { ...player, ...lane } : player;
    const linebackerBlitz = base && player.kind === "blitz" && player.role === "linebacker" && !automaticLane;
    const insideMug = linebackerBlitz && player.gap && !player.gap.startsWith("c") ? line.gaps[player.gap] : undefined;
    const x = safeX(insideMug ?? spot[0]), y = spot[1];
    const path = player.path.length ? player.path.map(([px, py]) => [
      safeX(px + x - player.x), clamp(py + y - player.y, FIELD.back + .05, FIELD.front - .05)
    ]) : player.path;
    return { ...player, x, y, path, ...(!base ? { frontFitGap: spot[2] } : lane) };
  });
}

export function runFrontFitsPackage(play, front) {
  const key = defensePackageID(play);
  if (key === "odd34") return front === "odd" || front === "tite";
  if (key === "even43") return ["over", "under", "wide"].includes(front);
  return front !== "odd" && Object.hasOwn(RUN_FRONTS, front);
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

export function backCoverageTarget(player, offense) {
  if (player.kind !== "man" || (player.role !== "front" && player.id !== "DT")) return null;
  return offense.find(receiver => receiver.id === player.target && receiver.role === "back");
}

export function backManPoint(defender, back, center) {
  const [x, y] = back.pos;
  const [vx, vy] = back.velocity || [0, 0];
  const releasingWide = Math.abs(x - center) >= 5.65 && ((x - center) * vx > 3 || Math.abs(x - back.player.x) > 1.65);
  const released = !back.isBlocking && (releasingWide || y >= -.6);
  const width = x + clamp(vx * .22, -1.65, 1.65) + Math.sign(center - x) * .42;
  const depth = released ? y + .72 + clamp(vy * .11, -.5, .72) : clamp(defender.player.y, .62, 1.35);
  return [safeX(width), depth];
}

export function runFitPlan(play, { readID, prepared = false, backManRules = true } = {}) {
  const line = lineGeometry(play.offense);
  const { center, gaps, strength, edgeGaps } = line;
  const { front, edge } = runFitSettings(play);
  const defense = prepared ? play.defense : alignRunFront(play);
  const odd = defensePackageID(play) === "odd34";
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
        : p.runGap?.startsWith("d") ? edgeGaps[side] : gapName("b", side)
        : undefined;
    put(p, p.runRole, side, gap, p.role === "front" || p.kind === "blitz" ? "line" : "support");
  }
  if (backManRules) {
    for (const p of defense) {
      if (jobs.has(p.id)) continue;
      const target = backCoverageTarget(p, play.offense);
      if (target) put(p, "back", signed(p.x - center)).target = target.id;
    }
  }
  for (const p of defense) {
    if (jobs.has(p.id) || p.kind !== "blitz") continue;
    const finish = p.path.at(-1)?.[0] ?? p.x;
    const sign = signed(finish - center);
    const gap = p.frontFitGap || (p.path.length
      ? Object.keys(gaps).reduce((best, key) => Math.abs(gaps[key] - finish) < Math.abs(gaps[best] - finish) ? key : best)
      : p.gap?.startsWith("c") ? (p.gap.endsWith("Left") ? edgeGaps[-1] : edgeGaps[1])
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
    const scraper = sortFrom(defense.filter(p => p.role === "linebacker" && !jobs.has(p.id)), optionEnd.x)[0];
    if (scraper) {
      jobs.set(readID, { ...optionEnd, role: "dive", x: gaps[gapName("b", optionEnd.side)], gap: gapName("b", optionEnd.side) });
      put(scraper, "keeper", optionEnd.side, edgeGaps[optionEnd.side]);
    }
  }
  for (const sign of sides) {
    if ([...jobs.values()].some(j => ["force", "keeper"].includes(j.role) && j.side === sign)) continue;
    const edgeGap = edgeGaps[sign];
    const edgeX = gaps[edgeGap];
    const candidates = defense.filter(p => !jobs.has(p.id) && (p.x - center) * sign >= -.55 &&
      (p.role === "safety" || p.role === "corner" || p.role === "linebacker") && p.y < 14.8);
    const near = candidates.filter(p => p.y < 9 && Math.abs(p.x - edgeX) < 9);
    const first = sortFrom(near.filter(perimeterSupport), edgeX)[0] || sortFrom(near, edgeX)[0] || sortFrom(candidates, edgeX)[0];
    if (first) put(first, "force", sign, edgeGap);
  }
  const backers = defense.filter(p => !jobs.has(p.id) && (p.role === "linebacker" || p.role === "front"));
  for (const p of backers) {
    const open = fitGaps.filter(key => !claimed.has(key));
    const pool = open.length ? open : fitGaps;
    const gap = pool.reduce((best, key) => Math.abs(gaps[key] - p.x) < Math.abs(gaps[best] - p.x) ? key : best);
    const side = signed(gaps[gap] - center);
    put(p, "gap", side, gap);
  }
  for (const p of defense) {
    if (jobs.has(p.id)) continue;
    const side = signed(p.x - center);
    put(p, p.role === "safety" || p.id === "NCB" ? "alley" : "deep", side);
  }
  return { ...line, front, edge, jobs, uncovered: Object.keys(gaps).filter(key => ![...jobs.values()].some(job => job.gap === key)) };
}

export function jobText(job) {
  if (job.role === "back") return "Key " + job.target;
  if (job.role === "dive") return "Crash the dive";
  if (job.role === "keeper") return "Scrape for the QB";
  if (job.role === "gap") return RUN_GAPS[job.gap].name + " gap";
  if (job.role === "force") return job.side < 0 ? "Left force" : "Right force";
  if (job.role === "spill") return "Spill puller";
  if (job.role === "alley") return "Alley support";
  if (job.role === "cutback") return "Hold " + RUN_GAPS[job.gap].name + " cutback";
  return "Deep support";
}

function emit(unit, time, text, player, point) {
  const note = { time, text, ...(player && point ? { fit: { id: player.id, point } } : {}) };
  unit.notes.push(note);
  unit.events.push(note);
}

export function startRunFits(play, context) {
  const plan = runFitPlan(play, { readID: context.read?.defender.player.id, prepared: true, backManRules: context.backManRules });
  const unit = { ...plan, events: context.events, notes: [], logged: new Set(), flow: null, contact: null, spill: null, label: context.label };
  emit(unit, 0, RUN_FRONTS[plan.front].name + " · " + RUN_EDGES[plan.edge].name + ".");
  return unit;
}

export function readRunFlow(unit, context, time) {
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

export function runFitGoal(unit, defender, context, time) {
  const job = unit.jobs.get(defender.player.id);
  const line = job.level === "line";
  const { carrier, quarterback, off, exchange, read } = context;
  if (job.role === "back") {
    return time >= exchange.end && (!read || read.decided)
      ? pursuitPoint(defender, carrier)
      : backManPoint(defender, off.get(job.target), unit.center);
  }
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
      const grade = clamp(.45 + Math.abs(lateral) * .19 + (defender.blockGrade - blocker.blockGrade) * .46, .27, .79);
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

export function runFitReview(unit, action) {
  return { front: unit.front, edge: unit.edge, contact: unit.contact, lane: unit.lane || null,
    notes: unit.notes, flow: unit.flow, ...(action ? { action } : {}) };
}
