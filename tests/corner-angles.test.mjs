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
