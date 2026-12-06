import { performance } from "node:perf_hooks";
import { createPlay, simulate } from "../dist/simulation.js";

const cases = [
  ["Gun Doubles Mesh Rail vs Cover 1 Press", createPlay("doublesMeshRail", "under34Press")],
  ["Gun Wing Split Zone vs Sam Fire Zone", createPlay("wingLSplitZone", "under34SamFire")],
  ["I Formation Wide Zone vs 4–3 Under", createPlay("iRightLeadWide", "under43Sky")]
];

function sample(label, task) {
  for (let warmup = 0; warmup < 8; warmup++) task(warmup);
  const elapsed = [];
  for (let trial = 1; trial <= 40; trial++) {
    const start = performance.now();
    task(trial);
    elapsed.push(performance.now() - start);
  }
  elapsed.sort((a, b) => a - b);
  const percentile = share => Number(elapsed[Math.ceil(elapsed.length * share) - 1].toFixed(2));
  return { case: label, "median ms": percentile(.5), "p95 ms": percentile(.95) };
}

console.log("Node " + process.version + " on " + process.platform + "/" + process.arch);
console.table([
  ...cases.map(([label, setup]) => sample(label, seed => simulate(setup, { seed }))),
  sample("32 unrendered reps, three matchups", seed => {
    for (let index = 0; index < 32; index++) {
      simulate(cases[index % cases.length][1], { seed: seed * 32 + index, recordFrames: false });
    }
  })
]);
