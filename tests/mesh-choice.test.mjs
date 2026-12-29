import assert from "node:assert/strict";
import test from "node:test";
import { meshLandmarks, readMesh, settlePosition } from "../dist/mesh-choice.js";
import { qbObservations } from "../dist/qb-observations.js";

const plan = meshLandmarks(0, [[-10,5],[16,5]]);
const ids = ["LE","DT","NT","RE","WILL","MIKE","NCB","LCB","RCB","FS","SS"];
const at = t => [1.5 + (t - 20) * .125,5];
const cue = (tick = 20, delay = 6) => ({ cueTick:tick, availableTick:tick + delay, pos:at(tick),
  defenders:ids.map((id,i) => ({ id, pos:[i,13], velocity:[0,0] })) });

function run(key, delay = 6) {
  const state = { ...plan };
  const sample = cue(20,delay);
  Object.assign(sample.defenders[6],key);
  for (let tick = 18; tick <= 20 + delay; tick++) {
    readMesh(state,tick,at(tick),at(tick-1),true,sample,delay);
    if (tick < 20 + delay) assert.equal(state.decision,undefined);
  }
  assert.equal(state.gateTick,20);
  assert.equal(state.decision.tick,20 + delay);
  return state.decision;
}

test("03,07,08,12,15 · delivery at 20 vs 26, physical crossing and single commitment", () => {
  assert.equal(run({},0).branch,"settle");
  const state = { ...plan };
  readMesh(state,20,at(20),at(19),false,cue(20,0),0);
  assert.equal(state.gateTick,undefined);
  const decision = run({});
  assert.equal(decision.branch,"settle");
  assert.deepEqual(decision.pos,[2.25,5]);
  state.decision = decision;
  for (let t = 27; t < 40; t++) {
    const next = cue(t-6);
    if (t%2) next.defenders[0].pos = plan.stop;
    assert.equal(readMesh(state,t,at(t),at(t-1),true,next),undefined);
    assert.equal(state.decision,decision);
  }
});

test("04–06,13–14 · inclusive pursuit limits and separate capsule occupancy", () => {
  const trail = (gap,depth,v) => run({pos:[1.5-gap,5+depth],velocity:[v,0]});
  const edge = trail(3,2,2);
  assert.deepEqual(edge.pursuit,["NCB"]);
  assert.deepEqual(edge.occupied,[]);
  assert.equal(edge.branch,"continue");
  for (const d of [trail(3.001,2,2),trail(3,2.001,2),trail(3,2,1.999)]) assert.equal(d.branch,"settle");
  assert.deepEqual(trail(0,0,4).pursuit,[]);
  assert.deepEqual(trail(1,1,3).occupied,["NCB"]);
  for (const pos of [[3,7.5],[7,5],[1.5,2.5]]) assert.equal(run({pos}).reason,"occupied corridor");
  assert.equal(run({pos:[3,7.501]}).branch,"settle");
});

test("11,38 · missing motion, invalid IDs and stale evidence stay unknown through the deadline", () => {
  for (const edit of [s=>s.defenders.pop(),s=>s.defenders[0].velocity=null,
    s=>s.defenders[1].id="LE",s=>s.defenders[2].pos=[NaN,1],s=>s.cueTick--]) {
    const state = { ...plan };
    for (let tick = 20; tick <= 32; tick++) {
      const sample = cue(tick-6);
      edit(sample);
      readMesh(state,tick,at(tick),at(tick-1),true,sample);
      if (tick < 32) assert.equal(state.decision,undefined);
    }
    assert.equal(state.decision.reason,"unknown at deadline");
    assert.equal(state.decision.branch,"continue");
    assert.equal(state.decision.evidence,null);
  }
});

test("16–18,38 · reject impossible stop, off-field gate, invalid movement and delay", () => {
  assert.equal(meshLandmarks(24,[[20,5],[34,5]]),null);
  assert.equal(meshLandmarks(0,[[0,4],[2,5]]),null);
  assert.equal(meshLandmarks(0,[[0,4],[NaN,5]]),null);
  assert.equal(readMesh({},20,at(20),at(19),true,cue()),undefined);
  assert.equal(readMesh({...plan},20,at(20),at(19),true,cue(),-1),undefined);
  for (const prior of [[4,5],[4.4,5.2],null]) {
    const choice = readMesh({...plan,gateTick:20},26,[4.4,5],prior,true,cue());
    assert.equal(choice.reason,"insufficient stopping room");
    assert.equal(choice.branch,"continue");
  }
  const d = run({});
  let pos = d.pos, speed = 7.5;
  for (let tick = 27; tick < 90; tick++) {
    const next = settlePosition(d,plan.stop,tick);
    const v = (next[0]-pos[0])*60;
    assert.ok(v >= 0 && v <= speed && (speed-v)*60 < 24.00001);
    assert.equal(next[1],5);
    speed = v;
    pos = next;
  }
  assert.deepEqual(pos,plan.stop);
  assert.equal(speed,0);
});

// A new opening at cue 20. Different private labels and samplers are poison
// controls. Feed only measured movement, never a branch flag, to the QB.
function paired(open, hidden, missingTick = null) {
  const obs = qbObservations(ids,6,["H"],{...plan,end:[16,5]});
  const state = {...plan}, frames = [], reads = [];
  const receiver = { player:{label:"H"}, privateBranch:hidden };
  const own = new Map([["H",receiver]]);
  const samplers = { get() { assert.fail("Adaptive future route requested"); } };
  for (let tick = 0; tick <= 54; tick++) {
    const defense = ids.map((id,i) => ({
      player:{id,kind:hidden ? "man":"zone",target:hidden ? "H":"Y"},
      pos:i===6 ? [3,tick < 20 || !open ? 7.49 : 7.51] : [i,13],
      future:() => assert.fail("Future defender queried")
    }));
    const d = state.decision;
    receiver.pos = d?.branch === "settle" ? settlePosition(d,plan.stop,tick) : at(tick);
    obs.capture(tick, defense, tick === missingTick ? null : own, samplers);
    const delivered = obs.meshCue(tick);
    readMesh(state,tick,receiver.pos,at(tick-1),true,delivered);
    obs.recognize(tick);
    const r = obs.delivered(tick).routes.H;
    if (r && !r.recognition) assert.equal(r.sample,null);
    frames.push({delivered,decision:state.decision?.branch});
    reads.push({pos:r?.pos,choice:r?.recognition?.branch,aim:r?.sample?.(tick/60+.5)});
  }
  assert.equal(obs.capacity,10);
  return {frames,reads};
}

test("09–10,21–23,40 · opening first arrives at 26, QB needs separate evidence at 34", () => {
  const a = paired(true,false), b = paired(false,false);
  assert.deepEqual(a,paired(true,true));
  assert.deepEqual(a.frames.slice(0,26),b.frames.slice(0,26));
  assert.equal(a.frames[26].decision,"settle");
  assert.equal(b.frames[26].decision,"continue");
  assert.deepEqual(a.reads.slice(0,33),b.reads.slice(0,33));
  assert.notDeepEqual(a.reads[33].pos,b.reads[33].pos);
  assert.equal(a.reads[33].choice,undefined);
  assert.equal(a.reads[34].choice,"settle");
  assert.deepEqual(a.reads[34].aim,plan.stop);
  assert.equal(b.reads[49].choice,undefined);
  assert.equal(b.reads[50].choice,"continue");
  assert.ok(Math.abs(b.reads[50].aim[0] - at(80)[0]) < 1e-9);
});

test("11, 21–23 · a lost braking sample delays QB recognition without changing H's choice", () => {
  const complete = paired(true, false);
  const interrupted = paired(true, false, 27);
  assert.deepEqual(interrupted.reads.slice(0, 33), complete.reads.slice(0, 33));
  assert.equal(interrupted.reads[33].pos, undefined);
  assert.equal(complete.reads[34].choice, "settle");
  for (let tick = 33; tick < 37; tick++) {
    assert.equal(interrupted.frames[tick].decision, "settle");
    assert.equal(interrupted.reads[tick].choice, undefined);
    assert.equal(interrupted.reads[tick].aim, undefined);
  }
  // Four consecutive positions from ticks 28–31 first arrive together at 37.
  assert.equal(interrupted.reads[37].choice, "settle");
  assert.deepEqual(interrupted.reads[37].aim, plan.stop);
});
