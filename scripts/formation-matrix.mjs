import assert from "node:assert/strict";
import { DEFENSIVE_CALLS, OFFENSIVE_CALLS, createPlay, simulate } from "../dist/simulation.js";
import { validPracticePlay } from "../dist/practice.js";
import { alignRunFront, runFitSettings } from "../dist/run-fits.js";
import { applyHash, formationIssue } from "../dist/situation.js";

const offense = Object.entries(OFFENSIVE_CALLS).filter(([, call]) => call.formation);
const defense = Object.entries(DEFENSIVE_CALLS).filter(([, call]) => call.install);
let checked = 0;
for (const [offIndex, [offenseID]] of offense.entries()) {
  for (const [defIndex, [defenseID, call]] of defense.entries()) {
    const setup = createPlay(offenseID, defenseID);
    const label = offenseID + " / " + defenseID;
    if (offIndex % 3) applyHash(setup, offIndex % 2 ? "left" : "right", defIndex % 2 ? "hs" : "nfl");
    assert.equal(formationIssue(setup.offense), "", label);
    assert.ok(validPracticePlay(setup), label + " has an invalid practice schema");
    assert.equal(runFitSettings(setup).front, call.runFront, label);
    assert.ok(alignRunFront(setup).every(player => Number.isFinite(player.x) && Number.isFinite(player.y)), label);
    const rep = simulate(setup, { seed: (offIndex + 100) * 21803 + defIndex, recordFrames: false });
    assert.ok(Number.isFinite(rep.result.yards) && Number.isFinite(rep.result.spotY), label + " has an invalid result");
    checked++;
  }
}
console.log(checked + " formation matchups validated across " + offense.length + " offensive and " + defense.length + " defensive calls.");
