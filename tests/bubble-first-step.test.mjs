import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { importPractice, setupPracticeRep } from "../dist/practice.js";
import { simulate, STEP } from "../dist/simulation.js";

const file = new URL("../docs/examples/bubble-first-step.json", import.meta.url);
const script = importPractice(JSON.parse(readFileSync(file)));
assert.equal(script.reps.length, 8);

// Characterize the v6/v18 failure. Keep this historical trace when a
// corrected policy is added, and require equal first steps on that policy.
for (const [side, hash] of ["left", "right"].entries()) {
  for (const [look, call] of ["cover3", "overload"].entries()) {
    for (const seed of [0, 27]) test(`Bubble v6 early secondary split · ${hash} ${call} seed ${seed}`, () => {
      const i = side * 4 + look * 2;
      const pair = script.reps.slice(i, i + 2);
      const [give, bubble] = pair.map(rep => setupPracticeRep(script, rep));
      assert.equal(give.hashProfile, "hs");
      assert.equal(give.hash, hash);
      assert.equal(give.defenseCall, call);
      assert.equal(give.offenseCall, "tripsRInside");
      assert.deepEqual(bubble, { ...give, offenseCall: "tripsRBubbleRPO" });
      assert.deepEqual(pair[0].replay, pair[1].replay);
      const opts = { ...pair[0].replay, seed };
      const a = simulate(give, opts), b = simulate(bubble, opts);
      assert.equal(b.rpo.decision, look ? "pull" : "give");
      assert.equal(Math.round(b.rpo.time / STEP), 36);
      assert.deepEqual(a.frames[0].defense, b.frames[0].defense);
      for (let t = 0; t <= 17; t++) {
        assert.deepEqual(a.frames[t].offense, b.frames[t].offense);
        assert.deepEqual(a.frames[t].ball, b.frames[t].ball);
      }
      assert.notDeepEqual(a.frames[18].ball, b.frames[18].ball);
      const split = give.defense.filter((_, j) =>
        a.frames[1].defense[j].some((v, k) => v !== b.frames[1].defense[j][k]));
      assert.deepEqual(split.map(p => p.id).sort(), ["FS", "LCB", "NCB", "RCB", ...(look ? [] : ["SS"])]);
      const fs = give.defense.findIndex(p => p.id === "FS");
      assert.equal(a.frames[17].defense[fs][1], a.frames[0].defense[fs][1]);
      assert.ok(b.frames[17].defense[fs][1] > b.frames[0].defense[fs][1]);
    });
  }
}
