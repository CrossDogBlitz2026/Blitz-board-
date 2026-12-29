import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import test from "node:test";
import { qbObservations } from "../dist/qb-observations.js";
import { simulate, createPlay, STEP } from "../dist/simulation.js";
import { applyHash, applyDriveSnap, newDrive, driveReplayOptions, OBSERVED_QB_PLAY_VERSION, PLAY_VERSION } from "../dist/situation.js";
import { importPractice, serializePractice, setupPracticeRep, practiceReplay } from "../dist/practice.js";
import { serializePlaybookBackup, mergePlaybookBackup } from "../dist/playbook-backup.js";
import { captureInstallFilm } from "../dist/staff-install.js";
import { executeAnalysis } from "../dist/analysis-jobs.js";
import { manExperiment } from "../dist/man-profile.js";
import { EDGE_EXAMPLES, installEdge } from "../dist/edge-profile.js";

const script = importPractice(JSON.parse(readFileSync(new URL("../docs/examples/qb-vision-review.json", import.meta.url))));
function setup(call, defense, side = "left") {
  const p = createPlay(call, defense);
  applyHash(p,side,"hs");
  return p;
}
function review(play, options = {}) {
  const log = [];
  const film = simulate(play, { seed:27, playVersion:OBSERVED_QB_PLAY_VERSION, ...options, onQBDecision: e => log.push(e) });
  assert.ok(film.qbPolicy.active);
  return { log, film };
}
const tick = t => Math.round(t / STEP);

test("03, 12, 14–15, 23 · pinned pressure timing, SS rotation, lane obstruction and physical sack", () => {
  const [a,b,c,d,e,f] = script.reps.map(rep => review(rep.play,rep.replay));
  assert.deepEqual(a.film.frames.slice(0,76), b.film.frames.slice(0,76));
  assert.deepEqual([a.log[0].tick,b.log[0].tick],[75,82]);
  const hot = b.log[0];
  assert.deepEqual([hot.id,hot.override,hot.pressureTick,hot.pressureAvailable,hot.commitTick], ["RB",true,75,81,82]);
  assert.deepEqual(b.film.reads.pressureRead,{key:"RE",cueTick:75,availableTick:81});
  assert.deepEqual([hot.window.cueTick,hot.window.availableTick],[76,82]);
  assert.equal(hot.evidence.presentation,"two-high");
  assert.equal(b.film.pressure,null);
  assert.deepEqual(b.film.frames[0].defense,c.film.frames[0].defense);
  const ss = script.reps[2].play.defense.findIndex(d => d.id === "SS");
  assert.ok(b.film.frames[76].defense[ss][1] > 16 && c.film.frames[76].defense[ss][1] < 4);
  assert.equal(c.log[0].id,"RB");
  assert.equal(d.log[0].reason,"Throwing lane closed");
  assert.equal(d.log[0].window.obstruction,"DT");
  assert.ok(d.log[0].window.separation > 3.5 && d.log[0].window.lane > .7);
  assert.deepEqual(e.log.map(r => [r.tick,r.action,r.evidence.cueTick]),[[108,"end",102]]);
  assert.equal(e.film.result.code,"sack");
  assert.equal(tick(e.film.pressure.time),96);
  assert.equal(e.film.pass,null);
  assert.deepEqual(e.film.reads.reads,[]);
  assert.equal(f.log[1].reason,"Strict read 2 · viable window");
  assert.equal(f.film.result.code,"incomplete");
});

test("14, 18 · a lost pressure cue cannot leak through live geometry before the recorded sack", () => {
  const { play, replay } = script.reps[4];
  const film = simulate(play, replay);
  const qb = play.offense.findIndex(player => player.id === "QB");
  const ids = play.defense.map(player => player.id);
  const full = qbObservations(ids);
  const interrupted = qbObservations(ids);
  const sack = tick(film.duration);
  assert.equal(film.result.code, "sack");
  assert.equal(sack, 108);
  assert.deepEqual(film.reads.pressureRead, { key: "RE", cueTick: 82, availableTick: 88 });

  // Replay the same physical track twice. Suppress only the observation
  // of RE from cue 82 through 102, then restore it before the sack.
  for (let t = 0; t <= sack; t++) {
    const frame = film.frames[t];
    const defense = play.defense.map((player, i) => ({ player, pos: frame.defense[i] }));
    full.capture(t, defense);
    const missing = t >= 82 && t <= 102;
    interrupted.capture(t, missing ? defense.filter(d => d.player.id !== "RE") : defense);
    const origin = frame.offense[qb];
    const normal = full.pocket(t, origin, play.qbResponse);
    const lost = interrupted.pocket(t, origin, play.qbResponse);
    assert.equal(lost.hot, false);
    if (t < 88) {
      assert.deepEqual(interrupted.delivered(t), full.delivered(t));
      assert.deepEqual(lost, normal);
    } else {
      assert.equal(normal.hot, true);
      assert.equal(normal.key, "RE");
      assert.equal(lost.unknown, true);
      assert.equal(interrupted.delivered(t), null);
    }
  }
});

test("24–27 · conventional passes retain installed order with no automatic high-low rule", () => {
  for (const [call, def, ids, ticks] of [
    ["smash","cover1",["Y"],[107]], ["smash","cover3",["Y"],[107]],
    ["flood","cover3",["Y","Z"],[119,140]], ["flood","cover1",["Y"],[119]],
    ["mesh","cover1",["H","Y"],[108,129]], ["mesh","cover3",["H","Y"],[108,129]]
  ]) {
    const {log} = review(setup(call,def));
    for (const [i,id] of ids.entries()) {
      assert.equal(log[i].current,id);
      assert.equal(log[i].tick,ticks[i]);
      assert.equal(log[i].window.cueTick,ticks[i]-6);
      assert.ok(log[i].permitted.includes(id));
    }
  }
});

test("28, 31 · excluded shots, runs, screens, action and option systems disclose exclusion and preserve gameplay", () => {
  for (const [call,reason] of [["verts","shot"],["rbScreen","Designed screen"],["boot","action"],
    ["tripsRGlanceRPO","RPO"],["tripsRBubbleRPO","RPO"],["duo","run"]]) {
    const p = setup(call,"cover3");
    for (const seed of [0,27]) {
      const old = simulate(p,{seed});
      const f = simulate(p,{seed,playVersion:8,onQBDecision: () => assert.fail("Excluded decision")});
      assert.deepEqual(f.qbPolicy,{ requested:"strict-delivered", active:false, exclusion:reason });
      for (const key of ["frames","events","reads","rpo","result"]) assert.deepEqual(f[key],old[key]);
    }
  }
});

test("29–30 · conversion, pressure exit and discard use the available pocket", () => {
  for (const down of [3,4]) {
    const p = { ...setup("stick","cover3"), down, toGo:10 };
    const { log,film } = review(p);
    assert.equal(log[0].reason,"Short of the marker");
    assert.equal(film.pass.id,"Z");
    assert.equal(log.at(-2).commitTick,152);
    assert.ok(film.pass.canConvert);
    const other = review({ ...setup("stick","crossdog"), down, toGo:10 });
    if (down === 3) assert.equal(other.film.pass.id,"RB");
    else assert.equal(other.film.result.code,"sack");
  }
  const p = { ...setup("yCross","cover3"), qbResponse:"escape", down:4, toGo:28 };
  const { film, log } = review(p);
  const e = log.at(-1).evidence;
  assert.deepEqual([e.cueTick,e.availableTick,tick(film.scramble.start),film.scramble.side],[146,152,152,1]);
  const qb = p.offense.findIndex(o => o.id === "QB");
  const [x,y] = film.frames[e.tick].offense[qb];
  const gap = (x,y) => Math.min(...film.frames[e.cueTick].defense.map(([a,b]) => Math.hypot(a-x,b-y)));
  const score = s => .64 * gap(x+s*6.55,y-.18) + .36 * gap(x+s*8.35,-.15);
  assert.ok(score(1) > score(-1));
  assert.ok(e.range <= 3.65);
  const discard = setup("stick","cover3");
  for (const o of discard.offense) if (o.id !== "QB" && o.kind === "route") o.path = [];
  const end = review(discard);
  assert.equal(end.film.result.code,"throwaway");
  assert.equal(end.film.reads.tick,152);
  assert.ok(end.film.reads.evidence.range <= 4);
});

test("32 · 96 whole film digests from 50ab236, including replay settings, passes and final state", () => {
  assert.equal(PLAY_VERSION,6);
  assert.equal(practiceReplay().playVersion,6);
  for (const [playVersion,expected] of [
    [6,"ae1837c6dfe064eb309ba7a6d0b4510d6230444db98a653f391ebc51cef9ef3d"],
    [7,"aa06f2a199d8c1358ba812b08fa8a4fe70027b836a827150e3d8a5f3bc8d29e9"]
  ]) {
    const hash = createHash("sha256");
    for (const call of ["stick","yCross","mesh","drive"]) for (const def of ["under34Press","cover3","crossdog"])
      for (const side of ["left","right"]) for (const seed of [0,27])
        hash.update(JSON.stringify(simulate(setup(call,def,side),{playVersion,seed})));
    assert.equal(hash.digest("hex"),expected);
  }
});

test("33, 37 · reordered athlete bindings, edge metadata and pursuit opt-in preserve decisions", () => {
  const p = setup("stick","cover1");
  const profiles = [{slot:"MIKE",revision:1,athleteId:"sim-1",delayTicks:18},
    {slot:"NCB",revision:2,athleteId:"sim-2",speedFactor:.85}];
  const a = review(p,manExperiment(p,profiles));
  const b = review(p,manExperiment(p,profiles.toReversed()));
  assert.deepEqual(a,b);
  const withEdge = installEdge(p,EDGE_EXAMPLES[0],{replace:true});
  const c = review(withEdge,{ ...manExperiment(p,profiles),runFitVersion:12 });
  assert.deepEqual(c.log,a.log);
  assert.deepEqual(c.film.frames,a.film.frames);
});

for (const hash of ["left","right"]) for (const seed of [0,27]) {
  test("34 · Stick on " + hash + " HS hash, seed " + seed + " preserves progression and hot permissions", () => {
    const {log} = review(setup("stick","under34Press",hash),{seed});
    assert.deepEqual(log.map(d => [d.action,d.id]),[["advance","Y"],["throw","H"],["release","H"]]);
    assert.equal(log[0].tick,seed ? 89 : 81);
    assert.equal(log[1].tick,seed ? 110 : 102);
    const p = setup("stick","crossdog",hash);
    const other = review(p,{seed});
    assert.equal(other.film.pass.id,seed ? "RB" : "Y");
    const kept = review({...p,protection:"back"},{seed});
    assert.ok(!kept.log.some(d => d.override));
  });
}

test("35–36, 38–39 · diagnostics, headless, worker, practice, restored calls, drives and staff films", async () => {
  const library = {calls:[],scripts:[],plans:[]};
  const bytes = serializePractice(script);
  const imported = importPractice(JSON.parse(bytes));
  const setups = [], expected = [], groups = [];
  for (const rep of imported.reps) {
    const p = setupPracticeRep(imported,rep);
    const { log,film } = review(p,rep.replay);
    const ordinary = simulate(p,rep.replay);
    const attacked = simulate(p,{...rep.replay,onQBDecision(d) {
      if (d.evidence) d.evidence.tick = -1;
      if (d.window?.targetPoint) d.window.targetPoint.fill(-99);
      d.permitted?.reverse();
    }});
    assert.deepEqual(ordinary,film);
    assert.deepEqual(attacked,film);
    const batch = review(p,{...rep.replay,recordFrames:false});
    assert.deepEqual(batch.log,log);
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

test("40 · a previously obstructed hot lane clears at the next scan and the modeled pass still misses", () => {
  const {log,film} = review(setup("stick","cover3"));
  const hold = log.find(d => d.hotRejected);
  assert.deepEqual([hold.tick,hold.hotRejected,hold.hotWindow.cueTick],[124,"RB",118]);
  assert.ok(hold.hotWindow.lane >= .47);
  const decision = log.at(-2);
  assert.deepEqual([decision.tick,decision.id,decision.window.cueTick],[131,"RB",125]);
  assert.ok(decision.window.lane < .47 && decision.override);
  assert.equal(film.result.code,"incomplete");
});
