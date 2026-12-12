import assert from "node:assert/strict";
import test from "node:test";
import { forceArrival, pursuitLimits, stepPursuit } from "../dist/pursuit-motion.js";
import { advanceRunPursuit } from "../dist/run-fits.js";
import { STEP } from "../dist/simulation.js";

const bounds = { left: -26.65, right: 26.65, back: -39.9, front: 79.9 };
const limits = { speed: 8, acceleration: 24, braking: 12, turn: 18 };
const input = { pos: [0, 0], velocity: [0, 0], goal: [20, 0], limits, dt: STEP, bounds };
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-8, a + " vs " + b);
const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

function steps(initial, count) {
  let prev = initial;
  return Array.from({ length: count }, () => {
    const move = stepPursuit({ ...initial, pos: prev.pos, velocity: prev.velocity });
    close(distance(prev.pos, move.pos), move.speed * STEP);
    const { acceleration, braking, turn } = initial.limits;
    assert.ok(distance(prev.velocity, move.velocity) <= Math.max(acceleration, braking, turn) * STEP + 1e-8);
    prev = move;
    return move;
  });
}

test("01–04, 12 · launch has a single diagonal budget, a heading and a cap", () => {
  const fast = steps({ ...input, goal: [18, 24] }, 75);
  const slow = steps({ ...input, goal: [18, 24], limits: { ...limits, acceleration: 12 } }, 10);
  close(fast[0].speed, 24 * STEP);
  close(fast[0].velocity[0], .24);
  close(fast[0].velocity[1], .32);
  assert.ok(fast[9].pos[1] > slow[9].pos[1]);
  assert.ok(fast.every(m => m.speed <= 8 + 1e-9));
  close(fast.at(-1).speed, 8);
});

test("05–08, 17 · reduced cap uses constant braking and post-step distance", () => {
  function stop(speed, braking) {
    const ticks = Math.round(speed / (braking * STEP));
    const track = steps({ ...input, velocity: [speed, 0], limits: { ...limits, braking, speed: 0 } }, ticks + 1);
    track.forEach((m, i) => close(m.speed, Math.max(0, speed - (i + 1) * STEP * braking)));
    close(track[ticks].pos[0], speed * (ticks - 1) * STEP / 2);
    return track[ticks].pos[0];
  }
  close(stop(6, 12), 1.45);
  assert.ok(stop(8, 12) > stop(6, 12));
  assert.ok(stop(6, 6) > stop(6, 12));
  close(stepPursuit({ ...input, velocity: [8, 0], limits: { ...limits, speed: 3 } }).speed, 7.8);
});

test("09–11, 13, 24 · a safety moving toward the sideline must redirect through 45°, 90° and 180°", () => {
  const velocity = [8, 0];
  const turns = [[10, 10], [0, 10], [-10, 0]].map(goal => stepPursuit({ ...input, velocity, goal }));
  for (const m of turns) {
    const longitudinal = (m.velocity[0] - 8) / (limits.braking * STEP);
    const lateral = m.velocity[1] / (limits.turn * STEP);
    close(Math.hypot(longitudinal, lateral), 1);
    assert.ok(m.velocity[0] > 7 && m.velocity[0] < 8);
    assert.notDeepEqual(m.desiredDirection, m.direction);
  }
  assert.ok(turns[0].velocity[1] > 0 && turns[1].velocity[1] > 0);
  assert.ok(turns[0].velocity[0] > turns[1].velocity[0]);
  close(turns[2].velocity[0], 7.8);
  assert.ok(steps({ ...input, velocity, goal: [-10, 0] }, 55).at(-1).velocity[0] < 0);
});

test("14–16, 19 · off-axis approach settles without jumps or repeated hunting on either side", () => {
  const rest = stepPursuit({ ...input, goal: [0, 0] });
  assert.deepEqual(rest.direction, [0, 0]);
  assert.ok(rest.arrived);
  const track = side => steps({ ...input, velocity: [side * 5, 3], goal: [side * 3.57, 1] }, 180);
  const right = track(1);
  track(-1).forEach((m, i) => {
    close(m.pos[0], -right[i].pos[0]);
    close(m.pos[1], right[i].pos[1]);
    if (i >= 120) {
      assert.ok(m.arrived);
      close(m.speed, 0);
      close(m.pos[0], -3.57);
    }
  });
});

test("18, 20, 35 · invalid data, contact ownership and physical boundaries", () => {
  for (const bad of [{ goal: null }, { pos: [Infinity, 0] }, { velocity: [0, NaN] }, { dt: 0 },
    { limits: { ...limits, braking: -1 } }, { bounds: {} }, { limits: null }]) {
    const move = stepPursuit({ ...input, ...bad });
    assert.equal(move.limit, "invalid");
    assert.ok([...move.pos, ...move.velocity, move.speed].every(Number.isFinite));
  }
  const contact = stepPursuit({ ...input, pos: [1, 3], velocity: [2, 0], blocked: true });
  assert.deepEqual(contact.pos, [1, 3]);
  assert.deepEqual(contact.velocity, [2, 0]);
  const boundary = stepPursuit({ ...input, pos: [26.6, 40], velocity: [8, 0], goal: [30, 40] });
  assert.deepEqual(boundary.pos, [26.65, 40]);
  assert.equal(boundary.limit, "boundary");
  assert.equal(boundary.arrived, false);
});

test("25–28 · lateral momentum consumes time the old projected-speed estimate missed", () => {
  const goal = [2.3, 0];
  const old = { pos: [0, 0], velocity: [0, 8], speed: 8 };
  // v11 projected zero approach and 2.4 yards of reach in 0.4 s.
  for (let i = 0; i < 24; i++) {
    const next = advanceRunPursuit(old, goal, old.speed, STEP);
    old.velocity = next.map((v, k) => (v - old.pos[k]) / STEP);
    old.pos = next;
  }
  close(distance(old.pos, goal), .7306808504193266);
  for (const [velocity, tick] of [[[8, 0], 20], [[0, 0], 26], [[0, 8], 36], [[-8, 0], 47]]) {
    const state = { ...input, goal, limits: pursuitLimits(8), velocity };
    const actual = steps(state, 63).findIndex(m => distance(m.pos, goal) <= .1) + 1;
    assert.equal(actual, tick);
    close(forceArrival(state, 1.05), tick * STEP);
    assert.equal(forceArrival(state, (tick - 1) * STEP), Infinity);
    assert.equal(Number.isFinite(forceArrival(state, .4)), tick <= 24);
  }
});
