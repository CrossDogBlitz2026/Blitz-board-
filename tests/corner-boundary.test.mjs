import test from "node:test";
import assert from "node:assert/strict";
import { cornerWindow } from "../scripts/corner-window.mjs";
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

for (const seed of [0,27]) test(`delivered Z window · seed ${seed}`, () => {
  const d = fixture(6,seed);
  const s = outSamples(d,30);
  const old = d.track(s,base), next = d.track(s,trial);
  const change = next.findIndex((r,t) => r.pos[0] !== old[t].pos[0] || r.pos[1] !== old[t].pos[1]);
  assert.equal(change,68);
  const scan = (rows,t) => cornerWindow(d,s,rows,t);
  assert.deepEqual(scan(old,73),scan(next,73));
  const a = scan(old,84), b = scan(next,84);
  for (const read of [a,b]) {
    assert.deepEqual(read.permitted,["Z"]);
    assert.equal(read.cueTick,78);
    assert.equal(read.availableTick,84);
    assert.equal(read.action,"advance");
    assert.equal(read.window.lane,0);
  }
  if (!seed) return assert.deepEqual(b.window,a.window);
  assert.ok(b.window.separation < a.window.separation);
  assert.ok(b.window.expected < a.window.expected);
});
