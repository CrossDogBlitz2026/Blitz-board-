import test from "node:test";
import assert from "node:assert/strict";
import { reviewCases, reviewPage } from "../scripts/review-corner.mjs";

test("staff comparison · seven self-contained, pinned two-track drills", () => {
  const reps = reviewCases();
  assert.equal(reps.length,7);
  for (const r of reps) {
    assert.deepEqual(r.tracks.map(t=>t.name).sort(),["cushion","width"]);
    for (const t of r.tracks) {
      assert.equal(t.cue,r.scan-6);
      assert.equal(t.corner.length,181);
      assert.ok(t.corner.every(p=>p.every(Number.isFinite)));
    }
  }
  for (const index of [0,2]) {
    const out = reps[index], bend = reps[index+1];
    assert.deepEqual(out.z.slice(0,bend.restart+1),bend.z.slice(0,bend.restart+1));
    for (const t of out.tracks) {
      const other = bend.tracks.find(a=>a.name===t.name);
      assert.deepEqual(t.corner.slice(0,bend.restart+8),other.corner.slice(0,bend.restart+8));
    }
    assert.deepEqual(out.tracks.map(t=>t.action),["advance","release"]);
  }
  assert.deepEqual(reps[6].tracks.map(t=>t.cadence[0]),[
    {response:"quick",tick:68,action:"release"},{response:"quick",tick:68,action:"advance"}
  ]);
  assert.ok(reps[6].tracks.every(t=>t.cadence[1].tick===81 && t.cadence[1].action==="advance"));
  const html = reviewPage();
  assert.doesNotMatch(html,/\/\*REPS\*\/|https?:|<script src=/);
  assert.ok(html.length<100000);
});
