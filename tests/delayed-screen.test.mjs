import test from "node:test";
import assert from "node:assert/strict";
import { createPlay, simulate, STEP } from "../dist/simulation.js";
import { applyHash } from "../dist/situation.js";

for (const hash of ["left", "right"]) for (const seed of [0, 27]) {
  test(`HS ${hash} seed ${seed}: no early Cover 1 pursuit on middle screen`, () => {
    const screen = createPlay("middleScreen", "cover1");
    applyHash(screen, hash, "hs");
    const rb = screen.offense.findIndex(p => p.id === "RB");
    const will = screen.defense.findIndex(p => p.id === "WILL");
    assert.equal(screen.defense[will].target, "RB");
    // Ordinary dropback with matched QB and downfield routes. Hold the
    // back in place as a route runner so his blocking status stays equal.
    const pass = structuredClone(screen);
    pass.offenseCall = "mesh";
    for (const p of pass.offense) if (p.kind === "block" || p.id === "RB") p.path = [];
    const held = structuredClone(screen);
    held.offense[rb].path = [];
    const run = play => simulate(play, { seed, coverageVersion: 18, blockingVersion: 8,
      runFitVersion: 11, playVersion: 6 });
    const drop = run(pass);
    const live = run(screen);
    const stationary = run(held);
    for (const film of [live, stationary]) {
      assert.equal(Math.round(film.events.find(e => e.lineAction === "screen").time / STEP), 34);
      for (const frame of film.frames.slice(1, 35))
        assert.ok(frame.matches.some(([id, target]) => id === "WILL" && target === "RB"));
    }
    assert.ok(!drop.events.some(e => e.lineAction === "screen"));
    assert.deepEqual(live.frames.slice(0, 19), drop.frames.slice(0, 19));
    const first = live.frames[19];
    assert.notDeepEqual(first.offense[rb], drop.frames[19].offense[rb]);
    assert.notEqual(first.defense[will][0], drop.frames[19].defense[will][0]);
    assert.equal(first.defense[will][1], drop.frames[19].defense[will][1]);
    // Without that step, even the interior rush stays identical until release.
    assert.deepEqual(stationary.frames.slice(0, 34), drop.frames.slice(0, 34));
    const guard = screen.offense.findIndex(p => p.id === "LG");
    assert.notDeepEqual(stationary.frames[34].offense[guard], drop.frames[34].offense[guard]);
    assert.deepEqual(stationary.frames[34].defense[will], drop.frames[34].defense[will]);
  });
}
