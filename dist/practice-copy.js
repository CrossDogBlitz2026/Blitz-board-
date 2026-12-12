import { bookMatchup, callName, callNameKey } from "./call-library.js?rev=87";
import { defensePackageID } from "./defense-personnel.js?rev=26";
import { changePracticeRep, setupPracticeRep } from "./practice.js?rev=87";
import { stockDefense } from "./simulation.js?rev=87";

export function practiceCopyPeriods(script) {
  const periods = new Map();
  for (const rep of script.reps) {
    const name = rep.details?.period;
    if (!rep.play || !name) continue;
    const key = callNameKey(name);
    if (!periods.has(key)) periods.set(key, name);
  }
  return [...periods];
}

function defenseKey(play) {
  const { defense, defenseCall, defenseLabel, runFront, runEdge, customDefense } = play;
  const snapshot = [defenseCall, defensePackageID(play), runFront, runEdge, Boolean(customDefense), defenseLabel, defense, play.edgeProfile];
  return JSON.stringify(snapshot, (_, item) => item && typeof item === "object" && !Array.isArray(item)
    ? Object.fromEntries(Object.keys(item).sort().map(key => [key, item[key]])) : item);
}

export function planPracticeDefense(script, choice, period = "") {
  let changes = 0;
  let releasedPins = 0;
  if (!choice) return { reps: script.reps, changes, releasedPins };
  const periodKey = callNameKey(period);
  const reps = script.reps.map(rep => {
    if (!rep.play || periodKey && callNameKey(rep.details?.period) !== periodKey) return rep;
    const setup = setupPracticeRep(script, rep);
    const play = choice.entry ? bookMatchup(setup, choice.entry) : stockDefense(setup, choice.id, { resetFront: true });
    if (defenseKey(play) === defenseKey(setup)) return rep;
    changes++;
    if (rep.replay) releasedPins++;
    const edits = { play };
    if (rep.details?.opponent) edits.details = { ...rep.details, opponent: callName(play, "defense").trim().slice(0, 70) };
    return changePracticeRep(rep, edits);
  });
  return { reps, changes, releasedPins };
}
