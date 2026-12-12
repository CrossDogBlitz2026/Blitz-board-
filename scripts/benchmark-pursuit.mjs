// node --expose-gc scripts/benchmark-pursuit.mjs
import { readFileSync } from "node:fs";
import { simulate, STEP } from "../dist/simulation.js";
import { EXPERIMENTAL_PURSUIT_VERSION, PERIMETER_SUPPORT_RUN_FIT_VERSION } from "../dist/situation.js";

const file = new URL("../docs/examples/pursuit-motion-review.json", import.meta.url);
const reps = JSON.parse(readFileSync(file, "utf8")).script.reps.slice(1);
const versions = [PERIMETER_SUPPORT_RUN_FIT_VERSION, EXPERIMENTAL_PURSUIT_VERSION];
const samples = new Map(versions.map(version => [version, []]));
const heaps = [];
for (let trial = 0; trial < 36; trial++) {
  for (const runFitVersion of trial % 2 ? versions.toReversed() : versions) {
    let ticks = 0;
    const start = performance.now();
    for (let i = 0; i < 5; i++) {
      for (const { play, replay } of reps) {
        const film = simulate(play, { ...replay, recordFrames: false, runFitVersion });
        ticks += Math.round(film.duration / STEP);
      }
    }
    if (trial >= 6) samples.get(runFitVersion).push({ ticks, ms: performance.now() - start });
  }
  if (global.gc && trial % 6 === 5) {
    global.gc();
    heaps.push((process.memoryUsage().heapUsed / 1048576).toFixed(2));
  }
}
for (const [version, rows] of samples) {
  rows.sort((a, b) => a.ms - b.ms);
  const { ms, ticks } = rows[14];
  console.log("v%d · %d ticks · %s ms median · %s ms p95 · %s μs/tick",
    version, ticks, ms.toFixed(2), rows[28].ms.toFixed(2), (ms * 1000 / ticks).toFixed(2));
}
if (heaps.length) console.log("Post-GC heap MiB", heaps.join(", "));
