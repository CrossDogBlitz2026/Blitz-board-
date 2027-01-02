import test from "node:test";
import assert from "node:assert/strict";
import { fixture, compareCorner } from "../scripts/corner-comparison.mjs";
import { outSamples, separation } from "../scripts/corner-breaks.mjs";

const base = { patient:true, closeBreaks:true };
const trial = { ...base, boundary:true };
for (const i of [2,6]) for (const seed of [0,27]) {
  const d = fixture(i, seed);
  test(`boundary stop · rep ${i+1} seed ${seed}`, () => {
    for (const b of [24,30,36,42]) for (const turn of [0,6]) {
      const s = outSamples(d,b,turn);
      const old = d.track(s,base), next = d.track(s,trial);
      if (i === 2) {
        assert.deepEqual(next,old);
        continue;
      }
      const arrival = s.findIndex(p => p.z[0] === d.bounds.right - .5);
      assert.ok(arrival > b);
      const decision = arrival + 10 + 7;
      assert.deepEqual(next.slice(0,decision),old.slice(0,decision));
      assert.notDeepEqual(next[decision].target,old[decision].target);
      assert.ok(separation(next[84],s[84]) < separation(old[84],s[84]));
    }
  });
}
