// Synthetic marker feeds for the offline Z drill. Never pass the route
// selector to the defender. Preserve space for a boundary catch.
import { FIELD } from "../dist/situation.js";
import { STEP } from "../dist/simulation.js";

export function breakSamples(drill, route, breakTick = 30, restart = Infinity) {
  const moves = { go: [0, 8], stop: [0, 0], slant: [-6, 5], out: [6, 0] };
  if (!Object.hasOwn(moves, route)) throw new RangeError("Unknown break");
  const [x, y] = drill.samples[0].z;
  const [vx, vy] = moves[route];
  return drill.samples.map(({ qb }, t) => {
    const after = Math.max(0, Math.min(t, restart) - breakTick);
    const width = Math.min(FIELD.right - .5, x + after * vx * STEP);
    const depth = y + ((t - after) * 8 + after * vy) * STEP;
    return { qb, ball: qb, z: [width, depth] };
  });
}

export function separation(row, sample) {
  return Math.hypot(row.pos[0] - sample.z[0], row.pos[1] - sample.z[1]);
}

// Blend the velocity over six ticks for a rounded out. A restart can only
// change samples after its nominated tick. Use the original hard cut at zero.
export function outSamples(drill, breakTick, turn = 0, restart = Infinity) {
  const samples = breakSamples(drill, "out", breakTick, restart);
  if (!turn) return samples;
  let [x, y] = samples[breakTick].z;
  for (let t = breakTick + 1; t < samples.length; t++) {
    const fraction = t > restart ? 0 : Math.min(1, (t - breakTick) / turn);
    x = Math.min(FIELD.right - .5, x + 6 * fraction * STEP);
    y += 8 * (1 - fraction) * STEP;
    samples[t].z = [x, y];
  }
  return samples;
}

// Extend the synthetic route through three seconds. Keep the QB holding
// the ball at his last sampled position after the original drill ends.
export function longOut(drill, breakTick, turn, restart = Infinity, end = 180) {
  if (end !== 180 && end !== 210) throw new RangeError("Unsupported drill horizon");
  const samples = Array.from({ length:end+1 }, (_,t) => drill.samples[t] ?? drill.samples.at(-1));
  return outSamples({ samples },breakTick,turn,restart);
}

// Bend back inside or widen after the out at the same 8 yd/s total speed.
// At the sideline continue vertically instead of crossing the catch buffer.
export function angledOut(drill, b, turn, restart, lateral, end = 180) {
  const s = longOut(drill,b,turn,restart,end);
  if (![0,-2,2].includes(lateral) || !Number.isInteger(restart) || restart <= b || restart >= s.length)
    throw new RangeError("Invalid restart");
  if (!lateral) return s;
  for (let t = restart+1; t < s.length; t++) {
    const [x,y] = s[t-1].z;
    const dx = Math.min(FIELD.right-.5-x,lateral*STEP);
    s[t].z = [x+dx,y+Math.sqrt((8*STEP)**2-dx**2)];
  }
  return s;
}
