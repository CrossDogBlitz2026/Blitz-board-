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

for (const seed of [0,27]) {
  test(`out-and-up before and after confirmation · seed ${seed}`, () => {
    const d = fixture(6,seed);
    for (const b of [24,30,36,42]) for (const turn of [0,6]) {
      const early = outSamples(d,b,turn,b+30);
      assert.deepEqual(d.track(early,trial),d.track(early,base));
      const late = outSamples(d,b,turn,b+36);
      const rows = d.track(late,trial);
      const held = d.track(outSamples(d,b,turn),trial);
      assert.deepEqual(rows.slice(0,b+44),held.slice(0,b+44));
      if (b+44 < rows.length) assert.notDeepEqual(rows[b+44].target,held[b+44].target);
      const margin = track => Math.min(...track.map((r,t) => r.pos[1]-late[t].z[1]));
      assert.ok(margin(rows) >= margin(d.track(late,base)) - .32);
      if (b === 24 && turn) assert.ok(margin(rows) < 0);
    }
  });
  test(`preserve give, pull and cutback controls · seed ${seed}`, () => {
    for (const i of [2,3,6,7]) {
      const d = fixture(i,seed);
      assert.deepEqual(d.track(d.samples,trial),d.track(d.samples,base));
      if (i === 2 || i === 6) for (const pace of [6,8,9]) for (const cut of [false,true]) {
        assert.deepEqual(compareCorner(d,pace,cut,trial),compareCorner(d,pace,cut,base));
      }
    }
  });
}
