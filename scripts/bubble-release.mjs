// Offline RCB drill only. The caller supplies visible markers, never the film,
// opponent call, planned route, actual run flag or future carrier.
import { insideLeverage } from "../dist/man-coverage.js";
import { manDelay } from "../dist/man-profile.js";
import { pursuitPoint } from "../dist/run-fits.js";
import { advancingBack, closeToQB, movingWithBack } from "./bubble-post-shadow.mjs";
import { leadPoint } from "./bubble-outside.mjs";

const point = p => Array.isArray(p) && p.length === 2 && Number.isFinite(p[0])
  && Number.isFinite(p[1]) ? [...p] : null;

// Optional off-man technique. Keep the initial cushion until actual release
// movement arrives. Close inside on a settled receiver without leaving him.
function patientTarget(now, prior, center, lag, home, current) {
  if (!prior) return [...home];
  if (!now || !prior.z) return [...current];
  const [x, y] = now;
  const dx = x - prior.z[0], dy = y - prior.z[1];
  const inside = Math.max(-1, Math.min(1, center - x));
  if (dx === 0 && dy === 0) return [x + inside, y + 2];
  const target = [x + inside + (dx * inside > 0 ? dx * lag : 0), y + dy * lag + .65];
  if (dy > 0) target[1] = Math.max(home[1], target[1] + dy * lag);
  return target;
}

export function cornerRelease(player, center, bounds, {
  lead = false, hold = false, patient = false, closeBreaks = false, boundary = false,
  recover = false, angle = false, brake = false, cushion = false, trackWidth = false, traceBack = false, traceAttention = false
} = {}) {
  if (player?.id !== "RCB" || player.kind !== "man" || player.target !== "Z"
      || player.path?.length !== 0 || player.pressTechnique || player.fixedAlignment
      || player.runGap || (player.runRole && player.runRole !== "auto")
      || !Number.isFinite(center)) return null;
  const home = [player.x, player.y];
  const lag = manDelay(player, 1 / 60);
  const history = new Array(lag + 2);
  let releasedAt = null, last = -1, stopped = 0, outside = false, rising = false, wide = false;
  return (tick, markers, defender) => {
    if (!Number.isSafeInteger(tick) || tick !== last + 1) throw new RangeError("Expected consecutive ticks");
    last = tick;
    history[tick % history.length] = { z: point(markers?.z), qb: point(markers?.qb),
      ball: point(markers?.ball), rb: point(markers?.rb) };
    const observed = Math.max(0, tick - lag);
    const now = history[observed % history.length];
    const prior = history[(observed - 1) % history.length];
    if (!hold && releasedAt === null && advancingBack(now, prior)) releasedAt = tick;
    const reading = { tick, observed, releasedAt };
    if (traceBack) reading.watchBack = movingWithBack(now,prior);
    if (traceAttention) {
      // Only delivered samples can contradict a tentative read.
      const complete = r => r?.ball && r.rb && r.qb;
      reading.attention = releasedAt !== null ? "released"
        : !complete(now) || !complete(prior) ? "unknown"
        : movingWithBack(now,prior) ? "watch"
        : closeToQB(now) || closeToQB(prior) ? "close" : "reset";
    }
    if (releasedAt === null) {
      const target = patient ? patientTarget(now.z, prior, center, lag, home, defender.pos)
        : now.z && insideLeverage(...now.z, center);
      if (patient && closeBreaks) {
        const before = prior?.z;
        const lateral = now.z && before && now.z[1] === before[1];
        stopped = lateral && now.z[0] === before[0] ? Math.min(3 * lag, stopped + 1) : 0;
        const outward = lateral && (now.z[0] - before[0]) * (now.z[0] - center) > 0;
        const room = now.z && Math.min(bounds.right - now.z[0], now.z[0] - bounds.left);
        // Remember space at the last outward step, before any restart.
        if (outward) wide = angle && room > 1;
        const dx = now.z && before ? now.z[0] - before[0] : null;
        const dy = dx === null ? 0 : now.z[1] - before[1];
        rising = recover && (outside || rising) && dy > 0 && (wide || dx === 0);
        if (rising && wide && dx !== 0) {
          // Keep the patient inside offset and lateral lead on an inward bend.
          // Splitting the extra depth lead protects inside leverage.
          const inward = dx * (now.z[0] - center) < 0;
          if (!inward) target[0] = insideLeverage(...now.z, center)[0];
          target[1] += dy * lag * (inward ? .5 : 1);
        } else if (rising) {
          if (room > 1) target[0] = insideLeverage(...now.z, center)[0];
          target[1] += dy * lag;
        }
        if (!stopped) outside = outward;
        if (boundary && outside && stopped >= 10 && room <= 1) {
          target[0] = insideLeverage(...now.z, center)[0];
          target[1] = now.z[1] + 1.85;
        } else if (stopped && target[1] >= home[1]) {
          // Narrow the inside offset only when the stop keeps snap depth.
          const close = stopped / (3 * lag);
          const tight = insideLeverage(...now.z, center);
          target[0] += (tight[0] - target[0]) * close;
        } else if (outward) {
          // On the field side, trade some out-route closure for room to redirect.
          // Neither control alters the athlete’s physical braking limit.
          const protect = brake && wide && (now.z[0] - center) * (center - (bounds.left + bounds.right) / 2) < 0;
          // The alternate trial aims just inside delivered width, without
          // guessing how far Z will keep running toward the sideline.
          const follow = protect && trackWidth;
          const projected = follow ? now.z[0] : now.z[0] + dx * lag * (protect ? .5 : 1);
          const x = Math.max(bounds.left, Math.min(bounds.right, projected));
          target[0] = insideLeverage(x, now.z[1], center)[0];
          const depth = protect && cushion ? 2.5 : 1.5;
          target[1] = now.z[1] + (follow ? 2.15 : depth);
        }
      }
      return { ...reading, job: "Z", target: target ?? [...defender.pos] };
    }
    if (!prior?.rb || !now.rb) return { ...reading, job: "unknown", target: [...defender.pos] };
    const velocity = now.rb.map((v, k) => (v - prior.rb[k]) * 60);
    // Extrapolate only measured displacement across the delivery lag.
    const pos = now.rb.map((v, k) => v + velocity[k] * lag / 60);
    const target = (lead ? leadPoint : pursuitPoint)(defender, { pos, velocity }, bounds);
    return { ...reading, job: "pursue", target };
  };
}
