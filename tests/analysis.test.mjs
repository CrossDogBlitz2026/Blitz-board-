import assert from "node:assert/strict";
import test from "node:test";
import { analyzeMatchups, analyzePlan } from "../dist/analysis.js";
import { testGamePlan } from "../dist/game-plan.js";
import { summarizeReps } from "../dist/rep-stats.js";
import { summarizeRuns } from "../dist/run-lab.js";
import { createPlay, simulate } from "../dist/simulation.js";

test("analysis batches keep the rep order, outcomes and metrics", async () => {
  const setups = [createPlay("verts", "cover3"), createPlay("power", "quarters")];
  const seeds = [17, 4, 12];
  const progress = [];
  const finished = [];
  const groups = await analyzeMatchups(setups, seeds, {
    onProgress: ({ done }) => progress.push(done),
    onGroup: index => finished.push(index)
  });
  assert.deepEqual(progress, [3, 6]);
  assert.deepEqual(finished, [0, 1]);
  for (const [index, setup] of setups.entries()) {
    const originals = seeds.map(seed => simulate(setup, { seed, recordFrames: false }));
    const sampled = groups[index];
    assert.deepEqual(sampled.map(rep => rep.result), originals.map(rep => rep.result));
    assert.deepEqual(summarizeReps(sampled), summarizeReps(originals));
    assert.deepEqual(summarizeRuns(sampled.map(rep => ({ rep, setup }))), summarizeRuns(originals.map(rep => ({ rep, setup }))));
  }
});

test("an interrupted comparison stops delivering rows and another can start", async () => {
  const controller = new AbortController();
  const setup = createPlay("flood", "palms");
  const received = [];
  const interrupted = await analyzeMatchups([setup, setup, setup], [1, 2, 3], {
    signal: controller.signal,
    onGroup(index) {
      received.push(index);
      controller.abort();
    }
  });
  assert.equal(interrupted, null);
  assert.deepEqual(received, [0]);
  const retry = await analyzeMatchups([setup], [3]);
  assert.deepEqual(retry[0][0].result, simulate(setup, { seed: 3 }).result);
});

test("game plan background analysis keeps the same reports and film seeds", async () => {
  const rows = [{
    look: { name: "Four Verticals", snaps: 4 },
    setup: { a: createPlay("verts", "cover3"), b: createPlay("verts", "quarters") }
  }];
  const progress = [];
  const report = await analyzePlan(rows, { onProgress: ({ done }) => progress.push(done) });
  const direct = await testGamePlan(rows, { running: () => true, onProgress() {} });
  assert.deepEqual(report, direct);
  assert.deepEqual(progress, [4, 8, 12]);
});
