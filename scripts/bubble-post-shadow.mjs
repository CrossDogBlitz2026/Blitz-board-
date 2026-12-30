// Offline Trips Right drill. No world flags, route samplers or movement writes.
import { zoneAnchor, zoneTechnique } from "../dist/defense-book.js";
import { FIELD } from "../dist/situation.js";

const point = p => Array.isArray(p) && p.length === 2 && Number.isFinite(p[0]) && Number.isFinite(p[1])
  ? [p[0], p[1]] : null;
const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const lane = FIELD.right / 3;
const inside = x => Math.max(-lane, Math.min(lane, x));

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
    ring[tick % ring.length] = { tick, h: point(keys?.h), ball: point(keys?.ball),
      rb: point(keys?.rb), qb: point(keys?.qb) };
    const at = t => {
      const row = ring[t % ring.length];
      return row?.tick === t ? row : null;
    };
    const now = at(tick - delay), prior = at(tick - delay - 1);
    const intent = (reason, goal = post) => ({ tick, observed: now?.tick ?? null,
      assignment: "deep", reason, goal: [...goal] });
    if (!now || !prior) return intent("await consecutive samples");
    // Two moving samples clear of the mesh. Never use the animated split alone.
    const withBack = r => r.rb && r.qb && r.ball && distance(r.rb, r.qb) >= 1.5
      && distance(r.ball, r.rb) <= .25;
    if (withBack(now) && withBack(prior) && now.rb[1] > prior.rb[1])
      return intent("deep support behind back", [inside(now.rb[0]), depth]);
    if (!now.h || !prior.h) return intent("unknown release");
    const [x, y] = now.h;
    const vx = (x - prior.h[0]) * 60, vy = (y - prior.h[1]) * 60;
    if (Math.abs(x) <= lane && vy > Math.max(2.4, Math.abs(vx) * .72)
        && y >= -.95 && y + Math.min(3.1, vy * .33) >= 4.35)
      return intent("cap H", [x, post[1]]);
    return intent("protect post");
  };
}
