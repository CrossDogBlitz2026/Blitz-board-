import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { createPlay, simulate } from "../dist/simulation.js";
import { applyHash, FIELD } from "../dist/situation.js";
import { importPractice } from "../dist/practice.js";
import { cornerRelease } from "../scripts/bubble-release.mjs";
import { contactReview } from "../scripts/corner-contact.mjs";

test("watch is a delayed observation, not release, on both Buck Sweep outcomes and Bubble pulls",()=>{
  const file = new URL("../docs/examples/corner-contact-review.json",import.meta.url);
  const script = importPractice(JSON.parse(readFileSync(file)));
  const results = script.reps.map(rep=>{
    const film = simulate(rep.play,rep.replay);
    const {watch,release} = contactReview(rep.play,film);
    return [watch,release];
  });
  assert.deepEqual(results,[[53,81],[53,80],[null,null],[null,null],[49,91],[49,89],[44,null],[44,138]]);
});

test("two consecutive delivered samples required even with a fake and missing evidence",()=>{
  const p = createPlay("rbDraw","cover1");
  function trace(traceBack,missing=false) {
    const cb = p.defense.find(d=>d.id==="RCB");
    const read = cornerRelease(cb,0,FIELD,{traceBack});
    return Array.from({length:42},(_,t)=>{
      const rb = [3,-5+t/20], qb = [0,-5], z = [20,2];
      const ball = missing && t===20 ? null : t>=19 && t<=21 ? rb : qb;
      return read(t,{rb,qb,z,ball},{pos:[cb.x,cb.y],speed:cb.speed});
    });
  }
  const rows = trace(true);
  assert.deepEqual(rows.filter(r=>r.watchBack).map(r=>r.tick),[27,28]);
  assert.ok(rows.every(r=>r.job==="Z" && r.releasedAt===null));
  assert.ok(trace(true,true).every(r=>!r.watchBack));
  assert.deepEqual(rows.map(({watchBack,...r})=>r),trace(false));
});

for (const hash of ["left","right"]) for (const seed of [0,27]) {
  test(`draw, QB retention, play action and screens · ${hash} seed ${seed}`,()=>{
    for (const call of ["rbDraw","qbDraw","boot","yankee","paLeak","splitFlowBoot","rbScreen","middleScreen"]) {
      const p = createPlay(call,"cover1");
      applyHash(p,hash,"hs");
      const film = simulate(p,{seed});
      const {watch,release} = contactReview(p,film);
      if (call==="rbDraw") {
        assert.equal(watch,62);
        assert.ok(release===null || release>watch);
      } else if (["rbScreen","middleScreen"].includes(call) && film.result.code==="complete") {
        assert.equal(film.pass.id,"RB");
        assert.ok(watch!==null && watch-7>=Math.ceil(film.pass.end*60));
      } else {
        assert.equal(watch,null,call);
        assert.equal(release,null,call);
      }
    }
  });
}
