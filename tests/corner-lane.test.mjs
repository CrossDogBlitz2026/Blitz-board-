import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { simulate } from "../dist/simulation.js";
import { importPractice, serializePractice, setupPracticeRep } from "../dist/practice.js";
import { captureInstallFilm } from "../dist/staff-install.js";

const source = JSON.parse(readFileSync(new URL("../docs/examples/corner-lane-review.json",import.meta.url)));
const script = importPractice(source);
const again = importPractice(JSON.parse(serializePractice(script)));

test("lane review · pins survive Practice round trip and staff film capture", () => {
  assert.equal(script.hashProfile,"hs");
  assert.equal(script.reps.length,8);
  for (const [index,rep] of script.reps.entries()) {
    const { seed,coverageVersion,runFitVersion,blockingVersion,playVersion } = rep.replay;
    assert.deepEqual([seed,coverageVersion,runFitVersion,blockingVersion,playVersion],[0,18,11,8,8]);
    const restored = setupPracticeRep(again,again.reps[index]);
    assert.deepEqual(restored,rep.play);
    assert.deepEqual(again.reps[index].replay,rep.replay);
    const film = simulate(rep.play,rep.replay);
    assert.deepEqual(captureInstallFilm(restored,simulate(restored,again.reps[index].replay)),
      captureInstallFilm(rep.play,film));
  }
});

for (const [index,hash] of [[0,"left"],[4,"right"]]) for (const seed of [0,27]) {
  test(`lane versus assignment · ${hash} HS hash, seed ${seed}`, () => {
    const reps = script.reps.slice(index,index+4);
    const [out,bend,double,zero] = reps.map(rep=>{
      const p = setupPracticeRep(script,rep);
      assert.deepEqual([p.hash,p.ballOn,p.down,p.toGo,p.qbProgression],[hash,30,1,10,["Z"]]);
      const log = [];
      const film = simulate(p,{...rep.replay,seed,onQBDecision:e=>log.push(e)});
      const e = log[0];
      assert.equal(e.id,"Z");
      assert.equal(e.tick,seed ? 72 : 68);
      assert.equal(e.cueTick,e.tick-6);
      const links = film.frames[e.cueTick].matches;
      assert.ok(links.some(([id,key])=>id==="RCB" && key==="Z"));
      assert.ok(!links.some(([id,key])=>id==="MIKE" && key==="Z"));
      return { e,links,film,p };
    });
    assert.deepEqual(bend.p.offense,double.p.offense);
    assert.deepEqual(bend.p.offense,zero.p.offense);
    assert.equal(out.e.action,"advance");
    assert.equal(out.e.window.separation,.12);
    assert.ok(bend.links.some(([id,key])=>id==="MIKE" && key==="Y"));
    assert.ok(bend.e.window.separation>3.65);
    if (hash==="right") {
      assert.equal(bend.e.action,"advance");
      assert.equal(bend.e.reason,"Throwing lane closed");
      assert.equal(bend.film.reads.reads[0].obstruction,"MIKE");
      assert.ok(bend.e.window.lane>.8);
    } else assert.equal(bend.e.action,"throw");
    for (const pressure of [double,zero]) {
      assert.equal(pressure.p.defense.find(p=>p.id==="MIKE").kind,"blitz");
      assert.equal(pressure.e.window.lane,0);
      assert.equal(pressure.e.action,"throw");
    }
    assert.equal(double.p.defense.find(p=>p.id==="SS").zone,"halfRight");
    assert.ok(zero.links.some(([id,key])=>id==="SS" && key==="Y"));
  });
}

test("rep 6 · moving only MIKE off the lane changes the choice on the same Z window", () => {
  const rep = script.reps[5];
  const control = setupPracticeRep(script,rep);
  const override = structuredClone(control);
  const index = override.defense.findIndex(d=>d.id==="MIKE");
  const mike = override.defense[index];
  mike.path = [[mike.x-4,4]];
  for (const seed of [0,27]) {
    const [original,edited] = [control,override].map(play=>{
      let first;
      const film = simulate(play,{ ...rep.replay,seed,onQBDecision:e=>{ first ??= e; } });
      return { first,film };
    });
    const a = original.first, b = edited.first;
    assert.equal(a.action,"advance");
    assert.equal(b.action,"throw");
    assert.equal(b.id,"Z");
    assert.equal(a.tick,b.tick);
    assert.equal(a.cueTick,b.cueTick);
    assert.equal(a.window.obstruction,"MIKE");
    assert.equal(b.window.lane,0);
    for (const key of ["launch","receiver","targetPoint","airTime","separation"]) {
      assert.deepEqual(a.window[key],b.window[key]);
    }
    let moved = false;
    for (let t=0; t<a.tick; t++) {
      const left = original.film.frames[t], right = edited.film.frames[t];
      assert.deepEqual(left.offense,right.offense);
      assert.deepEqual(left.ball,right.ball);
      for (let j=0; j<left.defense.length; j++) {
        if (j!==index) assert.deepEqual(left.defense[j],right.defense[j]);
        else if (t===a.cueTick) moved = left.defense[j][0] !== right.defense[j][0];
      }
    }
    assert.ok(moved);
  }
});
