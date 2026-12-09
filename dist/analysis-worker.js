import { executeAnalysis } from "./analysis-jobs.js?rev=74";

self.onmessage = async ({ data }) => {
  try {
    const value = await executeAnalysis(data, {
      running: () => true,
      onProgress: progress => self.postMessage({ type: "progress", progress }),
      onGroup: (index, reps) => self.postMessage({ type: "group", index, reps })
    });
    self.postMessage({ type: "complete", value });
  } catch (error) {
    self.postMessage({ type: "failed", message: error.message });
  }
};
