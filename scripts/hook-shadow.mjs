// Offline comparison only. Inputs are own landmarks and observed coordinates.
// No play, opponent assignments, future tracks, RNG or live movement writes.
const point = p => Array.isArray(p) && p.length === 2 && Number.isFinite(p[0]) && Number.isFinite(p[1])
  ? [p[0], p[1]] : null;
const same = (a, b) => a && b && a[0] === b[0] && a[1] === b[1];

function snapshot(keys, tick) {
  return { tick, lg: point(keys?.lg), rg: point(keys?.rg), rb: point(keys?.rb),
    qb: point(keys?.qb), ball: point(keys?.ball) };
}

export function hookShadow(mike, landmarks, alignment, lag = 6) {
  if (mike?.id !== "MIKE" || mike.kind !== "zone" || mike.zone !== "hookRight"
    || mike.path?.length || (mike.runRole && mike.runRole !== "auto") || mike.runGap
    || landmarks?.role !== "gap") return null;
  const start = point([mike.x, mike.y]), fit = point(landmarks.fit), hook = point(landmarks.hook);
  if (!start || !fit || !hook || ![0, 6].includes(lag)) throw new RangeError("Invalid hook drill");
  const snap = snapshot(alignment, 0);
  const ring = new Array(lag + 1);
  let pullTick = null, pullSide = 0;
  let setTick = null, lastQB = null, upfieldSteps = 0;
  let last = 0, meshTick = null, previous = "read";

  return function observe(tick, keys, blocked = false) {
    if (!Number.isSafeInteger(tick) || tick <= last) throw new RangeError("Expected increasing tick");
    last = tick;
    ring[tick % ring.length] = snapshot(keys, tick);
    const sample = ring[(tick + 1) % ring.length];
    const seen = sample?.tick === tick - lag ? sample : null;
    function intent(job, reason, goal = start) {
      const result = { id: "MIKE", tick, observed: seen?.tick ?? null,
        available: seen ? seen.tick + lag : null, previous, job, reason, goal: goal?.slice() ?? null };
      previous = job;
      return result;
    }
    // The chain must restart after contact, lost possession, or a missing
    // observation. Only compare consecutive delivered QB marker positions.
    const prior = lastQB;
    lastQB = null;
    if (blocked) return intent("contact", "defer to block", null);
    if (!seen) return intent("read", "awaiting sample");
    const { lg, rg, rb, qb, ball } = seen;
    if (!rb || !qb) return intent("read", "missing backfield");
    // Require observed convergence before treating QB possession as retention.
    // Coincidence is a marker convention for synchronized film only.
    const separation = Math.hypot(rb[0] - qb[0], rb[1] - qb[1]);
    const converged = meshTick === seen.tick - 1;
    if (separation <= 2.5) meshTick = seen.tick;
    if (same(rb, qb)) return intent("read", "obscured mesh");
    if (same(ball, rb)) return intent("fit", "visible give", fit);
    if (same(ball, qb) && snap.qb) {
      const dx = prior ? Math.abs(qb[0] - prior.qb[0]) : 0;
      const dy = prior ? qb[1] - prior.qb[1] : 0;
      const uphill = prior?.tick === seen.tick - 1 && dy >= 3 / 60 && dy > dx;
      upfieldSteps = uphill ? Math.min(3, upfieldSteps + 1) : 0;
      lastQB = seen;
      // Provisional fit, not a declaration of a designed run or a chase.
      if (upfieldSteps === 3 && qb[1] >= -2.5 && qb[1] - snap.qb[1] >= 1) {
        return intent("fit", "QB carrying uphill toward line", fit);
      }
    }
    if (converged && same(ball, qb)) return intent("retain hook", "QB with ball after convergence", hook);

    if (!lg || !rg || !snap.lg || !snap.rg || !snap.rb) return intent("read", "missing key");
    // A retreat plus two guards setting in the pocket suggests a drop.
    // Confirm on consecutive delivered frames. A draw can show this too.
    if (!snap.qb) return intent("read", "missing QB alignment");
    const retreat = snap.qb[1] - qb[1];
    const lgSet = snap.lg[1] - lg[1], rgSet = snap.rg[1] - rg[1];
    // Once confirmed, a level pocket can sustain a drop. Never carry a
    // weaker cue across a missed sample, contact, or contrary possession.
    const holding = previous === "drop" && setTick === seen.tick - 1;
    const set = retreat >= 1 && Math.min(lgSet, rgSet) >= -.25 && lgSet + rgSet >= (holding ? 0 : .25);
    if (set) {
      const confirmed = setTick === seen.tick - 1;
      setTick = seen.tick;
      if (confirmed) return intent("drop", "QB retreat and sustained guard set", hook);
      return intent("read", "unconfirmed guard set");
    }
    const left = lg[0] - snap.lg[0], right = rg[0] - snap.rg[0];
    // Guard-first drill. Reuse runCue depth/width, narrowed to one guard
    // crossing inward behind a partner who has not also retreated.
    const fromLeft = lgSet > .50 && left >= .95;
    const fromRight = rgSet > .50 && right <= -.95;
    if (fromLeft || fromRight) {
      if (lgSet > .50 && rgSet > .50) return intent("read", "ambiguous guard depth");
      const side = fromLeft ? 1 : -1;
      const confirmed = pullSide === side && pullTick === seen.tick - 1;
      pullSide = side;
      pullTick = seen.tick;
      if (!confirmed) return intent("read", "unconfirmed pull");
      const back = (rb[0] - snap.rb[0]) * side;
      const reason = back <= -.5 ? "pull against back flow" : back >= .5 ? "pull with back flow" : "pull alone";
      return intent("shuffle", reason, [start[0] + side * .22, start[1]]);
    }
    // Same paired guard step threshold as runCue, never proof of a handoff.
    if (left * right > 0 && Math.abs(left + right) >= 1.18) {
      const back = rb[0] - snap.rb[0];
      if (Math.abs(back) >= .5) {
        if (left * back < 0) return intent("read", "conflicting flow");
        return intent("shuffle", "guards and back agree", [start[0] + Math.sign(back) * .22, start[1]]);
      }
    }
    return intent("read", "inconclusive keys");
  };
}
