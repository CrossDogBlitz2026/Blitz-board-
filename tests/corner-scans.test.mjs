import test from "node:test";
import assert from "node:assert/strict";
import { grids, outTrials, summarize, techniques } from "../scripts/corner-scans.mjs";
import { fixture } from "../scripts/corner-comparison.mjs";
import { angledOut, longOut } from "../scripts/corner-breaks.mjs";

for (const [name,grid] of Object.entries(grids)) {
  test(`matched early Z scans and inside recoveries · ${name}`, () => {
    const cases = [...outTrials(grid)];
    const base = summarize(cases,"base"), prior = summarize(cases,"cushion"), next = summarize(cases,"width");
    const totals = g => [g.releases,g.added,g.removed,g.behind];
    assert.deepEqual([totals(base),totals(prior),totals(next)], name==="original"
      ? [[325,0,0,48],[325,4,4,12],[321,0,4,11]]
      : [[767,0,0,108],[783,25,9,44],[768,10,9,43]]);
    assert.ok(base.meanGap<next.meanGap && next.meanGap<prior.meanGap);
    assert.ok(base.worstDepth<next.worstDepth && next.worstDepth<prior.worstDepth);
    assert.ok(next.longestOutside<prior.longestOutside);
  });
}

test("width controls · no effect on boundary, give or pull", () => {
  for (const {trials} of outTrials(grids.original,6)) assert.deepEqual(trials.base,trials.width);
  for (const i of [2,3,6,7]) for (const seed of grids.original.seeds) {
    const d = fixture(i,seed);
    assert.deepEqual(d.track(d.samples,techniques.width),d.track(d.samples,techniques.base));
  }
});

test("RCB sees the same out until each changed step arrives", () => {
  for (const seed of grids.original.seeds) {
    const d = fixture(2,seed);
    for (const b of grids.original.breaks) for (const turn of grids.original.turns) {
      const samples = longOut(d,b,turn);
      const out = d.track(samples,techniques.width);
      const baseline = d.track(samples,techniques.base);
      const first = b+Math.max(1,turn)+7;
      assert.deepEqual(out.slice(0,first),baseline.slice(0,first));
      assert.notDeepEqual(out[first].target,baseline[first].target);
      for (const delay of grids.original.delays) for (const lateral of [-2,0,2]) {
        const s = angledOut(d,b,turn,b+delay,lateral);
        const rows = d.track(s,techniques.width);
        const cue = b+delay+8;
        assert.deepEqual(rows.slice(0,cue),out.slice(0,cue));
        assert.notDeepEqual(rows[cue].target,out[cue].target);
        assert.ok(rows.every(p=>p.job==="Z" && Math.hypot(...p.velocity)<=d.speed+1e-8));
      }
    }
  }
});
