import test from "node:test";
import assert from "node:assert/strict";
import { fixture, compareCorner } from "../scripts/corner-comparison.mjs";
import { outsideReview } from "../scripts/bubble-outside.mjs";

for (const i of [2, 6]) for (const seed of [0, 27]) {
  const drill = fixture(i, seed);
  for (const pace of [6, 8, 9]) for (const cut of [false, true]) {
    test(`corner controls rep ${i+1} seed ${seed} pace ${pace} cut ${cut}`, () => {
      const rows = compareCorner(drill, pace, cut);
      assert.equal(new Set(rows.map(r => [r.fromSnap,r.momentum,r.lag].join())).size, 8);
      const control = outsideReview(drill.play, drill.film, pace, { cut, lead: true, trace: true }).find(r => r.id === "RCB");
      const samples = drill.samples;
      const path = samples.concat(control.steps.map(({runner}) => ({...samples[84], rb:runner, ball:runner})));
      const full = drill.track(path, {lead:true});
      const closest = Math.min(...control.steps.map(({tick,runner}) =>
        Math.hypot(...runner.map((v,k) => v - full[tick].pos[k]))));
      assert.equal(rows[0].closest, closest);
      assert.equal(rows.at(-1).closest, control.minimum);
      if (i === 6 && pace >= 8) {
        const [base, immediate, velocity, , position] = rows.map(r => r.closest);
        assert.ok(base - position > 3);
        assert.ok(Math.abs(base - velocity) < .5);
        assert.ok(Math.abs(base - immediate) < .05);
      }
    });
  }
}
