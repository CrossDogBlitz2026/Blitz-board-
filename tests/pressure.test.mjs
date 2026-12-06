import assert from "node:assert/strict";
import test from "node:test";
import { createPlay, simulate } from "../dist/simulation.js";
import { setDefensePackage } from "../dist/defense-personnel.js";
import { summarizeReps } from "../dist/rep-stats.js";

test("the mugged front shows the same six for four-man and five-man pressures", () => {
  for (const personnel of ["nickel", "even43", "odd34"]) {
    const run = defense => {
      const play = createPlay("verts", defense);
      setDefensePackage(play, personnel);
      return simulate(play, { seed: 9 });
    };
    const sim = run("mugBuzz");
    const fire = run("mugFire");
    assert.deepEqual(sim.frames[0].defense, fire.frames[0].defense);
    assert.deepEqual(sim.rush, { shown: 6, sent: 4, added: 0 });
    assert.deepEqual(fire.rush, { shown: 6, sent: 5, added: 0 });
    assert.ok(sim.events.some(event => event.text === "6 near the line · 4 called rushers."));
  }
});

test("green dog adds a late rusher only when the covered back stays in protection", () => {
  const play = createPlay("verts", "greenDogOne");
  for (const [protection, expected] of [["five", 0], ["back", 1], ["check", 0]]) {
    play.protection = protection;
    const rep = simulate(play, { seed: 9 });
    assert.equal(rep.rush.added, expected);
    assert.equal(rep.rush.sent, 4 + expected);
    const trigger = rep.events.find(event => event.technique === "green-dog");
    if (expected) {
      assert.ok(trigger && trigger.time > .60 && trigger.links.some(([id, target]) => id === "WILL" && target === "RB"));
      assert.ok(rep.frames[0].matches.some(([id, target]) => id === "WILL" && target === "RB"));
      assert.ok(rep.frames.some(frame => !frame.matches.some(([id, target]) => id === "WILL" && target === "RB")));
    } else assert.equal(trigger, undefined);
  }
});

test("pressure splits count the actual rushers and stop tracking pressure when a scramble begins", () => {
  const rep = (sent, time, scramble, isRun = false) => ({
    result: { code: isRun ? "run" : "throwaway", yards: 0 },
    rush: { shown: 6, sent, added: Number(sent === 5) },
    pressure: time ? { time } : null, scramble, isRun
  });
  const stats = summarizeReps([rep(4, 2.5), rep(4, 2.6, { start: 2.3 }), rep(5, 2.55), rep(5, 0), rep(4, 0, null, true)]);
  assert.equal(stats.dropbacks, 4);
  assert.equal(stats.pressures, 2);
  assert.equal(stats.quickPressures, 1);
  assert.equal(stats.fourDropbacks, 2);
  assert.equal(stats.blitzDropbacks, 2);
  assert.equal(stats.fourPressures, 1);
  assert.equal(stats.blitzPressures, 1);
  assert.equal(stats.sent, 18);
});
