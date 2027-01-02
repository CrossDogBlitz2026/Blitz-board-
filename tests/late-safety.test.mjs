import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { simulate } from "../dist/simulation.js";
import { importPractice, serializePractice, setupPracticeRep } from "../dist/practice.js";

const raw = JSON.parse(readFileSync(new URL("../docs/examples/late-safety-review.json",import.meta.url)));
const script = importPractice(JSON.parse(serializePractice(importPractice(raw))));

test("late safety pins change only the initial width of SS", () => {
  const [a,b] = script.reps;
  assert.deepEqual(a.replay,b.replay);
  assert.equal(a.replay.seed,99);
  assert.equal(a.replay.playVersion,8);
  const p = setupPracticeRep(script,a);
  const ss = p.defense.find(d=>d.id==="SS");
  assert.equal(ss.x,0);
  assert.equal(ss.fixedAlignment,true);
  ss.x+=5;
  assert.deepEqual(p,setupPracticeRep(script,b));
});

for (const seed of [55,81,99]) test(`identical committed throw, different ball contest · seed ${seed}`,()=>{
  const [a,b] = script.reps.map(rep=>{
    const p = setupPracticeRep(script,rep);
    const log = [];
    const film = simulate(p,{...rep.replay,seed,onQBDecision:e=>log.push(e)});
    assert.deepEqual(log.map(e=>e.action),["throw","release"]);
    assert.equal(log[0].id,"Z");
    assert.equal(log[0].tick,log[1].releaseTick);
    assert.equal(film.pass.id,"Z");
    const k = p.defense.findIndex(d=>d.id==="SS");
    const arrival = Math.ceil(film.pass.end*60);
    const distance = t=>Math.hypot(...film.frames[t].defense[k].map((v,j)=>v-film.pass.targetPoint[j]));
    assert.ok(distance(log[0].tick)>6);
    return { film, arrival, gap:distance(arrival), tick:log[0].tick };
  });
  assert.equal(a.tick,b.tick);
  if (seed===99) assert.equal(a.tick,68);
  for (const key of ["start","end","origin","targetPoint","catchRoll","turnoverRoll"]) {
    assert.ok(a.film.pass[key]!==undefined);
    assert.deepEqual(a.film.pass[key],b.film.pass[key]);
  }
  for (let t=a.tick;t<a.arrival;t++) assert.deepEqual(a.film.frames[t].ball,b.film.frames[t].ball);
  assert.ok(b.gap<a.gap);
  assert.equal(a.film.result.code,"complete");
  assert.equal(b.film.result.code,"interception");
  assert.ok(b.film.events.some(e=>e.text==="SS intercepted the pass."));
});
