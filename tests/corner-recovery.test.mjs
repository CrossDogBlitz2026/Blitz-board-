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

const trial = { ...base, recover:true };
for (const i of [2,6]) for (const seed of [0,27]) {
  const d = fixture(i,seed);
  test(`drive only after delivered restart · rep ${i+1} seed ${seed}`, () => {
    let worst = Infinity;
    for (const b of [24,30,36,42]) for (const turn of [0,6]) {
      const stop = longOut(d,b,turn);
      const held = d.track(stop,trial);
      assert.deepEqual(held,d.track(stop,base));
      for (const delay of [30,36,48]) {
        const s = longOut(d,b,turn,b+delay);
        const rows = d.track(s,trial), cue = b+delay+8;
        assert.deepEqual(rows.slice(0,cue),held.slice(0,cue));
        assert.ok(rows[cue].target[1] > held[cue].target[1]);
        assert.ok(rows.every(r => r.job==="Z" && Math.hypot(...r.velocity)<=d.speed+1e-8));
        const lead = margin(rows,s);
        assert.ok(Math.min(...lead)>=Math.min(...margin(d.track(s,base),s))-1e-9);
        if (i===6) assert.ok(lead.at(-1)>0);
        worst = Math.min(worst,...lead);
      }
    }
    assert.ok(worst<0 && worst>(i===2 ? -.89 : -.61));
  });
  test(`recovery leaves original run reads intact · rep ${i+1} seed ${seed}`, () => {
    for (const drill of [d,fixture(i+1,seed)]) {
      assert.deepEqual(drill.track(drill.samples,trial),drill.track(drill.samples,base));
    }
  });
}
