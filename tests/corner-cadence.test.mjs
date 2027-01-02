import assert from "node:assert/strict";
import test from "node:test";
import { createPlay, simulate } from "../dist/simulation.js";
import { applyHash, OBSERVED_QB_PLAY_VERSION } from "../dist/situation.js";
import { longOut } from "../scripts/corner-breaks.mjs";
import { fixture } from "../scripts/corner-comparison.mjs";
import { grids, techniques } from "../scripts/corner-scans.mjs";
import { scheduledWindow } from "../scripts/corner-window.mjs";

// The full play supplies timing evidence only. Never copy a throw choice,
// assignment or route from this film into the isolated corner decision.
function stockTick(hash,seed,response) {
  const play = createPlay("stick","cover3");
  applyHash(play,hash,"hs");
  play.qbProgression = ["Z"];
  play.qbResponse = response;
  let first;
  simulate(play,{ seed, playVersion:OBSERVED_QB_PLAY_VERSION, onQBDecision:d=>{ first ??= d; } });
  assert.equal(first.current,"Z");
  assert.equal(first.hot,false);
  assert.ok(first.tick>=first.ready);
  return first.tick;
}

function choices(d,seed,response,tick,b,turn) {
  const s = longOut(d,b,turn,Infinity,210);
  return ["base","cushion","width"].map(name=>{
    const r = scheduledWindow(d,s,d.track(s,techniques[name]),seed,response);
    assert.equal(r.tick,tick);
    assert.equal(r.id,"Z");
    assert.equal(r.evidence.cueTick,tick-6);
    assert.equal(r.evidence.availableTick,tick);
    assert.ok(r.action==="advance" || r.action==="release");
    return r.action==="release";
  });
}

for (const [hash,i] of [["left",2],["right",6]]) {
  test(`normal strict first Z cadence · ${hash} HS hash`, () => {
    const hits = { quick:0, balanced:0 };
    for (const grid of Object.values(grids)) for (const seed of grid.seeds) {
      const d = fixture(i,seed);
      for (const response of Object.keys(hits)) {
        const tick = stockTick(hash,seed,response);
        for (const b of grid.breaks) for (const turn of grid.turns) {
          const [base,cushion,width] = choices(d,seed,response,tick,b,turn);
          assert.equal(base,cushion);
          assert.equal(base,width);
          if (base) hits[response]++;
        }
      }
    }
    assert.deepEqual(hits,{ quick:i===2 ? 7 : 0, balanced:0 });
  });
}

test("one-tick depth sweep catches windows missed by the coarse comparison", () => {
  const differences = [];
  for (const seed of [0,27]) {
    const d = fixture(2,seed);
    for (const response of ["quick","balanced"]) {
      const tick = stockTick("left",seed,response);
      for (let b=24; b<=60; b++) for (const turn of [0,6]) {
        const [base,cushion,width] = choices(d,seed,response,tick,b,turn);
        if (base!==cushion || base!==width) differences.push({seed,response,tick,b,turn,base,cushion,width});
      }
    }
  }
  assert.deepEqual(differences,[
    {seed:0,response:"quick",tick:68,b:40,turn:0,base:true,cushion:false,width:true},
    {seed:0,response:"balanced",tick:81,b:52,turn:6,base:true,cushion:false,width:false},
    {seed:27,response:"quick",tick:72,b:44,turn:0,base:true,cushion:false,width:false}
  ]);
});

test("unsupported cadence or truncated route cannot silently substitute a landmark", () => {
  const d = fixture(2,0);
  const s = longOut(d,30,0);
  assert.throws(()=>scheduledWindow(d,s,d.track(s,techniques.width),0,"quick"),RangeError);
  assert.throws(()=>scheduledWindow(d,longOut(d,30,0,Infinity,210),d.track(s,techniques.width),0,"unknown"),RangeError);
});
