import { readCallLibrary } from "./call-library.js?rev=27";
import { readGamePlans } from "./game-plan.js?rev=29";
import { readPracticeLibrary, validPracticePlay } from "./practice.js?rev=29";

const format = "blitz-board-backup";

export function serializePlaybookBackup(library) {
  return JSON.stringify({ format, version: 1, ...library });
}

export function mergePlaybookBackup(raw, current) {
  if (raw?.format !== format || raw.version !== 1 || ![raw.calls, raw.scripts, raw.plans].every(Array.isArray)) return null;
  const calls = readCallLibrary(raw.calls).filter(entry => validPracticePlay(entry.play));
  const scripts = readPracticeLibrary(raw.scripts);
  const plans = readGamePlans(raw.plans);
  if (calls.length !== raw.calls.length || scripts.length !== raw.scripts.length || plans.length !== raw.plans.length
      || plans.some((plan, index) => plan.looks.length !== raw.plans[index].looks.length)) return null;

  let added = 0;
  const merge = (saved, incoming) => {
    const ids = new Set(saved.map(item => item.id));
    const missing = [];
    for (const item of incoming) {
      if (ids.has(item.id)) continue;
      ids.add(item.id);
      missing.push(item);
    }
    added += missing.length;
    return [...saved, ...missing];
  };
  return { library: { calls: merge(current.calls, calls), scripts: merge(current.scripts, scripts),
    plans: merge(current.plans, plans) }, added };
}

export function restoreLibraryStorage(storage, updates) {
  const undo = [];
  try {
    for (const [key, value] of updates) {
      const previous = storage.getItem(key);
      storage.setItem(key, JSON.stringify(value));
      undo.push([key, previous]);
    }
    return true;
  } catch {
    for (const [key, previous] of undo.reverse()) {
      if (previous === null) storage.removeItem(key);
      else storage.setItem(key, previous);
    }
    return false;
  }
}
