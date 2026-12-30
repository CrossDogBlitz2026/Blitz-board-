// One offline, already committed green dog against a flat release.
// The caller stops the drill at the throw, scramble, contact or dead ball.
import { pursuitLimits, stepPursuit } from "../dist/pursuit-motion.js";
import { FIELD } from "../dist/situation.js";

const point = p => Array.isArray(p) && p.length === 2 && Number.isFinite(p[0]) && Number.isFinite(p[1]) ? [...p] : null;

// A visible teammate in the flat path could be a second pickup. The
// protection contact radius is a drill assumption, not proof of contact.
// [] explicitly means a clear view. Omitted or malformed views are unknown.
function pickupInPath(rb, center, teammates) {
  if (!rb || !Array.isArray(teammates) || teammates.length > 10) return null;
  const side = Math.sign(rb[0] - center);
  let possible = false;
  for (const marker of teammates) {
    const other = point(marker);
    if (!other) return null;
    const dx = other[0] - rb[0];
    if (side * dx >= 0 && Math.hypot(dx, other[1] - rb[1]) <= 1.35) possible = true;
  }
  return possible;
}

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
    const back = point(sample?.rb);
    ring[tick % ring.length] = { tick, rb: back, qb: point(sample?.qb),
      pickup: pickupInPath(back, center, sample?.teammates),
      contact: typeof sample?.contact === "boolean" ? sample.contact : null };
    const seen = ring[(tick + 1) % ring.length];
    const rb = seen?.rb;
    let reason = "unknown";
    if (!peeled) {
      if (!rb || seen.contact !== false || seen.pickup === null) {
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
          if (seen.pickup) reason = "possible pickup";
          else {
            peeled = true;
            reason = "flat release";
          }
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
