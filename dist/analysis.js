const NO_WORKER = Symbol("worker unavailable");

function inWorker(request, { signal, onProgress, onGroup }) {
  let worker;
  try {
    worker = new Worker(new URL("./analysis-worker.js?rev=88", import.meta.url), { type: "module" });
  } catch {
    return Promise.resolve(NO_WORKER);
  }
  return new Promise((resolve, reject) => {
    let finished = false;
    function finish(callback, value) {
      if (finished) return;
      finished = true;
      signal?.removeEventListener("abort", abort);
      worker.terminate();
      callback(value);
    }
    const abort = () => finish(resolve, null);
    const unavailable = event => {
      event?.preventDefault();
      finish(resolve, NO_WORKER);
    };
    worker.addEventListener("error", unavailable);
    worker.addEventListener("messageerror", unavailable);
    worker.addEventListener("message", ({ data }) => {
      if (finished) return;
      try {
        if (data.type === "failed") finish(reject, new Error(data.message));
        else if (data.type === "complete") finish(resolve, data.value);
        else if (data.type === "progress") onProgress(data.progress);
        else if (data.type === "group") onGroup(data.index, data.reps);
      } catch (error) {
        finish(reject, error);
      }
    });
    if (signal?.aborted) return abort();
    signal?.addEventListener("abort", abort, { once: true });
    try {
      worker.postMessage(request);
    } catch {
      unavailable();
    }
  });
}

async function run(request, { signal, onProgress, onGroup = () => {} } = {}) {
  if (signal?.aborted) return null;
  let displayed = 0;
  const progress = value => {
    if (signal?.aborted || value.done <= displayed) return;
    displayed = value.done;
    onProgress?.(value);
  };
  const result = await inWorker(request, { signal, onProgress: progress, onGroup });
  if (result !== NO_WORKER) return result;
  if (signal?.aborted) return null;
  const { executeAnalysis } = await import("./analysis-jobs.js?rev=88");
  let slice = 0;
  return executeAnalysis(request, {
    running: () => !signal?.aborted, onProgress: progress, onGroup,
    yieldToUI() {
      if (performance.now() - slice < 12) return;
      return new Promise(resolve => setTimeout(() => {
        slice = performance.now();
        resolve();
      }, 0));
    }
  });
}

export async function analyzeMatchups(setups, seeds, options = {}) {
  const groups = [];
  const complete = await run({ kind: "reps", setups, seeds }, {
    ...options,
    onGroup(index, reps) {
      if (groups[index]) return;
      groups[index] = reps;
      options.onGroup?.(index, reps);
    }
  });
  return complete ? groups : null;
}

export function analyzePlan(rows, options) {
  return run({ kind: "plan", rows }, options);
}
