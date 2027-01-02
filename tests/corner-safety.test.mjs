import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { simulate } from "../dist/simulation.js";
import { importPractice, serializePractice, setupPracticeRep } from "../dist/practice.js";
import { captureInstallFilm } from "../dist/staff-install.js";

const script = importPractice(JSON.parse(readFileSync(
  new URL("../docs/examples/corner-safety-review.json",import.meta.url))));
const restored = importPractice(JSON.parse(serializePractice(script)));

test("safety comparison preserves fixed alignment, installed paths and replay pins", () => {
  assert.equal(script.reps.length,6);
  assert.equal(script.hashProfile,"hs");
  for (const [i,rep] of script.reps.entries()) {
    const p = setupPracticeRep(restored,restored.reps[i]);
    assert.deepEqual(p,rep.play);
    assert.deepEqual(restored.reps[i].replay,rep.replay);
    const {seed,coverageVersion,runFitVersion,blockingVersion,playVersion} = rep.replay;
    assert.deepEqual([seed,coverageVersion,runFitVersion,blockingVersion,playVersion],[0,18,11,8,8]);
    const ss = p.defense.find(d=>d.id==="SS");
    assert.equal(ss.zone,"halfRight");
    assert.equal(Boolean(ss.fixedAlignment),i===2);
    if (i===2) assert.equal(ss.x,21);
    assert.deepEqual(ss.path,i%3===0 ? [] : [[i===5 ? 12 : 23,14]]);
    assert.deepEqual(captureInstallFilm(p,simulate(p,rep.replay)),
      captureInstallFilm(rep.play,simulate(rep.play,rep.replay)));
  }
});

for (const seed of [0,27]) for (const start of [0,3]) {
  test(`cap geometry without a corner handoff · ${start ? "right" : "left"} hash seed ${seed}`, () => {
    const trials = script.reps.slice(start,start+3).map((rep,j)=>{
      const p = setupPracticeRep(script,rep);
      let first;
      const film = simulate(p,{ ...rep.replay,seed,onQBDecision:e=>{ first ??= e; } });
      const ss = p.defense.findIndex(d=>d.id==="SS");
      const frame = film.frames[first.cueTick];
      const gap = Math.hypot(...first.window.targetPoint.map((v,k)=>v-frame.defense[ss][k]));
      const capped = start===0 ? j===2 : j===1;
      assert.equal(first.id,"Z");
      assert.equal(first.tick,seed ? 72 : 68);
      assert.equal(first.cueTick,first.tick-6);
      assert.equal(first.action,capped ? "advance" : "throw");
      assert.equal(first.window.separation,capped ? .12 : 8);
      assert.equal(first.window.lane,0);
      assert.ok(capped ? gap<3 : gap>6);
      return {p,first,film,ss};
    });
    const stock = trials[0];
    for (const {p,first,film,ss} of trials.slice(1)) {
      assert.deepEqual(p.offense,stock.p.offense);
      assert.deepEqual(first.window.targetPoint,stock.first.window.targetPoint);
      assert.deepEqual(first.window.launch,stock.first.window.launch);
      const corner = p.defense.findIndex(d=>d.id==="RCB");
      for (let t=0;t<first.tick;t++) {
        const f=film.frames[t], ref=stock.film.frames[t];
        assert.deepEqual(f.offense,ref.offense);
        assert.deepEqual(f.defense[corner],ref.defense[corner]);
        if (t===first.cueTick) {
          assert.notDeepEqual(f.defense[ss],ref.defense[ss]);
          assert.ok(f.matches.some(([id,key])=>id==="RCB" && key==="Z"));
        }
      }
    }
  });
}
