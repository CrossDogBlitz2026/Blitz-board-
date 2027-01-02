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
