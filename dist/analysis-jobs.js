import { readReplay } from "./practice.js?rev=88";
import { LOOK_REPS, testGamePlan } from "./game-plan.js?rev=88";
import { simulate } from "./simulation.js?rev=88";

function repSummary(setup, seed, replay) {
  const { result, pressure, pass, isRun, runFit, rush, scramble, rpo } = simulate(setup, { ...replay, seed, recordFrames: false });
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
  // Optional pinned model settings per setup. The batch always owns the seeds.
  const { replays } = request;
  if (replays !== undefined && (!Array.isArray(replays) || replays.length !== setups.length)) {
    throw new TypeError("Each analysis setup requires a replay.");
  }
  const total = setups.length * seeds.length;
  let done = 0;
  for (const [index, setup] of setups.entries()) {
    const replay = replays && readReplay(replays[index], setup);
    if (replays && !replay) throw new TypeError("Invalid analysis replay.");
    const reps = [];
    for (const seed of seeds) {
      if (!running()) return null;
      reps.push(repSummary(setup, seed, replay));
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
