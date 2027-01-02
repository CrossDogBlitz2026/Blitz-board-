import assert from "node:assert/strict";
import test from "node:test";
import { fixture } from "../scripts/corner-comparison.mjs";
import { longOut, outSamples } from "../scripts/corner-breaks.mjs";

const base = { patient:true, closeBreaks:true, boundary:true };
const margin = (rows,s) => rows.map((r,t) => r.pos[1]-s[t].z[1]);
for (const i of [2,6]) for (const seed of [0,27]) {
  const d = fixture(i,seed);
  test(`three-second vertical restart · rep ${i+1} seed ${seed}`, () => {
    let lost = 0, hidden = 0;
    for (const b of [24,30,36,42]) for (const turn of [0,6]) for (const delay of [30,36,48]) {
      const s = longOut(d,b,turn,b+delay);
      assert.equal(s.length,181);
      assert.deepEqual(s.slice(0,85),outSamples(d,b,turn,b+delay));
      const lead = margin(d.track(s,base),s);
      if (Math.min(...lead)<0) {
        lost++;
        if (Math.min(...lead.slice(0,85))>=0) hidden++;
      }
    }
    assert.equal(lost,i===2 ? 24 : seed ? 14 : 13);
    assert.equal(hidden,i===2 ? 12 : seed ? 7 : 6);
  });
}
