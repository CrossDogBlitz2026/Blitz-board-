import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import test from "node:test";
import { importPractice, serializePractice, setupPracticeRep } from "../dist/practice.js";
import { simulate } from "../dist/simulation.js";
import { runContact } from "../dist/run-fits.js";
import { contactReview } from "../scripts/corner-contact.mjs";

const raw = JSON.parse(readFileSync(new URL("../docs/examples/corner-contact-review.json",import.meta.url)));
const script = importPractice(JSON.parse(serializePractice(importPractice(raw))));
const expected = [
  [81,89],[80,83],[null,null],[null,null],[91,91],[89,89],[null,null],[138,null]
];
for (const [i,rep] of script.reps.entries()) {
  test("contact timeline · "+rep.title,()=>{
    const play = setupPracticeRep(script,rep);
    assert.equal(play.hash,i%2 ? "right" : "left");
    assert.equal(rep.replay.seed,27);
    const film = simulate(play,rep.replay);
    const copy = structuredClone(film.frames);
    const {release,free,changes} = contactReview(play,film);
    assert.deepEqual([release,free],expected[i]);
    assert.equal(contactReview(play,film,{hold:true}).release,null);
    if (i<6) assert.equal(film.rpo.decision,i===2||i===3 ? "pull" : "give");
    if (release!==null) {
      const read = changes.find(c=>c.job==="pursue");
      assert.equal(read.observed,release-7);
      assert.equal(read.contact,i<2 ? "Z" : i===7 ? "LG" : "clear");
    }
    if (i===7) {
      assert.deepEqual(changes.map(c=>[c.tick,c.contact]),[[0,"clear"],[36,"Z"],[97,"clear"],[135,"LG"],[138,"LG"]]);
      assert.equal(film.result.note,"FS made the stop.");
    }
    changes[0].pos[0]=999;
    assert.deepEqual(film.frames,copy);
  });
}

test("removing contact data cannot authorize pursuit or imply freedom",()=>{
  const rep = script.reps[0];
  const film = simulate(rep.play,rep.replay);
  for (const frame of film.frames) delete frame.blocks;
  const review = contactReview(rep.play,film);
  assert.deepEqual([review.release,review.free],[81,null]);
  assert.ok(review.changes.every(c=>c.contact==="unknown"));
  for (const frame of film.frames) frame.blocks=[];
  assert.equal(contactReview(rep.play,film).free,81);
  for (const frame of film.frames) frame.ball=null;
  assert.equal(contactReview(rep.play,film).release,null);
});

test("blocked is distinct from unreachable · actual arm tackle rule requires an open shoulder",()=>{
  const runner={pos:[.9,1]};
  const blocker={pos:[0,1],player:{id:"Z"},blockGrade:0};
  const cb={pos:[.4,1],player:{id:"RCB"},blockGrade:0,blocked:{blocker}};
  const roll = key=>{assert.equal(key,"arm tackle:RCB:Z");return 0;};
  assert.ok(runContact(runner,[cb],roll).finish);
  assert.equal(runContact(runner,[cb],()=>1).finish,false);
  cb.pos=[.2,1];
  assert.equal(runContact(runner,[cb],()=>assert.fail("sealed shoulder")),null);
  cb.blocked=null;
  assert.ok(runContact(runner,[cb],()=>assert.fail("unblocked")).finish);
});

test("Buck Sweep · the guard separates corner and back at tick 152 despite tackle distance",()=>{
  const rep = script.reps[7];
  const p = setupPracticeRep(script,rep);
  const frame = simulate(p,rep.replay).frames[152];
  const cb = p.defense.findIndex(d=>d.id==="RCB");
  const lg = p.offense.findIndex(o=>o.id==="LG");
  assert.ok(frame.blocks.some(([o,d])=>o===lg && d===cb));
  const runner = {pos:frame.offense[p.offense.findIndex(o=>o.id==="RB")]};
  const blocker = {player:p.offense[lg],pos:frame.offense[lg]};
  const defender = {player:p.defense[cb],pos:frame.defense[cb],blocked:{blocker}};
  assert.ok(runner.pos[0]<blocker.pos[0] && blocker.pos[0]<defender.pos[0]);
  const gap = Math.hypot(...runner.pos.map((v,k)=>v-defender.pos[k]));
  assert.ok(gap>1.05 && gap<1.06);
  // Isolate the contact eligibility rule only. A new snap without a guard
  // would not be expected to reproduce these same player positions.
  const noRoll = ()=>assert.fail("no open shoulder");
  assert.equal(runContact(runner,[defender],noRoll),null);
  assert.ok(runContact(runner,[{...defender,blocked:null}],noRoll).finish);
});
