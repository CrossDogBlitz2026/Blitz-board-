import test from "node:test";
import assert from "node:assert/strict";
import { fixture } from "../scripts/corner-comparison.mjs";
import { angledOut, longOut } from "../scripts/corner-breaks.mjs";

const base = { patient:true, closeBreaks:true, boundary:true, recover:true };
const leads = (rows,s) => rows.map((r,t) => r.pos[1]-s[t].z[1]);

for (const i of [2,6]) for (const lateral of i===2 ? [-2,2] : [-2]) {
  test(`angled restart · rep ${i+1} lateral ${lateral}`, () => {
    let behind = 0;
    for (const seed of [0,27]) {
      const d = fixture(i,seed);
      for (const b of [24,30,36,42]) for (const turn of [0,6]) for (const wait of [30,36,48]) {
        const restart = b+wait;
        const s = angledOut(d,b,turn,restart,lateral);
        const straight = longOut(d,b,turn,restart);
        assert.deepEqual(s.slice(0,restart+1),straight.slice(0,restart+1));
        for (let t=restart+1; t<s.length; t++) {
          const [dx,dy] = s[t].z.map((v,k) => v-s[t-1].z[k]);
          assert.ok(Math.abs(60*Math.hypot(dx,dy)-8)<1e-9);
          assert.ok(s[t].z[0]<=d.bounds.right-.5);
        }
        const old = leads(d.track(s,base),s);
        if (old.at(-1)<0) behind++;
      }
    }
    assert.equal(behind,i===6 ? 7 : lateral<0 ? 48 : 22);
  });
}

const trial = { ...base, angle:true };
for (const seed of [0,27]) for (const i of [2,6]) {
  test(`wide leverage and boundary controls · rep ${i+1} seed ${seed}`, () => {
    const d = fixture(i,seed);
    for (const rep of [d,fixture(i+1,seed)]) {
      assert.deepEqual(rep.track(rep.samples,trial),rep.track(rep.samples,base));
    }
    let trailing = 0;
    for (const b of [24,30,36,42]) for (const turn of [0,6]) {
      const held = longOut(d,b,turn);
      assert.deepEqual(d.track(held,trial),d.track(held,base));
      for (const wait of [30,36,48]) {
        const restart = b+wait, cue = restart+8;
        const straight = longOut(d,b,turn,restart);
        const control = d.track(straight,base);
        assert.deepEqual(d.track(straight,trial),control);
        for (const lateral of i===2 ? [-2,2] : [-2]) {
          const s = angledOut(d,b,turn,restart,lateral);
          const rows = d.track(s,trial), old = d.track(s,base);
          assert.deepEqual(rows.slice(0,cue),control.slice(0,cue));
          if (i===6) {
            assert.deepEqual(rows,old);
            continue;
          }
          assert.notDeepEqual(rows[cue].target,old[cue].target);
          assert.ok(rows.every(r => r.job==="Z" && Math.hypot(...r.velocity)<=d.speed+1e-8));
          assert.ok(rows.at(-1).pos[0]<s.at(-1).z[0]);
          const lead = leads(rows,s);
          assert.ok(Math.min(...lead)>=Math.min(...leads(old,s)));
          if (lateral>0) assert.ok(rows.every((r,t) => t<restart || r.pos[0]<=s[t].z[0]));
          if (lateral>0 && lead.at(-1)<0) trailing++;
        }
      }
    }
    if (i===2) assert.ok(trailing<=4);
  });
}
