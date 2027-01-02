// Offline Trips Right drill. No world flags, route samplers or movement writes.
import { zoneAnchor, zoneTechnique } from "../dist/defense-book.js";
import { FIELD } from "../dist/situation.js";

const point = p => Array.isArray(p) && p.length === 2 && Number.isFinite(p[0]) && Number.isFinite(p[1])
  ? [p[0], p[1]] : null;
const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const lane = FIELD.right / 3;
const inside = x => Math.max(-lane, Math.min(lane, x));

function seam(now, prior) {
  if (!now || !prior) return null;
  const [x, y] = now;
  const vx = (x - prior[0]) * 60, vy = (y - prior[1]) * 60;
  return Math.abs(x) <= lane && vy > Math.max(2.4, Math.abs(vx) * .72)
    && y >= -.95 && y + Math.min(3.1, vy * .33) >= 4.35;
}

// The ball and back moving together can also describe a completed screen.
// Treat this as evidence only. No route, assignment or contact input.
export const closeToQB = r => distance(r.rb,r.qb) < 1.5;

function nearBack(r) {
  return r.rb && r.qb && r.ball && !closeToQB(r) && distance(r.ball, r.rb) <= .25;
}

export function movingWithBack(now, prior) {
  return Boolean(now && prior && nearBack(now) && nearBack(prior)
    && now.rb[1] > prior.rb[1] && now.ball[1] > prior.ball[1]);
}

// Preserve the existing, stricter two-sample release condition.
export function advancingBack(now, prior) {
  return movingWithBack(now, prior) && prior.rb[1] > 0 && prior.ball[1] > 0
    && now.rb[1] > 0 && now.ball[1] > 0;
}

export function bubblePostShadow(fs, delay = 6) {
  if (fs?.id !== "FS" || !Number.isFinite(fs.y) || fs.kind !== "zone" || fs.zone !== "deep" || zoneTechnique(fs) !== "cap"
      || fs.path?.length !== 0 || fs.matchRule && fs.matchRule !== "call"
      || fs.runRole && fs.runRole !== "auto" || fs.runGap || fs.fixedAlignment) return null;
  if (![0, 6].includes(delay)) throw new RangeError("Unsupported observation delay");
  const depth = fs.y;
  const post = [...zoneAnchor(fs)];
  const ring = new Array(delay + 2);
  let last = -1;
  return (tick, keys) => {
    if (!Number.isSafeInteger(tick) || tick <= last) throw new RangeError("Expected increasing tick");
    last = tick;
    ring[tick % ring.length] = { tick, h: point(keys?.h), y: point(keys?.y), ball: point(keys?.ball),
      rb: point(keys?.rb), qb: point(keys?.qb) };
    const at = t => {
      const row = ring[t % ring.length];
      return row?.tick === t ? row : null;
    };
    const now = at(tick - delay), prior = at(tick - delay - 1);
    const intent = (reason, goal = post) => ({ tick, observed: now?.tick ?? null,
      assignment: "deep", reason, goal: [...goal] });
    if (!now || !prior) return intent("await consecutive samples");
    if (advancingBack(now, prior))
      return intent("deep support behind back", [inside(now.rb[0]), depth]);

    const h = seam(now.h, prior.h), y = seam(now.y, prior.y);
    // A split is a landmark, not proof that either vertical is covered.
    if (h && y) return intent("split H and Y", [(now.h[0] + now.y[0]) / 2, post[1]]);
    if (h) return intent("cap H", [now.h[0], post[1]]);
    if (y) return intent("cap Y", [now.y[0], post[1]]);
    return intent(h === null || y === null ? "unknown release" : "protect post");
  };
}
