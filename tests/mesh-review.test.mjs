import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import test from "node:test";
import { simulate, createPlay } from "../dist/simulation.js";
import { applyHash, applyDriveSnap, newDrive, driveReplayOptions, MESH_PLAY_VERSION, PLAY_VERSION } from "../dist/situation.js";
import { importPractice, serializePractice, setupPracticeRep } from "../dist/practice.js";
import { serializePlaybookBackup, mergePlaybookBackup } from "../dist/playbook-backup.js";
import { captureInstallFilm } from "../dist/staff-install.js";
import { executeAnalysis } from "../dist/analysis-jobs.js";
import { manExperiment } from "../dist/man-profile.js";

const script = importPractice(JSON.parse(readFileSync(new URL("../docs/examples/mesh-choice-review.json", import.meta.url))));

function setup(defense, side = "left", call = "mesh") {
  const p = createPlay(call, defense);
  applyHash(p,side,"hs");
  p.ballOn = 35;
  return p;
}
function review(play, options = {}) {
  const log = [];
  const film = simulate(play, {seed:27,playVersion:MESH_PLAY_VERSION,...options,onQBDecision:e=>log.push(e)});
  return {log,film};
}

test("01,33 · 36 pre-pilot full-film fingerprints, both HS hashes and both seeds", () => {
  assert.equal(PLAY_VERSION,6);
  const digests = ["ff8e8689897d030ef95eba0cd335653f979db07b669533d53b367e236a10c592",
    "b0c06110aeafc769d7ba32fa50cd1c9fc0b52f34b00220e84edcc24e6e0ac8e6",
    "f97350696d263351c378b208ae16c14fa5bf38fab571084355a3b94cdd1b8417"];
  for (const playVersion of [6,7,8]) {
    const hash = createHash("sha256");
    for (const def of ["under34Press","cover3","crossdog"]) for (const side of ["left","right"]) for (const seed of [0,27]) {
      const f = simulate(setup(def,side),{playVersion,seed});
      assert.equal(f.meshReview,undefined);
      hash.update(JSON.stringify(f));
    }
    assert.equal(hash.digest("hex"),digests[playVersion-6]);
  }
});

test("02–05,17,21–24,29 · fixed vs settle, pursuit, traffic, early scan and hot release", () => {
  const [a,b,c,d,e,f] = script.reps.map(rep => review(rep.play,rep.replay));
  assert.deepEqual(script.reps[0].play,script.reps[1].play);
  const m = b.film.meshReview;
  assert.deepEqual([m.gateTick,m.decision.tick,m.recognition.cueTick,m.recognition.availableTick,m.stopTick],[140,146,148,154,176]);
  assert.deepEqual(a.film.frames.slice(0,147),b.film.frames.slice(0,147));
  assert.deepEqual(a.log.slice(0,3),b.log.slice(0,3));
  const index = id => script.reps[0].play.offense.findIndex(p=>p.id===id);
  const h = index("H");
  assert.ok(b.film.frames[147].offense[h][0] < a.film.frames[147].offense[h][0]);
  assert.deepEqual(b.film.frames[176].offense[h],m.stop);
  assert.ok(a.film.frames[176].offense[h][0] > m.stop[0]+2);
  for (const id of ["X","Y","Z","RB"]) {
    const path = film => film.frames.slice(0,177).map(r=>r.offense[index(id)]);
    assert.deepEqual(path(a.film),path(b.film));
  }
  for (const {log,film} of [b,c,d]) {
    const decision = log.at(-2);
    assert.deepEqual([decision.id,decision.tick,decision.action],["H",164,"throw"]);
    assert.deepEqual(decision.window.recognition,film.meshReview.recognition);
    assert.equal(film.result.code,"incomplete");
    assert.equal(film.pass.catchRoll,b.film.pass.catchRoll);
  }
  assert.deepEqual(b.log.at(-2).window.targetPoint,m.stop);
  assert.deepEqual(c.film.meshReview.decision.pursuit,["NCB"]);
  assert.deepEqual(d.film.meshReview.decision.occupied,["WILL"]);
  for (const r of [c,d]) {
    const v = r.film.meshReview;
    assert.deepEqual([v.gateTick,v.decision.tick,v.decision.branch,v.recognition.availableTick],[129,135,"continue",156]);
    assert.ok(r.film.frames[176].offense[h][0] > v.stop[0]);
  }
  assert.deepEqual([e.log[2].tick,e.log[2].id,e.log[2].reason,e.log[3].id],[143,"H","H branch unresolved","RB"]);
  assert.equal(e.log[2].window.targetPoint,undefined);
  assert.equal(e.film.meshReview.recognition.availableTick,154);
  assert.equal(e.film.result.code,"throwaway");
  assert.equal(f.film.meshReview.decision,undefined);
  assert.deepEqual(f.film.meshReview.release,{tick:108,target:"RB"});
  assert.ok(f.log[0].override);
  const old = simulate(script.reps[5].play,{seed:27,playVersion:8});
  assert.deepEqual(f.film.pass,old.pass);
  assert.deepEqual(f.film.frames,old.frames);
});

for (const side of ["left","right"]) for (const seed of [0,27]) {
  test("07,32 · gate follows real cross on " + side + " HS hash, seed " + seed, () => {
    const p = setup("cover3",side);
    const {film} = review(p,{seed});
    const {gateTick,decision,gate} = film.meshReview;
    const expected = side==="left" ? seed ? 129 : 133 : seed ? 140 : 145;
    assert.equal(gateTick,expected);
    const positions = film.frames[gateTick].offense;
    const at = id => positions[p.offense.findIndex(r=>r.id===id)][0];
    assert.ok(at("H")>=gate[0] && at("H")>at("Y"));
    assert.equal(gate[0],atCenter(p)+1.5);
    assert.equal(decision.tick,gateTick+6);
    assert.equal(decision.branch,(side==="left")===!seed ? "settle" : "continue");
    function atCenter(play) { return play.offense.find(r=>r.id==="C").x; }
  });
}

test("19,25,30 · actual jam, blocking, drawing, other assignments and legacy coverage keep v8 movement", () => {
  const drawn = setup("cover3"), block = structuredClone(drawn), chip = structuredClone(drawn);
  drawn.offense.find(p=>p.id==="H").path[1][0]-=.5;
  block.offense.find(p=>p.id==="H").kind="block";
  chip.offense.find(p=>p.id==="Y").chipTarget="auto";
  for (const play of [drawn,block,chip,setup("pressOne"),{...setup("cover3"),qbResponse:"escape"},
    ...["stick","verts","tripsRGlanceRPO","rbScreen","duo"].map(c=>setup("cover3","left",c))]) {
    const v8 = simulate(play,{seed:27,playVersion:8});
    const {film} = review(play);
    assert.ok(film.meshReview.exclusion);
    if (play.defenseCall==="pressOne") assert.ok(film.events.some(e=>/jammed H/.test(e.text)));
    for (const key of ["frames","events","result","reads","rpo"]) assert.deepEqual(film[key],v8[key]);
  }
  assert.ok(review(setup("cover1"),{coverageVersion:17}).film.meshReview.exclusion);
});

test("37 · labels, v19 binding order and opt-in pursuit leave evidence and gameplay intact", () => {
  const p = setup("cover1");
  const profiles = [{slot:"MIKE",revision:1,athleteId:"sim-1",delayTicks:18},
    {slot:"NCB",revision:2,athleteId:"sim-2",speedFactor:.85}];
  const a = review(p,manExperiment(p,profiles));
  const b = review({...p,offenseLabel:{id:"custom",name:"Cross"}},{...manExperiment(p,profiles.toReversed()),runFitVersion:12});
  assert.deepEqual(a.log,b.log);
  for (const key of ["frames","meshReview","result"]) assert.deepEqual(a.film[key],b.film[key]);
});
test("34–36,38 · diagnostics, headless, worker, practice, restored calls, drives and staff films", async () => {
  const library = {calls:[],scripts:[],plans:[]};
  const bytes = serializePractice(script);
  const imported = importPractice(JSON.parse(bytes));
  const setups = [], expected = [], groups = [];
  for (const rep of imported.reps) {
    const p = setupPracticeRep(imported,rep);
    const { log,film } = review(p,rep.replay);
    const ordinary = simulate(p,rep.replay);
    const attacked = simulate(p,{...rep.replay,onMeshDecision(m) { m.stop?.fill(-1); if (m.decision) m.decision.evidence.defenders.length = 0; }, onQBDecision(d) {
      if (d.evidence) d.evidence.tick = -1;
      if (d.window?.targetPoint) d.window.targetPoint.fill(-99);
      d.permitted?.reverse();
    }});
    assert.deepEqual(ordinary,film);
    assert.deepEqual(attacked,film);
    const batch = review(p,{...rep.replay,recordFrames:false});
    assert.deepEqual(batch.log,log);
    assert.deepEqual(batch.film.meshReview, film.meshReview);
    assert.deepEqual(batch.film.result,film.result);
    assert.deepEqual(batch.film.reads,film.reads);
    assert.equal(log.filter(d => d.action === "release").length,film.pass ? 1 : 0);
    const {drive} = applyDriveSnap(newDrive(p),p,film.result,film.replay);
    const data = serializePlaybookBackup({ ...library, scripts:[imported],
      calls:[{kind:"offense",name:"Scout",id:"test",play:p}] },{draft:p,drive,grid:.5});
    const backup = mergePlaybookBackup(JSON.parse(data),library);
    const entry = backup.workspace.drive.entries[0];
    assert.deepEqual(simulate(entry.setup,driveReplayOptions(entry)),film);
    const restored = backup.library.calls[0].play;
    assert.deepEqual(captureInstallFilm(restored,simulate(restored,rep.replay)), captureInstallFilm(p,film));
    assert.deepEqual(backup.library.scripts[0], imported);
    setups.push(p);
    expected.push(film.result);
  }
  await executeAnalysis({setups,seeds:[27],replays:imported.reps.map(r => r.replay)},{
    running:()=>true,onProgress(){},onGroup(i,reps){groups[i]=reps[0].result;}
  });
  assert.deepEqual(groups,expected);
  imported.reps[1].replay.playVersion = 10;
  assert.equal(importPractice(JSON.parse(serializePractice(imported))),null);
});

test("26 · real Y chip vs RE chuck preserves fixed timing and strict readiness", () => {
  for (const chip of [true,false]) {
    const p = setup("chuckThree","left","chipFlood");
    if (!chip) delete p.offense.find(r=>r.id==="Y").chipTarget;
    const old = simulate(p,{playVersion:8,seed:27});
    const f = review(p).film;
    const event = f.events.find(e=>e.technique === (chip ? "chip" : "chuck"));
    assert.equal(Math.round(event.time*60),chip ? 11 : 25);
    assert.equal(Math.round(f.reads.time*60),chip ? 141 : 152);
    assert.deepEqual(f.frames,old.frames);
    assert.deepEqual(f.reads,old.reads);
  }
});

test("27–28 · off leverage preserves the release, NCB cannot anticipate a drawn second break", () => {
  for (const pivot of [false,true]) {
    const [a,b] = [-1,1].map(side=>{
      const p = setup("cover1"), log = [];
      const h = p.offense.find(r=>r.id==="H"), n = p.defense.find(r=>r.target==="H");
      if (pivot) h.path = [[h.x,2],[h.x+1,3],side<0 ? [h.x+7,9] : [h.x+1,15]];
      else Object.assign(n,{fixedAlignment:true,x:h.x+2*side,y:5});
      const {frames} = review(p,{onManRead:r=>{if (r.id==="NCB") log.push(r);}}).film;
      return {log,path:frames.map(f=>f.offense[p.offense.indexOf(h)]),corner:frames[0].defense[p.defense.indexOf(n)]};
    });
    if (!pivot) {
      assert.equal(b.corner[0]-a.corner[0],4);
      assert.deepEqual(a.path,b.path);
    } else {
      assert.deepEqual(a.path.slice(0,42),b.path.slice(0,42));
      assert.notDeepEqual(a.path[42],b.path[42]);
      assert.deepEqual(a.log.slice(0,48),b.log.slice(0,48));
      assert.notDeepEqual(a.log[48].intent,b.log[48].intent);
      assert.equal(Math.round(a.log[48].availableAt*60),49);
    }
  }
});

test("31 · the same release tick and catch roll allow different arrival gaps, and a clean hot catch stands", () => {
  const [a,b,,,,f] = script.reps.map(rep=>review(rep.play,rep.replay).film);
  function gap(film) {
    const frame = film.frames[Math.ceil(film.pass.end*60)] ?? film.frames.at(-1);
    const [x,y] = frame.offense[script.reps[0].play.offense.findIndex(p=>p.id===film.pass.id)];
    return Math.min(...frame.defense.map(([u,v])=>Math.hypot(u-x,v-y)));
  }
  assert.equal(a.pass.start,b.pass.start);
  assert.equal(a.pass.catchRoll,b.pass.catchRoll);
  assert.ok(gap(a)<1 && gap(b)>2.5 && gap(f)>10);
  assert.equal(a.result.title,"Pass broken up");
  assert.equal(b.result.title,"Incomplete pass");
  assert.equal(f.result.code,"complete");
});
