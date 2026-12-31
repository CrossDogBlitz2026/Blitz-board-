import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { importPractice, setupPracticeRep } from "../dist/practice.js";
import { simulate, STEP } from "../dist/simulation.js";
import { supportTrack } from "../scripts/bubble-support.mjs";

const script = importPractice(JSON.parse(readFileSync(new URL("../docs/examples/bubble-first-step.json", import.meta.url))));
const arrive = rows => rows.find(row => row.support && row.miss <= .10)?.tick;
const range = row => Math.hypot(row.width, row.cushion);
const safety = play => play.defense.find(p => p.id === "FS");

function fixture(rep, seed) {
  const play = setupPracticeRep(script, rep);
  const film = simulate(play, { ...rep.replay, seed });
  const samples = film.frames.map(frame => {
    const get = id => frame.offense[play.offense.findIndex(p => p.id === id)];
    return { h: get("H"), y: get("Y"), qb: get("QB"), rb: get("RB"), ball: frame.ball };
  });
  return { play, samples };
}

for (const [index, rep] of script.reps.entries()) for (const seed of [0, 27]) {
  test(`support from rest · rep ${index + 1} · seed ${seed}`, () => {
    const { play, samples } = fixture(rep, seed);
    const early = supportTrack(play, seed, samples, true);
    const late = supportTrack(play, seed, samples);
    assert.deepEqual(late.slice(0, 52), early.slice(0, 52));
    for (const [i, row] of late.entries()) {
      assert.ok(row.speed <= row.limit + 1e-8);
      if (!i) continue;
      const before = late[i - 1];
      for (const axis of [0, 1]) {
        assert.ok(Math.abs(row.pos[axis] - before.pos[axis] - row.velocity[axis] * STEP) < 1e-8);
      }
      assert.ok(Math.hypot(...row.velocity.map((v, j) => v - before.velocity[j])) <= row.limit / .20 * STEP + 1e-8);
    }
    if (index % 4 === 3) {
      assert.ok(!late.some(row => row.support));
      assert.deepEqual(early, late);
      return;
    }
    assert.equal(early.find(row => row.support).tick, 52);
    assert.equal(late.find(row => row.support).tick, seed ? 80 : 81);
    assert.equal(arrive(late), undefined);
    assert.ok(late.at(-1).miss > early.at(-1).miss);
    assert.ok(late.every(row => row.cushion > 0));
    assert.ok(early.every(row => range(row) > 1.34));
    assert.ok(late.every(row => range(row) > 1.34));
  });
}

// Separate what-if after tick 84. Keep the runner in the observed lane,
// holding other keys fixed until the first step across FS alignment depth.
for (const i of [2, 6]) for (const speed of [6, 8, 9]) {
  test(`straight extension · rep ${i + 1} · ${speed} yd/s`, () => {
    const { play, samples } = fixture(script.reps[i], 27);
    const path = samples.slice(0, 85);
    const start = path.at(-1);
    const ticks = Math.ceil((safety(play).y - start.rb[1]) / (speed * STEP));
    for (let t = 1; t <= ticks; t++) {
      const rb = [start.rb[0], start.rb[1] + t * speed * STEP];
      path.push({ ...start, rb, ball: rb });
    }
    const early = supportTrack(play, 27, path, true);
    const late = supportTrack(play, 27, path);
    assert.deepEqual(late.slice(0, 85), supportTrack(play, 27, samples.slice(0, 85)));
    assert.equal(arrive(early), i === 2 ? 114 : 128);
    assert.equal(arrive(late), i === 2 ? 151 : speed === 9 ? undefined : 182);
    for (const rows of [early, late]) {
      assert.equal(rows.some(row => range(row) <= 1.34), i === 2);
      if (i === 6) assert.ok(rows.at(-1).width > 2);
    }
  });
}
