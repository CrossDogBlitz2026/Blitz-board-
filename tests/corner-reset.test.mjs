import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { importPractice, setupPracticeRep, serializePractice } from "../dist/practice.js";
import { simulate } from "../dist/simulation.js";
import { contactReview } from "../scripts/corner-contact.mjs";

const raw = JSON.parse(readFileSync(new URL("../docs/examples/corner-reset-review.json",import.meta.url)));
const script = importPractice(JSON.parse(serializePractice(importPractice(raw))));
for (const [i,rep] of script.reps.entries()) for (const seed of [0,27]) {
  test(rep.title+" · attention and responsibility · "+seed,()=>{
    assert.equal(rep.replay.seed,27);
    const p = setupPracticeRep(script,rep);
    assert.equal(p.hash,i%2 ? "right":"left");
    const film = simulate(p,{...rep.replay,seed});
    const {attention,changes,release,watch} = contactReview(p,film);
    const states = attention.slice(2).map(e=>[e.tick,e.state]);
    for (const event of attention.slice(1)) assert.equal(event.tick-event.observed,7);
    if (i<2) {
      assert.deepEqual(states,[[43,"watch"],[51,"close"],[seed ? 72:73,"watch"]]);
      const rb = p.offense.findIndex(o=>o.id==="RB");
      assert.deepEqual(film.frames[44].ball,film.frames[44].offense[rb]);
      assert.equal(release,null);
      assert.ok(changes.every(e=>e.job==="Z"));
      assert.deepEqual(changes.map(e=>e.contact),i ? ["clear","Y"]:["clear"]);
    } else if (i===2 && seed===27) {
      assert.equal(film.result.code,"incomplete");
      assert.deepEqual(states,[]);
      assert.equal(release,null);
    } else {
      assert.equal(film.result.code,"complete");
      const arrival = Math.ceil(film.pass.end*60);
      if (i===3 && seed===0) assert.equal(watch-8,arrival-1);
      else assert.ok(watch-8>=arrival);
      assert.ok(watch-7>=arrival);
      assert.equal(watch,(seed ? [null,null,null,112,97,97]:[null,null,97,99,89,89])[i]);
      assert.equal(release,(seed ? [null,null,null,141,109,108]:[null,null,null,133,101,101])[i]);
      assert.deepEqual(states,release===null ? [[watch,"watch"]]:[[watch,"watch"],[release,"released"]]);
    }
  });
}

test("missing evidence and visible separation have different resets and identical block ownership",()=>{
  const rep = script.reps[1], p = setupPracticeRep(script,rep);
  const film = simulate(p,rep.replay);
  const base = contactReview(p,film);
  for (const [ball,state] of [[null,"unknown"],[[0,-4],"reset"]]) {
    const frames = film.frames.slice();
    frames[38] = {...frames[38],ball};
    const result = contactReview(p,{frames});
    assert.deepEqual(result.changes,base.changes);
    assert.deepEqual(result.attention.slice(0,3),base.attention.slice(0,3));
    assert.deepEqual(result.attention.slice(3,5),[
      {tick:45,observed:38,state},{tick:47,observed:40,state:"watch"}
    ]);
  }
});
