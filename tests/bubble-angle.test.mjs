import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { simulate, STEP } from "../dist/simulation.js";
import { importPractice, setupPracticeRep } from "../dist/practice.js";
import { outsideReview } from "../scripts/bubble-outside.mjs";

const script = importPractice(JSON.parse(readFileSync(new URL("../docs/examples/bubble-first-step.json", import.meta.url))));
for (const i of [2, 6]) for (const seed of [0, 27]) {
  const rep = script.reps[i], play = setupPracticeRep(script, rep);
  const film = simulate(play, { ...rep.replay, seed });
  for (const pace of [6, 8, 9]) test(`corner angle · rep ${i + 1}, seed ${seed}, ${pace} yd/s`, () => {
    function compare(cut) {
      const stock = outsideReview(play, film, pace, { cut, trace: true });
      const trial = outsideReview(play, film, pace, { cut, lead: true, trace: true });
      assert.deepEqual(trial.filter(r => r.id !== "RCB"), stock.filter(r => r.id !== "RCB"));
      const a = stock.find(r => r.id === "RCB"), b = trial.find(r => r.id === "RCB");
      assert.deepEqual(a.steps.map(s => s.runner), b.steps.map(s => s.runner));
      assert.ok(b.minimum >= b.bestPossible - 1e-8);
      assert.equal(b.firstNear !== null, i === 6 && (!cut || pace === 6));
      if (a.firstNear) assert.ok(b.firstNear <= a.firstNear);
      if (i === 6 && !cut && pace === 9) {
        assert.equal(a.firstNear, null);
        assert.equal(b.firstNear, seed ? 145 : 155);
      }
      for (let t = 1; t < b.steps.length; t++) {
        const row = b.steps[t], prev = b.steps[t - 1];
        assert.ok(Math.hypot(...row.velocity) <= row.speed + 1e-8);
        assert.ok(Math.hypot(...row.velocity.map((v, k) => v - prev.velocity[k])) <= row.speed * STEP / .20 + 1e-8);
        for (const k of [0, 1]) assert.ok(Math.abs(row.pos[k] - prev.pos[k] - STEP * row.velocity[k]) < 1e-8);
      }
      return b.steps;
    }
    const straight = compare(false), cut = compare(true);
    assert.deepEqual(cut.slice(0, 24), straight.slice(0, 24));
    assert.equal(cut[24].tick, 109);
    assert.notDeepEqual(cut[24].runner, straight[24].runner);
    assert.notDeepEqual(cut[24].target, straight[24].target);
  });
}

test("no experimental pursuit through a retained Z lock, missing possession evidence or drawn path", () => {
  const rep = script.reps[6], play = setupPracticeRep(script, rep);
  const film = simulate(play, rep.replay);
  const corner = () => outsideReview(play, film, 9, { lead: true, trace: true }).find(r => r.id === "RCB");
  const active = corner();
  film.frames[84].matches.push(["RCB", "Z"]);
  assert.ok(corner().excluded);
  film.frames[84].matches.pop();
  const ball = film.frames[83].ball;
  film.frames[83].ball = null;
  assert.ok(corner().excluded);
  film.frames[83].ball = ball;
  assert.deepEqual(corner(), active);
  play.defense.find(p => p.id === "RCB").path = [[10, 5]];
  assert.ok(corner().excluded);
});
