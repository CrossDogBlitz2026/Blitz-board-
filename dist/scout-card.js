import { FIELD, GAPS, OFFENSIVE_CALLS, ZONES, alignPassCoverage, blockingPath, blockingPoint, defensePath, planMotion, protectionFront, protectionJob } from "./simulation.js?rev=79";
import { gameSituation, hashOffset } from "./situation.js?rev=79";
import { alignCoverage, coveragePlan } from "./coverage.js?rev=79";
import { RUN_GAPS, alignRunFront, fitLandmark, jobText, optionReadDefender, runFitPlan } from "./run-fits.js?rev=79";
import { usesChipRelease, chipTargetFor, chuckTargetFor, pressTargetFor } from "./snap-contact.js?rev=79";
import { planRunLine } from "./run-blocking.js?rev=79";
import { RUN_BLOCK_TYPES, runBlockJob } from "./run-action.js?rev=79";
import { defenderName } from "./defense-personnel.js?rev=26";
import { rpoRead, rpoEnabled } from "./rpo.js?rev=79";

const ink = { offense: "#27473f", defense: "#365286", combo: "#87551a", field: "#d5ddd8", numbers: "#62746c" };
const origin = player => [player.x, player.y];

export function scoutAssignments(play, replay = null) {
  const aligned = { ...play, defense: replay?.legacyCoverage ? play.defense : alignCoverage(play) };
  const linedUp = { ...aligned, defense: replay?.legacyRun ? aligned.defense : alignRunFront(aligned, { version: replay?.runFitVersion }) };
  const prepared = { ...linedUp, defense: alignPassCoverage(linedUp, replay ?? undefined) };
  const motion = planMotion(prepared, replay ?? undefined);
  const snap = motion ? { ...prepared, offense: motion.offense, defense: motion.defense } : prepared;
  const call = OFFENSIVE_CALLS[play.offenseCall];
  const run = call.run;
  const readID = optionReadDefender(snap, run?.read);
  const isRpo = rpoEnabled(call, replay ? replay.playVersion ?? 0 : undefined);
  const key = isRpo && rpoRead(snap, call, readID).key;
  const fits = run && !replay?.legacyRun ? runFitPlan(snap, {
    readID, prepared: true, ...(replay ? { version: replay.runFitVersion, backManRules: !replay.legacyCoverage && replay.coverageVersion >= 3, coverageVersion: replay.coverageVersion } : {})
  }) : null;
  const coverage = !run ? coveragePlan(snap).jobs : null;
  const line = run && (!replay || replay.blockingVersion >= 1 && !replay.legacyRun && !replay.legacyRunTiming)
    ? planRunLine(snap, run, readID, key?.id) : null;
  const byID = id => snap.defense.find(player => player.id === id);
  const pairs = (line?.combos || []).map(({ post, helper, down, backer }) => ({
    post: snap.offense.find(player => player.id === post), helper: snap.offense.find(player => player.id === helper),
    down: byID(down), backer: line.rule !== "stay" ? byID(backer) : null
  }));
  const blocks = pairs.map(pair => [
    pair.post.label + " + " + pair.helper.label,
    "Double " + defenderName(pair.down) + (pair.backer ? " · key " + defenderName(pair.backer) : " · stay on first level")
  ]);
  for (const player of snap.offense) {
    const routeJob = run && runBlockJob(play.offenseCall, player);
    if (routeJob) blocks.push([player.label, RUN_BLOCK_TYPES[routeJob].name]);
  }
  if (readID) blocks.push(["QB", "Read " + defenderName(byID(readID)) + (isRpo ? " at the mesh · give or keep" : "")]);
  if (isRpo && call.rpo.route === "glance") {
    blocks.push(["QB", key ? "Read " + defenderName(key) + " at the mesh · give or throw the glance to " + call.rpo.target
      : "Give inside zone · no backside linebacker to read"]);
  } else if (key) {
    blocks.push(["QB", "Read " + defenderName(key) + (readID
      ? " on the pull · keep or throw the bubble" : " at the mesh · give or throw the bubble")]);
  }
  if (!run) {
    const front = protectionFront(snap);
    const direction = front.scheme.slide === "man" ? "" : " · slide " + (front.direction < 0 ? "left" : "right");
    blocks.push(["Protection", front.scheme.name + direction + (front.point ? " · point " + defenderName(front.point) : "")]);
  }
  const jobs = snap.defense.map(player => {
    const fit = fits?.jobs.get(player.id);
    const zone = coverage?.get(player.id);
    const target = snap.offense.find(receiver => receiver.id === player.target);
    const action = fit ? jobText(fit) : zone ? [zone.name, ZONES[zone.zone]?.name].filter(Boolean).join(" · ")
      : player.kind === "man" ? "Man on " + (target?.label || player.target) + (player.greenDog ? " · Green Dog" : "")
        : player.kind === "spy" ? "QB spy" : player.path.length ? "Rush on drawn path" : "Rush " + (RUN_GAPS[player.frontFitGap]?.name || GAPS[player.gap]?.name || "assigned lane");
    return [defenderName(player), action];
  });
  return { prepared, snap, motion, run, call, fits, coverage, pairs, blocks, jobs };
}

export function drawScoutCard(canvas, play, focus, assignments = scoutAssignments(play)) {
  const ctx = canvas.getContext("2d");
  const width = canvas.width;
  const height = canvas.height;
  const margin = 25;
  const state = gameSituation(play);
  const top = Math.min(30, state.front);
  const bottom = Math.max(-10, state.back);
  const point = ([x, y]) => [
    margin + (Math.max(FIELD.left, Math.min(FIELD.right, x)) - FIELD.left) * (width - 2 * margin) / (FIELD.right - FIELD.left),
    margin + (top - Math.max(bottom, Math.min(top, y))) * (height - 2 * margin) / (top - bottom)
  ];
  const X = x => point([x, 0])[0];
  const Y = y => point([0, y])[1];

  function path(points, color, opts = {}) {
    const plotted = points.map(point);
    if (plotted.length < 2) return;
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = opts.width || 2;
    ctx.setLineDash(opts.dash || []);
    ctx.beginPath();
    ctx.moveTo(...plotted[0]);
    for (const p of plotted.slice(1)) ctx.lineTo(...p);
    ctx.stroke();
    ctx.setLineDash([]);
    if (!opts.head) return;
    const [x, y] = plotted.at(-1);
    const previous = plotted.slice(0, -1).reverse().find(([a, b]) => Math.hypot(a - x, b - y) >= 5);
    if (!previous) return;
    const angle = Math.atan2(y - previous[1], x - previous[0]);
    ctx.beginPath();
    if (opts.head === "block") {
      ctx.moveTo(x - 6 * Math.sin(angle), y + 6 * Math.cos(angle));
      ctx.lineTo(x + 6 * Math.sin(angle), y - 6 * Math.cos(angle));
      ctx.stroke();
    } else {
      ctx.moveTo(x, y);
      ctx.lineTo(x - 10 * Math.cos(angle - .46), y - 10 * Math.sin(angle - .46));
      ctx.lineTo(x - 10 * Math.cos(angle + .46), y - 10 * Math.sin(angle + .46));
      ctx.fill();
    }
  }

  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, width, height);
  ctx.font = "600 15px system-ui, sans-serif";
  ctx.textAlign = "left";
  ctx.lineCap = ctx.lineJoin = "round";
  const leftHash = hashOffset("left", state.hashProfile);
  const rightHash = hashOffset("right", state.hashProfile);
  const start = Math.ceil(Math.max(0, state.ballOn + bottom));
  const end = Math.floor(Math.min(100, state.ballOn + top));
  for (let yard = start; yard <= end; yard++) {
    const y = yard - state.ballOn;
    if (yard % 5 === 0) {
      path([[FIELD.left, y], [FIELD.right, y]], yard === 0 || yard === 100 ? "#667b71" : ink.field);
      if (yard % 10 === 0 && yard > 0 && yard < 100) {
        ctx.fillStyle = ink.numbers;
        ctx.fillText(Math.min(yard, 100 - yard), margin + 3, Y(y) - 4);
      }
    } else {
      for (const hash of [leftHash, rightHash]) path([[hash - .22, y], [hash + .22, y]], ink.field, { width: 1.5 });
    }
  }
  for (const x of [FIELD.left, FIELD.right]) path([[x, bottom], [x, top]], ink.field);
  path([[FIELD.left, 0], [FIELD.right, 0]], "#6d8278", { dash: [8, 5] });
  if (state.toGo < state.goal - .05 && state.toGo < top) {
    path([[FIELD.left, state.toGo], [FIELD.right, state.toGo]], "#78827f", { dash: [3, 6], width: 1.3 });
  }
  const { prepared, snap, motion, run, call, fits, coverage, pairs } = assignments;
  const doubled = new Set(pairs.flatMap(pair => [pair.post.id, pair.helper.id]));

  for (const p of snap.offense) {
    if (focus === "defense") break;
    if (doubled.has(p.id)) continue;
    const block = p.kind === "block" || protectionJob(snap, p.id) === "block";
    const planned = block ? blockingPath(p, snap) : p.path;
    const route = block && !planned.length ? [blockingPoint(p, snap)] : planned;
    path([origin(p), ...route], ink.offense, { head: block ? "block" : true, width: 2.65 });
    if (!run && route.length && usesChipRelease(snap, p, call.screen)) {
      const target = chipTargetFor(snap, p);
      if (target) path([origin(p), origin(target)], "#826029", { head: "block", dash: [3, 4], width: 2 });
    }
  }
  if (focus !== "defense") {
    for (const { post, helper, down, backer } of pairs) {
      for (const blocker of [post, helper]) {
        const shoulder = down.x + (Math.sign(blocker.x - down.x) || 1) * .32;
        path([origin(blocker), [shoulder, down.y - .1]], ink.combo, { head: "block", width: 3.3 });
      }
      if (backer) path([[down.x, down.y + .65], origin(backer)], ink.combo, { head: true, dash: [5, 5], width: 2.45 });
    }
  }
  if (motion && focus !== "defense") {
    path([motion.from, motion.to], "#6e5e7c", { head: true, dash: [5, 5], width: 2.5 });
  }

  for (const p of snap.defense) {
    if (focus === "offense") break;
    const fitted = fits?.jobs.get(p.id);
    if (fitted) {
      if (fitted.role === "deep") continue;
      const back = fitted.role === "back" && snap.offense.find(receiver => receiver.id === fitted.target);
      path([origin(p), back ? origin(back) : fitLandmark(fitted)], ink.defense, { head: !back, dash: [6, 4], width: 2.3 });
    } else {
      const zone = coverage?.get(p.id)?.zone;
      const route = defensePath(zone ? { ...p, zone } : p, snap.offense, snap);
      path([origin(p), ...route], ink.defense, { head: true, dash: p.kind === "blitz" ? [] : [5, 4], width: 2.15 });
      if (!run && p.chuckTarget) {
        const target = chuckTargetFor(snap, p, receiver => protectionJob(snap, receiver.id) !== "block");
        if (target) path([origin(p), origin(target)], "#744d91", { dash: [3, 4], width: 2 });
      }
      if (!run && p.pressTechnique === "jam") {
        const target = pressTargetFor(snap, p);
        if (target && Math.hypot(p.x - target.x, p.y - target.y) < 2.25) {
          path([origin(p), origin(target)], "#a34f42", { width: 2.25 });
        }
      }
      if (p.kind === "man") {
        const target = snap.offense.find(receiver => receiver.id === p.target);
        if (target) path([route.at(-1) || origin(p), origin(target)], ink.defense, { dash: [4, 5], width: 1.45 });
      }
    }
  }

  const r = 14;
  for (const team of ["offense", "defense"]) {
    for (const p of prepared[team]) {
      const [x, y] = point(origin(p));
      ctx.fillStyle = "#fff";
      ctx.strokeStyle = ink[team];
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      if (team === "offense") ctx.arc(x, y, r, 0, Math.PI * 2);
      else ctx.rect(x - r, y - r, r * 2, r * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = ink[team];
      ctx.font = "700 15px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(p.label, x, y + .4, r * 1.67);
    }
  }
}
