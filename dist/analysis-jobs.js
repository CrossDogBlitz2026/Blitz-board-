import { LOOK_REPS, testGamePlan } from "./game-plan.js?rev=60";
import { simulate } from "./simulation.js?rev=60";

function repSummary(setup, seed) {
  const { result, pressure, pass, isRun, runFit, rush, scramble, rpo } = simulate(setup, { seed, recordFrames: false });
  return {
    result, pressure, isRun, rush, scramble: scramble && { start: scramble.start },
    pass: pass && { start: pass.start, expected: pass.expected, hot: pass.hot },
    ...(rpo ? { rpoDecision: rpo.decision } : {}),
    runFit: runFit?.contact ? { contact: { depth: runFit.contact.depth } } : null
  };
}

export async function executeAnalysis(request, { running, onProgress, onGroup, yieldToUI }) {
  if (request.kind === "plan") {
    return testGamePlan(request.rows, {
      running, yieldToUI,
      onProgress: (index, count) => onProgress({
        index, count, done: index * LOOK_REPS + count, total: request.rows.length * LOOK_REPS
      })
    });
  }
  const { setups, seeds } = request;
  const total = setups.length * seeds.length;
  let done = 0;
  for (const [index, setup] of setups.entries()) {
    const reps = [];
    for (const seed of seeds) {
      if (!running()) return null;
      reps.push(repSummary(setup, seed));
      done++;
      if (reps.length === seeds.length || done % 8 === 0) onProgress({ index, done, total });
      const wait = yieldToUI?.();
      if (wait) await wait;
    }
    if (!running()) return null;
    onGroup(index, reps);
  }
  return true;
}
