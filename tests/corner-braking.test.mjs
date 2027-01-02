import test from "node:test";
import assert from "node:assert/strict";
import { fixture } from "../scripts/corner-comparison.mjs";
import { angledOut, longOut, separation } from "../scripts/corner-breaks.mjs";
import { cornerWindow } from "../scripts/corner-window.mjs";

const base = { patient:true, closeBreaks:true, boundary:true, recover:true, angle:true };
const brake = { ...base, brake:true };
const trial = { ...brake, cushion:true };

function* cases(i=2) {
  for (const seed of [0,27]) {
    const d = fixture(i,seed);
    for (const b of [24,30,36,42]) for (const turn of [0,6]) for (const wait of [30,36,48]) {
      yield { d,b,turn,t:b+wait };
    }
  }
}

function grade(rows,s,t) {
  const r = rows.slice(t);
  const width = r.map((p,j) => p.pos[0]-s[t+j].z[0]);
  const depth = r.map((p,j) => p.pos[1]-s[t+j].z[1]);
  return {
    loss:width.findIndex(x=>x>0), outside:width.filter(x=>x>0).length,
    reverse:r.findIndex(p=>p.velocity[0]<=0), overshoot:Math.max(...width),
    low:Math.min(...depth), finish:depth.at(-1)
  };
}

test("inside bend · separate first leverage loss from physical reversal", () => {
  const grades = Array.from(cases(),({d,b,turn,t}) => {
    const s = angledOut(d,b,turn,t,-2);
    return grade(d.track(s,base),s,t);
  });
  for (const [key,min,max] of [["loss",7,17],["reverse",20,26],["outside",44,77]]) {
    const values = grades.map(g=>g[key]);
    assert.deepEqual([Math.min(...values),Math.max(...values)],[min,max]);
  }
  assert.ok(grades.every(g=>g.finish<0));
});

test("shorter lateral lead alone limits overshoot but cannot recover depth", () => {
  for (const {d,b,turn,t} of cases()) {
    const s = angledOut(d,b,turn,t,-2);
    const g = grade(d.track(s,brake),s,t);
    assert.ok(g.loss>=9 && g.overshoot<1.04 && g.finish<0);
  }
});

test("wide out · cushion reduces time outside without reading the future turn", () => {
  let behind = 0;
  for (const {d,b,turn,t} of cases()) {
    const s = angledOut(d,b,turn,t,-2);
    const rows = d.track(s,trial);
    assert.deepEqual(rows.slice(0,t+8),d.track(longOut(d,b,turn),trial).slice(0,t+8));
    const g = grade(rows,s,t);
    assert.ok(g.low>-.5 && g.outside>0 && g.outside<=44 && g.overshoot<.9);
    assert.ok(rows.every(p=>p.job==="Z" && Math.hypot(...p.velocity)<=d.speed+1e-8));
    if (g.finish<0) behind++;
  }
  assert.equal(behind,12);
});

test("boundary, run support, vertical and widening controls", () => {
  for (const i of [2,6]) for (const {d,b,turn,t} of cases(i)) {
    for (const lateral of [-2,0,2]) {
      const s = angledOut(d,b,turn,t,lateral);
      const rows = d.track(s,trial);
      if (i===6) assert.deepEqual(rows,d.track(s,base));
      else if (lateral>=0) {
        const g = grade(rows,s,t);
        assert.ok(g.finish>=0);
        if (lateral>0) assert.equal(g.outside,0);
      }
    }
  }
  for (const i of [2,3,6,7]) for (const seed of [0,27]) {
    const d = fixture(i,seed);
    assert.deepEqual(d.track(d.samples,trial),d.track(d.samples,base));
  }
});

test("delivered strict scan · compare the underneath cost with a fixed double move", () => {
  let wider = 0;
  for (const {d,b,turn,t} of cases()) {
    for (const bend of [false,true]) {
      // Extend fixed own landmarks beyond every possible flight (108 + 98 ticks).
      const s = bend ? angledOut(d,b,turn,t,-2,210) : longOut(d,b,turn,Infinity,210);
      const a = d.track(s,base), z = d.track(s,trial);
      if (!bend && separation(z[t],s[t])>separation(a[t],s[t])) wider++;
      for (const rows of [a,z]) {
        const read = cornerWindow(d,s,rows,t+18);
        assert.equal(read.evidence.cueTick,t+12);
        assert.equal(read.action,bend ? "release" : "advance");
      }
    }
  }
  assert.equal(wider,48);
});
