import assert from "node:assert/strict";
import test from "node:test";
import { qbObservations } from "../dist/qb-observations.js";
import { choosePass } from "../dist/quarterback.js";
import { observedPocket, strictPlan } from "../dist/strict-progression.js";
import { STEP } from "../dist/simulation.js";

const ids = ["LE","NT","DT","RE","WILL","MIKE","NCB","LCB","RCB","FS","SS"];
const zero = () => 0;
const look = () => ids.map((id, i) => ({
  player: { id }, pos: [15 + i, i >= 9 ? 13 : 4], velocity: [0, 0]
}));
const origin = [0, -5];
const call = { type: "pass", group: "quick" };
const play = { offenseCall: "stick", protection: "five", down: 1, toGo: 10, goal: 70, ownGoal: -30, qbResponse: "balanced" };

// A short stationary landmark isolates the lane. No receiver beyond the
// current read or the authorized hot is allowed to sample his route.
function fixture({ delay = 6, ready = .47, order = ["Y", "H"], legacy = false } = {}) {
  const state = strictPlan(play, call, { order, ready }, STEP);
  const off = new Map(order.map(id => [id, { player: { id, label:id }, pos: id === "RB" ? [5, 0] : [0, 5] }]));
  const snapped = new Map(order.map(id => [id, id === "H" ? () => assert.fail("Unauthorized read") : () => off.get(id).pos]));
  const ring = qbObservations(ids, delay, order);
  const log = [];
  const context = { qbPlan: { strict: state }, off, snapped, variation: zero, roll: zero, events: [],
    quarterback: { pos: origin }, play: { ...play }, onQBDecision: d => log.push(d) };
  function capture(t, d) { ring.capture(t, d, off, snapped); }
  function scan(t, defense) {
    if (legacy) return choosePass(context, defense, t * STEP, observedPocket(origin, defense, "balanced"));
    const pocket = ring.pocket(t, origin, "balanced");
    context.qbView = () => ring.delivered(t);
    state.evidence = { ...pocket, tick: t };
    return choosePass(context, null, t * STEP, pocket);
  }
  return { off, snapped, ring, log, capture, scan, context };
}

test("08 · reproduce v7 blocked flag bypass in both lane and perceived pressure", () => {
  for (const blocked of [null, { until: 3 }]) {
    const d = look(), q = fixture({ legacy: true });
    d[0].pos = [0,1];
    d[0].blocked = blocked;
    q.scan(60, d);
    assert.deepEqual([q.log[0].action, q.log[0].window.lane], blocked ? ["throw",0] : ["advance",1]);
    d[0].pos = [0,-2];
    d[0].velocity = [0,-2];
    assert.equal(observedPocket(origin,d,"balanced").hot, !blocked);
  }
});

test("01, 05–08 · private jobs, ratings, expiry, engagement and supplied velocity are absent from v8", () => {
  const a = fixture(), b = fixture();
  a.context.play.defenseCall = "cover1";
  b.context.play.defenseCall = "zero";
  for (let t = 0; t <= 32; t++) {
    const d = look();
    d[0].pos = [0,1];
    d[1].pos = [0, -1.8 - t / 60];
    a.capture(t, d);
    for (const p of d) {
      Object.assign(p.player, { kind: "man", target:"RB", delay: 3 });
      for (const key of ["blocked","greenDog","matched","speed","coverage","nextThreat","velocity","rush","path"])
        Object.defineProperty(p, key, { get() { assert.fail("Private field " + key); } });
    }
    b.capture(t, d.reverse());
    assert.deepEqual(a.ring.delivered(t).defenders, b.ring.delivered(t).defenders);
    assert.deepEqual(a.ring.pocket(t, origin), b.ring.pocket(t, origin));
  }
  a.scan(32);
  b.scan(32);
  assert.deepEqual(a.log, b.log);
  assert.equal(a.log[0].action, "advance");
  assert.ok(a.log[0].hot);
});

test("02–04, 23 · geometry can rotate at 20, availability at 26, no identification of a call", () => {
  for (const [y, expected] of [[7,"one-high"],[9,"ambiguous"],[12,"two-high"],[15,"three-high"]]) {
    const d = look(), a = qbObservations(ids), b = qbObservations(ids);
    for (let t = 0; t <= 26; t++) {
      a.capture(t,d);
      const changed = structuredClone(d);
      if (t >= 20) changed[y === 15 ? 4 : 9].pos[1] = y;
      b.capture(t, changed);
      if (t < 26) assert.deepEqual(a.delivered(t), b.delivered(t));
    }
    assert.equal(b.delivered(26).shell, expected);
    assert.equal(b.delivered(26).cueTick, 20);
    assert.equal(b.delivered(26).availableTick, 26);
    assert.ok(!("defenseCall" in b.delivered(26)));
  }
  const d = look(), a = qbObservations(ids);
  for (const p of d) p.pos[1] = 4;
  a.capture(0,d);
  assert.equal(a.delivered(0).shell, "zero-high");
});

test("09, 16–17 · only own available sampler is used, protection and delayed release are respected", () => {
  for (const status of ["ready","isBlocking","routeHeldUntil"]) {
    const q = fixture(), d = look(), y = q.off.get("Y");
    const times = [];
    q.snapped.set("Y", time => { times.push(time); return [0,5]; });
    if (status !== "ready") y[status] = status === "isBlocking" ? true : 1;
    for (let t = 0; t <= 29; t++) {
      if (t === 24) {
        q.snapped.set("Y", () => assert.fail("Undelivered route replacement"));
        y.isBlocking = false;
        y.routeHeldUntil = 0;
      }
      q.capture(t,d);
    }
    q.scan(29);
    assert.deepEqual(q.log[0].permitted, ["Y"]);
    assert.equal(q.log[0].action, status === "ready" ? "throw" : "advance");
    if (status === "ready") assert.ok(times.length && times.every(t => t > 29 * STEP));
    else assert.equal(times.length, 0);
  }
});

test("10–11, 22, 40 · a closing or opening lane changes the first eligible decision, independent of receiver space", () => {
  for (const entering of [true,false]) {
    const a = fixture(), b = fixture();
    for (let t = 0; t <= 29; t++) {
      const d = look();
      d[0].pos = [entering ? .90 : .78,1];
      a.capture(t,d);
      if (t >= 20) d[0].pos[0] = entering ? .78 : .90;
      b.capture(t,d);
      if (t < 26) assert.deepEqual(a.ring.delivered(t).defenders, b.ring.delivered(t).defenders);
      if (t === 26) assert.notDeepEqual(a.ring.delivered(t).defenders, b.ring.delivered(t).defenders);
      a.scan(t);
      b.scan(t);
      if (t < 29) assert.deepEqual(a.log,b.log);
    }
    const [clear,closed] = entering ? [a.log[0],b.log[0]] : [b.log[0],a.log[0]];
    assert.deepEqual([clear.tick,clear.action,closed.tick,closed.reason], [29,"throw",29,"Throwing lane closed"]);
    assert.ok(closed.window.separation > 3 && closed.window.lane >= .47);
    assert.equal(closed.window.obstruction,"LE");
    assert.equal(clear.availableTick,29);
  }
});

test("12–13, 15, 20 · closing rather than rush label triggers RB at scan 32 or 36", () => {
  for (const delay of [0,6]) {
    const a = fixture({delay,ready:1,order:["Y","RB"]}), b = fixture({delay,ready:1,order:["Y","RB"]});
    for (let t = 0; t <= 36; t++) {
      const d = look();
      d[0].player.kind = "blitz";
      d[0].pos = [0,-1 + Math.max(0,t - 29) * .05];
      a.capture(t,d);
      d[0].pos[1] = -1 - Math.max(0,t - 29) * .05;
      b.capture(t,d);
      if (t < 30 + delay) assert.deepEqual(a.ring.delivered(t).defenders,b.ring.delivered(t).defenders);
      a.scan(t);
      b.scan(t);
    }
    assert.deepEqual(a.log, []);
    assert.equal(b.log[0].id, "RB");
    assert.equal(b.log[0].override, true);
    assert.deepEqual([b.log[0].pressureTick,b.log[0].pressureAvailable,b.log[0].tick],[30,30+delay,delay ? 36 : 32]);
  }
});

test("18–19, 21, 38–39 · missing cue holds through scan, recovers once, bounded and detached", () => {
  const q = fixture(), d = look();
  for (const delay of [-1,1,NaN,Infinity,"6",7]) assert.throws(() => qbObservations(ids,delay), TypeError);
  assert.throws(() => qbObservations(ids.map(() => "M")), TypeError);
  assert.throws(() => qbObservations(ids,6,["Y","Y"]), TypeError);
  assert.equal(q.ring.capacity,8);
  for (let t = 0; t < 500; t++) {
    d[0].pos[0] = 15 + t / 100;
    q.capture(t,t === 23 ? d.slice(1) : d);
    const sample = q.ring.delivered(t);
    if (t === 0) assert.equal(sample.defenders[0].velocity,null);
    if (t === 29) {
      assert.equal(sample,null);
      assert.ok(q.ring.pocket(t,origin).unknown);
    } else {
      const le = sample.defenders.find(p => p.id === "LE");
      assert.equal(le.pos[0], 15 + Math.max(0,t-6) / 100);
      if (t === 30) assert.equal(le.velocity,null);
      if (t > 30) assert.ok(Math.abs(le.velocity[0] - .6) < 1e-9);
    }
    q.scan(t);
    q.scan(t);
  }
  assert.deepEqual(q.log.map(d => [d.tick,d.action]), [[29,"hold"],[36,"throw"],[36,"release"]]);
  assert.equal(q.ring.delivered(100),null);
  assert.equal(q.ring.delivered(500),null);
  const old = q.ring.delivered(499);
  assert.throws(() => { old.defenders[0].pos[0] = 0; },TypeError);
  assert.equal(q.log[0].phase,"unknown");
});
