import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { importPractice, setupPracticeRep } from "../dist/practice.js";
import { simulate } from "../dist/simulation.js";
import { bubblePostShadow } from "../scripts/bubble-post-shadow.mjs";

const script = importPractice(JSON.parse(readFileSync(new URL("../docs/examples/bubble-first-step.json", import.meta.url))));
const safety = play => play.defense.find(p => p.id === "FS");

function review(rep, seed) {
  const play = setupPracticeRep(script, rep);
  const frames = simulate(play, { ...rep.replay, seed }).frames.slice(0, 85);
  assert.equal(frames.length, 85);
  const observations = frames.map(frame => {
    const get = id => frame.offense[play.offense.findIndex(p => p.id === id)];
    return { h: get("H"), y: get("Y"), rb: get("RB"), qb: get("QB"), ball: frame.ball };
  });
  const trace = delay => {
    const read = bubblePostShadow(safety(play), delay);
    return observations.map((keys, tick) => read(tick, keys));
  };
  return { observations, immediate: trace(0), delayed: trace(6) };
}

for (const [i, rep] of script.reps.entries()) {
  if (i % 2) continue;
  for (const seed of [0, 27]) test(`FS shadow · ${rep.title} · seed ${seed}`, () => {
    const a = review(rep, seed), b = review(script.reps[i + 1], seed);
    assert.deepEqual(a.observations.slice(0, 18), b.observations.slice(0, 18));
    assert.notDeepEqual(a.observations[18].ball, b.observations[18].ball);
    const support = seed === 27 ? 80 : 81;
    assert.deepEqual(a.delayed.slice(0, support), b.delayed.slice(0, support));
    for (const film of [a, b]) {
      for (const row of film.delayed.slice(6)) {
        const original = film.immediate[row.tick - 6];
        assert.deepEqual(row, { ...original, tick: row.tick });
      }
      const cap = film.delayed.find(row => row.reason === "cap H");
      if (rep.hash === "left") {
        assert.equal(cap.tick, seed ? 36 : 38);
        assert.equal(cap.goal[0], film.observations[cap.observed].h[0]);
      } else assert.equal(cap, undefined);
    }
    assert.equal(a.delayed.find(row => row.reason === "deep support behind back").tick, support);
    if (rep.play.defenseCall === "cover3") assert.deepEqual(a.delayed, b.delayed);
    else {
      assert.notDeepEqual(a.delayed[support].goal, b.delayed[support].goal);
      assert.ok(b.delayed.every(row => row.reason !== "deep support behind back"));
    }
  });
}

const fs = safety(script.reps[0].play);
test("FS drill declines incompatible coach assignments", () => {
  for (const override of [{ kind: "man" }, { path: [[1, 2]] }, { fixedAlignment: true },
    { runRole: "force" }, { runGap: "aLeft" }, { zoneTechnique: "pole" }, { matchRule: "lock" }])
    assert.equal(bubblePostShadow({ ...fs, ...override }), null);
});
test("missing samples interrupt possession evidence and copies stay detached", () => {
  const read = bubblePostShadow(fs);
  const keys = y => ({ qb: [0, -5], rb: [1, y + 3], ball: [1, y + 3] });
  const sample = keys(-2);
  read(0, sample);
  read(1, keys(-1.9));
  sample.ball[0] = 99;
  read(6, keys(-1)).goal[0] = 42;
  assert.equal(read(7, null).reason, "deep support behind back");
  assert.deepEqual(read(8, keys(-.8)).goal, [0, 21]);
  read(9, keys(-.7));
  assert.equal(read(14, null).reason, "unknown release");
  assert.equal(read(15, null).reason, "deep support behind back");
});

for (const delay of [0, 6]) for (const side of [-1, 1]) {
  test(`delayed fake with two seams · mirror ${side}, lag ${delay}`, () => {
    const fake = bubblePostShadow(fs, delay), give = bubblePostShadow(fs, delay);
    for (let t = 0; t <= 27 + delay; t++) {
      const rb = [side, (t - 25) / 8], qb = [0, -4];
      const shared = { rb, qb, h: [-3 * side, 2 + t / 8], y: [5 * side, 2 + t / 8] };
      // Both tracks show the ball at the back on ticks 20 and 21.
      const a = fake(t, { ...shared, ball: t >= 20 && t < 22 ? rb : qb });
      const b = give(t, { ...shared, ball: t >= 20 ? rb : qb });
      if (t < 27 + delay) assert.deepEqual(a, b);
      if (t >= 20 + delay) {
        assert.equal(a.reason, "split H and Y");
        assert.deepEqual(a.goal, [side, 21]);
      }
      if (t === 27 + delay) {
        assert.equal(b.observed, 27);
        assert.equal(b.reason, "deep support behind back");
        assert.deepEqual(b.goal, [side, fs.y]);
      }
    }
  });
}

test("Y alone draws the cap, stationary ball and missing release never confirm a give", () => {
  const read = bubblePostShadow(fs, 0);
  const keys = t => ({ y: [4, 4 + t / 8], ball: [0, .2], rb: [0, .1 + t / 10], qb: [0, -4] });
  read(0, keys(0));
  assert.deepEqual(read(1, keys(1)).goal, [4, 21]);
  assert.equal(read(2, { ...keys(2), y: null }).reason, "unknown release");
});
