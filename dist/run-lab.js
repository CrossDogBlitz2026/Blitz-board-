import { OFFENSIVE_CALLS, makeOffense, callFitsPersonnel } from "./simulation.js?rev=84";
import { playSucceeded } from "./situation.js?rev=84";
import { RUN_PACKAGES } from "./run-fits.js?rev=84";
import { callName } from "./call-library.js?rev=84";

const MENU = ["inside", "stretch", "duo", "power", "counter", "read", "qbPower", "buckSweep", "pistolLead"];

export function runLabCases(play, scope, alternate) {
  const current = OFFENSIVE_CALLS[play.offenseCall].type === "run";
  const compatible = MENU.filter(id => callFitsPersonnel(id, play.personnel));
  const calls = scope === "current" && current ? [play.offenseCall] : compatible;
  return calls.map(id => {
    const setup = id === play.offenseCall ? play : {
      ...play, offenseCall: id, offenseLabel: undefined, customOffense: false, motion: null, qbRead: "auto", qbProgression: undefined,
      runComboRule: undefined, runComboTag: undefined,
      offense: makeOffense(id, play.personnel, play.formation, play.hash, play.hashProfile)
    };
    const variant = RUN_PACKAGES[alternate];
    const { edgeProfile, ...base } = setup;
    const defense = setup.defense.map(({ runRole, runGap, ...player }) => player);
    return {
      call: id, name: callName(setup, "offense"), setup,
      alternative: { ...base, defense, runFront: variant.front, runEdge: variant.edge }
    };
  });
}

export function summarizeRuns(runs) {
  const result = { reps: 0, yards: 0, stuff: 0, explosive: 0, stops: 0, contacted: 0, contactYards: 0 };
  for (const { rep, setup } of runs) {
    const yards = rep.result.spotY ?? rep.result.yards;
    result.reps++;
    result.yards += yards;
    if (yards <= 0) result.stuff++;
    if (yards >= 10) result.explosive++;
    if (!playSucceeded(rep.result, setup)) result.stops++;
    if (rep.runFit?.contact) {
      result.contacted++;
      result.contactYards += rep.runFit.contact.depth;
    }
  }
  return result;
}
