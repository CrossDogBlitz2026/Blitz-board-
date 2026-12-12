import assert from "node:assert/strict";
import test from "node:test";
import { choosePass } from "../dist/quarterback.js";
import { observedPocket, scanStrict, strictPlan } from "../dist/strict-progression.js";
import { STEP } from "../dist/simulation.js";

const play = { offenseCall: "stick", protection: "five", down: 1, toGo: 10, goal: 70, qbResponse: "balanced" };
const call = { type: "pass", group: "quick" };
const state = (order = ["Y", "H", "RB"], overrides = {}) =>
  strictPlan({ ...play, ...overrides }, call, { order, ready: 1 }, STEP);
const open = { expected: .72, separation: 3, lane: .1, depth: 6, isHot: true, canConvert: true };
const closed = { ...open, expected: .25, separation: .4 };
const hot = { hot: true, closing: true, range: 2, key: "MIKE" };
const zero = () => 0;
function scan(plan, tick, windows, pressure = {}, requests = []) {
  return scanStrict(plan, tick, pressure, id => {
    requests.push(id);
    return windows[id];
  }, zero);
}

test("2–4, 7, 21–22 · reject once, wait for the next scan, never return or commit twice", () => {
  const plan = state();
  const requests = [];
  const first = { Y: closed, H: open };
  const look = (t, windows = first) => scan(plan, t, windows, {}, requests);
  assert.equal(look(59), null);
  assert.deepEqual(requests, []);
  const decision = look(66);
  assert.equal(decision.action, "advance");
  assert.equal(decision.nextLook, 81);
  assert.equal(look(66), null);
  assert.equal(plan.index, 1);
  const changed = { Y: open, H: open };
  for (let tick = 67; tick < 87; tick++) assert.equal(look(tick, changed), null);
  assert.deepEqual(requests, ["Y"]);
  const commit = look(87, changed);
  assert.equal(commit.id, "H");
  assert.equal(commit.commitTick, 87);
  assert.equal(look(87), null);
  assert.equal(look(100), null);
  assert.deepEqual(requests, ["Y", "H"]);
});

test("5–6, 8, 40 · ties follow order, hidden alternatives are untouched, observed changes matter", () => {
  const hidden = { Y: open, get H() { assert.fail("Unattended read"); } };
  const a = scan(state(), 60, hidden);
  assert.deepEqual(a, scan(state(), 60, { Y: open, H: closed }));
  assert.deepEqual(a, scan(state(), 60, { Y: open, H: open }));
  assert.equal(a.id, "Y");
  assert.equal(scan(state(["H", "Y"]), 60, { Y: open, H: open }).id, "H");
  const b = scan(state(), 60, { Y: closed, H: open });
  assert.equal(b.action, "advance");
  assert.equal(a.action, "throw");
  assert.equal(a.cueTick, b.cueTick);
});

test("9 · identical geometry with hidden defender jobs and a forbidden future receiver sampler", () => {
  const choose = (kind, guarded = false) => {
    const defender = { pos: [5, 4], velocity: [-1, 0], speed: 7, matched: kind === "man" ? "Y" : null,
      player: { id: "MIKE", kind, target: kind === "man" ? "Y" : "RB" } };
    const qbPlan = { order: ["Y", "H"], strict: state(["Y", "H"]) };
    const context = {
      play, qbPlan, variation: zero, roll: zero, events: [], quarterback: { pos: [0, -5] },
      off: new Map([["Y", { player: { id: "Y", label: "Y" }, pos: [0, 5] }], ["H", {}]]),
      snapped: new Map([["Y", () => [0, 7]], ["H", () => assert.fail("Future read sampled")]])
    };
    if (guarded) for (const key of ["coverage", "matched", "greenDog", "speed"]) {
      Object.defineProperty(defender, key, { get() { assert.fail("Read hidden " + key); } });
    }
    if (guarded) for (const key of ["kind", "target"]) {
      Object.defineProperty(defender.player, key, { get() { assert.fail("Read hidden " + key); } });
    }
    const pocket = observedPocket(context.quarterback.pos, [defender], "balanced");
    const pass = choosePass(context, [defender], 1, pocket);
    assert.equal(pass.id, "Y");
    assert.equal(choosePass(context, [defender], 2, hot), null);
    return { pocket, review: qbPlan.review, events: context.events };
  };
  assert.deepEqual(choose("blitz"), choose("man"));
  assert.deepEqual(choose("blitz"), choose("man", true));
});

test("10–11 · missing and delayed evidence hold the current read until delivered", () => {
  const plan = state();
  assert.equal(scan(plan, 60, {}).phase, "unknown");
  const later = { Y: { ...open, cueTick: 66, availableTick: 70 } };
  assert.equal(scan(plan, 67, later).phase, "unknown");
  assert.equal(plan.index, 0);
  assert.equal(scan(plan, 70, later), null);
  const d = scan(plan, 74, later);
  assert.deepEqual([d.id, d.cueTick, d.availableTick, d.commitTick], ["Y", 66, 70, 74]);
});

test("12–15 · delayed pressure can unlock only an installed, viable hot before readiness", () => {
  const plan = state();
  const requests = [];
  const delayed = { ...hot, cueTick: 32, availableTick: 40 };
  for (let tick = 32; tick < 40; tick++) {
    assert.equal(scan(plan, tick, { RB: open }, delayed, requests), null);
  }
  assert.deepEqual(requests, []);
  const decision = scan(plan, 40, { RB: open }, delayed, requests);
  assert.deepEqual(requests, ["RB"]);
  assert.equal(decision.override, true);
  assert.deepEqual([decision.pressureTick, decision.pressureAvailable, decision.commitTick], [32, 40, 40]);
  const covered = scan(state(["RB", "Y"]), 60, { RB: { ...open, expected: .38 } }, hot);
  assert.equal(covered.action, "advance");
  assert.equal(covered.reason, "Covered hot outlet");
  const protectedBack = state(undefined, { protection: "back" });
  assert.equal(scan(protectedBack, 40, { RB: open }, hot, requests), null);
  assert.deepEqual(requests, ["RB"]);
  for (const rb of [closed, { ...open, lane: .8 }, { ...open, blocked: true }, { ...open, isHot: false }]) {
    const d = scan(state(), 40, { RB: rb }, hot);
    assert.equal(d.action, "hold");
    assert.equal(d.hotRejected, "RB");
  }
});

test("14, 18–20, 38 · no second read under pressure before permission, no fourth-down short override", () => {
  const short = { ...open, canConvert: false };
  const plan = state(["Y", "H", "RB"], { down: 4 });
  const first = scan(plan, 60, { Y: short, H: open, RB: short }, hot);
  assert.equal(first.action, "advance");
  assert.deepEqual(first.permitted, ["RB", "Y"]);
  assert.equal(scan(plan, 67, { H: open, RB: short }, hot).action, "hold");
  const exhausted = state(["Y"]);
  assert.equal(scan(exhausted, 60, { Y: closed }).phase, "exhausted");
  assert.equal(scan(exhausted, 100, { Y: open }, hot), null);
  assert.equal(scan(state([]), 100, {}, hot), null);
});

test("33 · reflecting QB, defender movement and route at opposite HS hashes preserves the strict read", () => {
  const choose = side => {
    const x = side * (80 / 9);
    const qbPlan = { order: ["Y", "H"], strict: state(["Y", "H"]) };
    const context = {
      play, qbPlan, variation: zero, roll: zero, events: [], quarterback: { pos: [x, -5] },
      off: new Map([["Y", { player: { id: "Y", label: "Y" }, pos: [x + side, 5] }]]),
      snapped: new Map([["Y", () => [x + side * 2, 7]]])
    };
    const defense = [{ pos: [x + side * 7, 4], velocity: [-side, 0] }];
    const pass = choosePass(context, defense, 1, observedPocket(context.quarterback.pos, defense, "balanced"));
    assert.equal(pass.id, "Y");
    return { review: qbPlan.review, x: side * pass.targetPoint[0], y: pass.targetPoint[1] };
  };
  assert.deepEqual(choose(-1), choose(1));
});
