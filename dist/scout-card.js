import { FIELD, OFFENSIVE_CALLS, blockingPath, blockingPoint, defensePath, protectionJob } from "./simulation.js?rev=23";
import { gameSituation, hashOffset } from "./situation.js?rev=23";
import { alignCoverage, coveragePlan } from "./coverage.js?rev=23";
import { alignRunFront, checkMotionFront, fitLandmark, runFitPlan } from "./run-fits.js?rev=23";
import { buildMotion } from "./motion.js?rev=23";
import { alignPress, usesChipRelease, chipTargetFor, chuckTargetFor, pressTargetFor } from "./snap-contact.js?rev=23";

const ink = { offense: "#27473f", defense: "#365286", field: "#d5ddd8", numbers: "#62746c" };
const origin = player => [player.x, player.y];

export function drawScoutCard(canvas, play, focus) {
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
  const linedUp = { ...play, defense: alignRunFront({ ...play, defense: alignCoverage(play) }) };
  const prepared = { ...linedUp, defense: alignPress(linedUp) };
  const motion = checkMotionFront(prepared, buildMotion(prepared));
  const snap = motion ? { ...prepared, offense: motion.offense, defense: motion.defense } : prepared;
  const call = OFFENSIVE_CALLS[play.offenseCall];
  const run = call.run;
  const fits = run && runFitPlan(snap, { readID: run.read, prepared: true });
  const coverage = !run && coveragePlan(snap).jobs;

  for (const p of snap.offense) {
    if (focus === "defense") break;
    const block = p.kind === "block" || protectionJob(snap, p.id) === "block";
    const planned = block ? blockingPath(p, snap) : p.path;
    const route = block && !planned.length ? [blockingPoint(p, snap)] : planned;
    path([origin(p), ...route], ink.offense, { head: block ? "block" : true, width: 2.65 });
    if (!run && route.length && usesChipRelease(snap, p, call.screen)) {
      const target = chipTargetFor(snap, p);
      if (target) path([origin(p), origin(target)], "#826029", { head: "block", dash: [3, 4], width: 2 });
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
      const route = defensePath(zone ? { ...p, zone } : p, snap.offense);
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
