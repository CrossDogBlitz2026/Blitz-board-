// One offline, already committed green dog against a flat release.
// The caller stops the drill at the throw, scramble, contact or dead ball.
import { pursuitLimits, stepPursuit } from "../dist/pursuit-motion.js";
import { FIELD } from "../dist/situation.js";

const point = p => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite) ? [...p] : null;

export function greenDogShadow({ center, pos, velocity, rushTarget, speed, ownGoal, goal, lag = 6 }) {
  if (![0, 6].includes(lag) || !point(rushTarget) || !point(pos) || !point(velocity) ||
      ![center, speed, ownGoal, goal].every(Number.isFinite) || speed <= 0 || ownGoal >= goal) {
    throw new RangeError("Invalid recovery drill");
  }
  const limits = pursuitLimits(speed);
  const bounds = { left: FIELD.left, right: FIELD.right, back: ownGoal - 9.9, front: goal + 9.9 };
  const ring = new Array(lag + 1);
  let last = 0, prior = null, origin = null, steps = 0, peeled = false;
  let location = [...pos], motion = [...velocity], target = [...rushTarget];
  return function observe(tick, sample) {
    if (!Number.isSafeInteger(tick) || tick <= 0 || (last !== 0 && tick !== last + 1)) {
      throw new RangeError("Supply every tick, including unknown samples");
    }
    last = tick;
    ring[tick % ring.length] = { tick, rb: point(sample?.rb), qb: point(sample?.qb),
      contact: typeof sample?.contact === "boolean" ? sample.contact : null };
    const seen = ring[(tick + 1) % ring.length];
    const rb = seen?.rb;
    let reason = "unknown";
    if (!peeled) {
      if (!rb || seen.contact !== false) {
        prior = origin = null;
        steps = 0;
        if (seen?.contact) reason = "pickup";
      } else {
        const outward = prior && Math.abs(rb[0] - center) - Math.abs(prior[0] - center);
        if (outward >= 2 / 60 && outward > Math.abs(rb[1] - prior[1])) {
          steps = Math.min(2, steps + 1);
        } else {
          origin = rb;
          steps = 0;
        }
        prior = rb;
        reason = "unconfirmed";
        if (steps >= 2 && Math.abs(rb[0] - center) - Math.abs(origin[0] - center) >= .25) {
          peeled = true;
          reason = "flat release";
        }
      }
    } else reason = rb ? "carry" : "unknown";

    // Use only delivered coordinates. Losing sight cannot restart the rush.
    if (peeled && rb) target = [rb[0] + Math.sign(center - rb[0]) * .42, rb[1] + .72];
    if (!peeled && seen?.qb) target = seen.qb;
    const move = stepPursuit({ pos: location, velocity: motion, goal: target, limits, bounds, dt: 1 / 60 });
    location = move.pos;
    motion = move.velocity;
    return { tick, observed: seen?.tick ?? null, job: peeled ? "peel" : "rush", reason,
      target: [...target], pos: [...location], velocity: [...motion], limit: move.limit };
  };
}
