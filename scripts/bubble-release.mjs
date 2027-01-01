// Offline RCB drill only. The caller supplies visible markers, never the film,
// opponent call, planned route, actual run flag or future carrier.
import { insideLeverage } from "../dist/man-coverage.js";
import { manDelay } from "../dist/man-profile.js";
import { pursuitPoint } from "../dist/run-fits.js";
import { advancingBack } from "./bubble-post-shadow.mjs";
import { leadPoint } from "./bubble-outside.mjs";

const point = p => Array.isArray(p) && p.length === 2 && Number.isFinite(p[0])
  && Number.isFinite(p[1]) ? [...p] : null;

export function cornerRelease(player, center, bounds, { lead = false, hold = false } = {}) {
  if (player?.id !== "RCB" || player.kind !== "man" || player.target !== "Z"
      || player.path?.length !== 0 || player.pressTechnique || player.fixedAlignment
      || player.runGap || (player.runRole && player.runRole !== "auto")
      || !Number.isFinite(center)) return null;
  const lag = manDelay(player, 1 / 60);
  const history = new Array(lag + 2);
  let releasedAt = null, last = -1;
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
    if (releasedAt === null) {
      const target = now.z && insideLeverage(...now.z, center);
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
