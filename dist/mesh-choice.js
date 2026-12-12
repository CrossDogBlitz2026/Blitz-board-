// Play v9 only. Distances are yards, times are 60 Hz ticks. These are
// synthetic coaching and movement assumptions for one right-going crosser.
import { FIELD } from "./situation.js?rev=88";

const point = p => Array.isArray(p) && p.length === 2 && Number.isFinite(p[0]) && Number.isFinite(p[1]);
const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const windowTicks = 12;
const maxBrake = 24;

export function meshLandmarks(center, route) {
  if (!Number.isFinite(center) || !Array.isArray(route) || route.length !== 2 || !point(route[0]) || !point(route[1])) return null;
  const [[x, y], [end, depth]] = route;
  const at = u => Object.freeze([u, y + (depth - y) * (u - x) / (end - x)]);
  const gate = at(center + 1.5), stop = at(center + 4.5);
  if (!(x < gate[0] && stop[0] < end) || ![gate, stop].every(p =>
    point(p) && p[0] > FIELD.left && p[0] < FIELD.right && p[1] >= 4 && p[1] <= 6)) return null;
  return Object.freeze({ gate, stop });
}

// The authorized corridor is the capsule around gate → stop, including both ends.
function offset(p, { gate, stop }) {
  const x = stop[0] - gate[0], y = stop[1] - gate[1];
  const t = Math.max(0, Math.min(1, ((p[0] - gate[0]) * x + (p[1] - gate[1]) * y) / (x*x + y*y)));
  return Math.hypot(p[0] - gate[0] - t*x, p[1] - gate[1] - t*y);
}

function braking(pos, previous, stop) {
  if (!point(previous)) return null;
  const dx = stop[0] - pos[0], dy = stop[1] - pos[1], remaining = Math.hypot(dx, dy);
  const vx = (pos[0] - previous[0]) * 60, vy = (pos[1] - previous[1]) * 60;
  const speed = Math.hypot(vx, vy);
  // Only brake on the existing straight segment. Never snap to a new heading.
  if (!(remaining > 0 && speed > 0 && vx > 0 && dx > 0) ||
      Math.abs(dx*vy - dy*vx) > 1e-7 || !Number.isFinite(speed)) return null;
  const rate = speed * speed / (2 * remaining);
  return rate > 0 && rate <= maxBrake ? { rate, speed, seconds: speed / rate } : null;
}

export function settlePosition(decision, stop, tick) {
  const { pos, tick: start, brake } = decision;
  const t = Math.min(1, Math.max(0, (tick - start) / (60 * brake.seconds)));
  // Constant braking from measured incoming velocity to rest at the landmark.
  return stop.map((v, i) => v - (v - pos[i]) * (1 - t) ** 2);
}

// Per-snap state. Only own motion, the crossing landmark and delivered
// geometry enter H's choice. No team call, route sampler or QB read.
export function readMesh(state, tick, pos, previous, crossed, cue, delay = 6) {
  if (!point(state?.gate) || !point(state.stop) || state.stop[0] <= state.gate[0] ||
      state.stop[0] >= FIELD.right || state.gate[0] <= FIELD.left ||
      state.decision || !point(pos) || !Number.isSafeInteger(tick) || tick < 0 || ![0, 6].includes(delay)) return;
  if (state.gateTick == null) {
    if (!crossed || pos[0] < state.gate[0] || offset(pos, state) > .01) return;
    state.gateTick = tick;
  }
  const known = cue && cue.cueTick >= state.gateTick && cue.cueTick === tick - delay &&
    cue.availableTick === tick && point(cue.pos) && Array.isArray(cue.defenders) && cue.defenders.length === 11 &&
    new Set(cue.defenders.map(d => d?.id)).size === 11 && cue.defenders.every(d =>
      typeof d?.id === "string" && d.id && point(d.pos) && point(d.velocity));
  if (!known && tick < state.gateTick + windowTicks) return;
  const pursuit = [], occupied = [];
  const evidence = known && tick <= state.gateTick + windowTicks ? cue : null;
  if (evidence) for (const d of evidence.defenders) {
    const behind = cue.pos[0] - d.pos[0];
    if (behind > 0 && behind <= 3 && Math.abs(cue.pos[1] - d.pos[1]) <= 2 && d.velocity[0] >= 2) pursuit.push(d.id);
    if (offset(d.pos, state) <= 2.5) occupied.push(d.id);
  }
  const brake = braking(pos, previous, state.stop);
  const reason = !evidence ? "unknown at deadline" : pursuit.length ? "trailing pursuit"
    : occupied.length ? "occupied corridor" : !brake ? "insufficient stopping room" : "clear and reachable";
  state.decision = { tick, pos: [...pos], evidence, pursuit, occupied, brake, reason,
    branch: evidence && !pursuit.length && !occupied.length && brake ? "settle" : "continue" };
  return state.decision;
}

// QB's independent inference. The four samples are consecutive delivered
// H positions. No read of H's decision, deadline, defender keys or braking plan.
export function recognizeMesh(plan, positions, cueTick, availableTick) {
  if (positions.length !== 4 || !positions.every(point)) return null;
  const [a,b,c,d] = positions;
  if (b[0] < plan.gate[0]) return null;
  const speeds = [distance(a,b)*60, distance(b,c)*60, distance(c,d)*60];
  const [u,v,w] = speeds;
  const slowing = u - v >= .08 && v - w >= .08;
  const stopped = distance(d, plan.stop) <= .05 && v <= .05 && w <= .05;
  const settle = offset(d, plan) <= .05 && (slowing || stopped);
  if (!settle && !(d[0] >= plan.stop[0] && d[0] > c[0] && w >= 2)) return null;
  return { branch: settle ? "settle" : "continue", cueTick, availableTick, speeds, pos: [...d] };
}
