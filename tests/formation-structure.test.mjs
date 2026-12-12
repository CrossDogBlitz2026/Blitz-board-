import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { inspectFormation } from "../dist/formation-inspection.js";
import { createPlay, simulate } from "../dist/simulation.js";
import { applyHash } from "../dist/situation.js";
import { matchReceiver } from "../dist/motion.js";
import { runFitPlan } from "../dist/run-fits.js";
import { coveragePlan } from "../dist/coverage.js";
import { executeAnalysis } from "../dist/analysis-jobs.js";
import { importPractice, serializePractice, setupPracticeRep } from "../dist/practice.js";
import { mergePlaybookBackup, serializePlaybookBackup } from "../dist/playbook-backup.js";
import { captureInstallFilm } from "../dist/staff-install.js";

const load = name => importPractice(JSON.parse(readFileSync(new URL("../docs/examples/" + name + "-review.json", import.meta.url))));
const script = load("formation-structure");
const slot = (p, id) => [...p.offense, ...p.defense].find(o => o.id === id);
const snap = p => inspectFormation(p).snap;
const sample = (play, film, stage) => inspectFormation(play, { frame: film.frames[0], motion: film.motion, replay: film.replay, stage });
const pin = i => {
  const { play, replay } = script.reps[i];
  return sample(play, simulate(play, replay));
};
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, a + " vs " + b);

test("01–06, 13, 27 · practice pins separate space, distribution, protection and actual coverage checks", () => {
  const [a, b, c, d, e] = [0, 1, 2, 3, 4].map(pin);
  assert.deepEqual([a.personnel, a.snap.count, a.snap.unnumbered], ["11", [2, 2], ["RB"]]);
  assert.deepEqual([a.snap.passing, a.snap.protection.declared, a.snap.protection.direction], ["tie", "WILL", "right"]);
  for (const { snap: s } of [b, c]) {
    assert.deepEqual([s.passing, s.distribution, s.check], ["right", "3×1", "Right trips · Poach check"]);
    assert.deepEqual([s.protection.declared, s.protection.point, s.protection.direction], [null, "WILL", "left"]);
  }
  assert.deepEqual([b.snap.space.field, c.snap.space.boundary], ["right", "right"]);
  assert.ok(c.snap.right.span < b.snap.right.span);
  assert.deepEqual([d.personnel, d.snap.right.receivers[1].position, d.snap.empty], ["00", "WR", true]);
  assert.deepEqual([d.snap.distribution, e.snap.distribution], ["3×2", "3×2"]);
  assert.deepEqual([d.snap.check, e.snap.check], ["3×1 absent · Quarters rules", "Right bunch · Box check"]);
  assert.equal(snap(createPlay("emptyRStick", "stubbie")).check, "3×1 absent · Quarters rules");
});

test("07–10 · lateral span controls Box independently of depth, tied splits preserve board order", () => {
  const play = createPlay("bunchRSpot", "box");
  const [inside, mid, outside] = ["Y", "H", "Z"].map(id => slot(play, id));
  inside.x = 8;
  mid.x = 11;
  for (const width of [7.24, 7.25, 7.26, 13]) {
    outside.x = 8 + width;
    const s = snap(play);
    close(s.right.span, width);
    assert.equal(s.right.bunch, width <= 7.25);
    assert.equal(s.check, width <= 7.25 ? "Right bunch · Box check" : "Bunch absent · Quarters rules");
  }
  outside.x = 15.25;
  const before = snap(play);
  mid.y = -4;
  const after = snap(play);
  assert.equal(after.check, before.check);
  assert.ok(after.right.stagger > before.right.stagger);
  mid.x = outside.x;
  const { receivers } = snap(play).right;
  assert.deepEqual(receivers.slice(0, 2).map(p => [p.id, p.number, p.tied]), [["H", 1, true], ["Z", 2, true]]);
  close(receivers[0].nearest, Math.abs(mid.y - outside.y));
});

test("11–12 · central, offset and split back thresholds, including both exact edges", () => {
  const p = createPlay("doublesMeshRail", "quarters");
  for (const x of [1.99, 2, 2.01]) {
    slot(p, "H").x = -x;
    assert.equal(snap(p).left.receivers.length, x < 2 ? 1 : 2);
  }
  for (const [x, y, split] of [[0,-5,false],[3,-3.11,false],[3,-3.1,false],[3,-3.09,true],[5.99,-5,false],[6,-5,true]]) {
    Object.assign(slot(p, "RB"), { x, y });
    const s = snap(p);
    assert.equal(s.empty, split);
    assert.equal(s.unnumbered.includes("RB"), !split);
    close(s.backs.find(b => b.id === "RB").distanceToQB, Math.hypot(x, y + 5));
  }
});

test("14–17 · distinguish hash, actual ball, center, TE surface and the two passing keys", () => {
  const p = createPlay("doublesMeshRail", "poach");
  assert.equal(snap(p).space.field, null);
  applyHash(p, "right", "hs");
  Object.assign(slot(p, "SS"), { matchRule: "lock", match: "strong3" });
  const s = snap(p);
  assert.deepEqual([s.passing, s.coverageSide, s.matchSide, s.strong3], ["tie", "left", "right", null]);
  assert.equal(coveragePlan(p).jobs.get("SS").target, undefined);
  assert.equal(matchReceiver("strong3", { left: [{}, {}, {id:"L"}], right: [{}, {}, {id:"R"}] }), "R");
  const frame = simulate(p, { seed: 0 }).frames[0];
  const x = slot(p, "C").x;
  frame.offense[p.offense.findIndex(o => o.id === "C")][0] += .3;
  const { space } = inspectFormation(p, { frame }).snap;
  assert.equal(space.discrepancy, true);
  close(space.ballX, x);
  close(space.center, x + .3);
  close(slot(p, "C").x, x);
  Object.assign(slot(p, "Y"), { x: slot(p, "LT").x - 1.6, y: -.35 });
  Object.assign(slot(p, "X"), { x: x + 11, y: -1.5 });
  slot(p, "H").x = x + 7;
  const t = snap(p);
  assert.deepEqual([t.count, t.passing, t.space.boundary, t.surface, t.frontSide], [[1,3],"right","right","left","left"]);
  assert.equal(coveragePlan(p).jobs.get("SS").target, t.strong3);
  assert.equal(t.strong3, "H");
});

test("18–22, 36 · actual C/D landmarks, wing depth and exact TE attachment boundaries on both sides", () => {
  const f = pin(5).snap, g = pin(6).snap;
  assert.deepEqual([f.surface, g.surface, g.frontSide], ["right","tie","right"]);
  assert.ok(f.gaps.dRight && !("dRight" in g.gaps));
  assert.notEqual(f.gaps.cRight, g.gaps.cRight);
  const p = createPlay("aceWide", "quarters");
  assert.equal(snap(p).attached.length, 2);
  for (const [name, id, sign] of [["Left","H",-1],["Right","Y",1]]) {
    const tackle = slot(p, name[0] + "T");
    const te = slot(p, id);
    for (const dx of [2.89, 2.9, 2.91]) for (const y of [-2.81, -2.8, -2.79, -.35]) {
      Object.assign(te, { x: tackle.x + sign * dx, y });
      const s = snap(p), player = s.skills.find(o => o.id === id);
      const extended = dx <= 2.9 && y > -2.8;
      assert.equal(player.extended, extended);
      assert.deepEqual(s.gaps, runFitPlan(p).gaps);
      assert.equal("d" + name in s.gaps, extended);
      close(s.gaps["c" + name], tackle.x + sign * (extended ? dx / 2 : 1.1));
      if (extended) {
        close(s.gaps["d" + name], te.x + sign * 1.1);
        assert.equal(player.onLine, y === -.35);
        assert.equal(player.alignment, player.onLine ? "Attached TE" : "Wing");
      }
    }
  }
});

test("23–24 · eligibility evidence is separate from surface, unbalanced line does not earn invented gaps", () => {
  const p = createPlay("aceWide", "quarters");
  const y = s => s.skills.find(o => o.id === "Y");
  const first = snap(p);
  assert.equal(y(first).eligibility, "unknown");
  for (const status of ["eligible", "ineligible"]) {
    slot(p, "Z").y = status === "eligible" ? -1.5 : -.35;
    const s = inspectFormation(p, { eligibility: { Y: status } }).snap;
    assert.equal(y(s).eligibility, status);
    assert.deepEqual(s.gaps, first.gaps);
    assert.equal(y(snap(p)).eligibility, "unknown");
  }
  slot(p, "LT").x = slot(p, "RT").x + 2;
  const copy = structuredClone(p);
  assert.match(snap(p).unsupported[0], /tackle-over/);
  assert.equal(snap(p).gaps, null);
  assert.deepEqual(p, copy);
});

test("25–26 · alignment independent of call, routes, block instructions and display text", () => {
  for (const [call, base, shape] of [["pistolRead","Pistol","Singleback"],["iRightInsert","Under center","I"],
    ["aceWide","Under center","Singleback"],["doublesMeshRail","Shotgun","Offset left"]]) {
    const p = createPlay(call, "cover1");
    const s = snap(p);
    assert.deepEqual([s.base, s.shape], [base, shape]);
    Object.assign(slot(p, "X"), { label: "New", kind: "block", path: [[4, 3]] });
    p.offenseCall = call === "doublesMeshRail" ? "pistolRead" : "doublesMeshRail";
    assert.deepEqual(snap(p).geometry, s.geometry);
  }
});

test("02, 28, 36 · authored, initial, set and snap samples remain separate", () => {
  const { play, replay } = script.reps[7];
  assert.equal(inspectFormation(play).available, false);
  assert.equal(inspectFormation(play, { stage: "initial" }).snap, null);
  const film = simulate(play, replay);
  for (const stage of ["initial", "set", "snap"]) {
    const r = sample(play, film, stage);
    assert.equal(r.personnel, "11");
    assert.equal(r.planned.spot, "rightNumbers");
    assert.deepEqual(r.selected.count, stage === "initial" ? [2,2] : [1,3]);
    assert.match(r.selected.check, stage === "initial" ? /absent/ : /Poach/);
    assert.equal(r.motion.changes.some(d => d.id === "MIKE"), false);
    assert.equal(r.motion.changes.some(d => d.id === "RCB"), true);
  }
});

test("29 · jet travel, zone bump, fixed alignment and hold use actual samples, no invented set", () => {
  for (const defense of ["cover1","box"]) for (const response of ["adjust","hold"]) {
    const play = createPlay("doublesMeshRail", defense);
    play.motion = { player:"H", spot:"rightNumbers", style:"jet", response };
    const film = simulate(play, { seed: 27 });
    assert.equal(sample(play, film, "set").available, false);
    const id = defense === "cover1" ? "NCB" : "RCB";
    const { motion } = sample(play, film);
    const i = play.defense.findIndex(p => p.id === id);
    if (response === "hold") assert.deepEqual(motion.changes, []);
    else {
      const delta = motion.changes.find(p => p.id === id).dx;
      assert.ok(delta > 0);
      close(delta, film.frames[0].defense[i][0] - film.motion.frame(-film.motion.duration).defense[i][0]);
      if (defense === "box") {
        slot(play, id).fixedAlignment = true;
        assert.ok(!sample(play, simulate(play, { seed: 27 })).motion.changes.some(d => d.id === id));
      }
    }
  }
});

function compareFilm(first, second) {
  for (const key of ["frames","events","result","replay"]) assert.deepEqual(first[key], second[key]);
}

test("30–31 · no re-spacing after hash remap or football change after label-only edits", () => {
  for (const call of ["bunchRSpot","emptyRStick","emptyBunchRSwitch"]) for (const hash of ["left","right"]) {
    const p = createPlay(call, "box");
    applyHash(p, hash, "hs");
    const before = structuredClone(p);
    for (const group of [snap(p).left, snap(p).right]) for (const r of group.receivers)
      close(r.split, Math.abs(slot(p, r.id).x - slot(p, "C").x));
    assert.deepEqual(p, before);
  }
  const p = load("run-edge").reps[0].play;
  const renamed = structuredClone(p);
  renamed.offenseLabel = "Different staff call";
  renamed.edgeProfile.name = "Different edge name";
  assert.deepEqual(snap(p).geometry, snap(renamed).geometry);
  for (const seed of [0,27]) compareFilm(simulate(p, {seed}), simulate(renamed, {seed}));
});

test("32 · invalid IDs, coordinates, stage, frame and missing samples fail without mutation", () => {
  const { play, replay } = script.reps[7];
  for (const change of [p => p.offense.splice(p.offense.findIndex(o => o.id === "C"), 1),
    p => slot(p, "X").id = "Y", p => slot(p, "FS").id = "SS", p => slot(p, "H").x = NaN,
    p => slot(p, "Y").y = Infinity, p => slot(p, "QB").path = null, p => slot(p, "SS").zone = {}]) {
    const p = structuredClone(play);
    change(p);
    const copy = structuredClone(p);
    assert.equal(inspectFormation(p, { stage: "initial" }).available, false);
    assert.deepEqual(p, copy);
  }
  const { frames, motion } = simulate(play, replay);
  for (const options of [{ stage: "late", motion }, { frame: {} }, { motion: { ...motion, frame: () => null } },
    { frame: { ...frames[0], ball: [Infinity, 0] } }, { motion: { ...motion, defense: motion.defense.toReversed() } }]) {
    assert.equal(inspectFormation(play, options).available, false);
  }
  assert.equal(inspectFormation(null).available, false);
});

test("33 · match, gap and drawn overrides remain explicit and unmodified", () => {
  const p = createPlay("tripsRStick", "poach");
  Object.assign(slot(p, "FS"), { matchRule: "lock", match: "right2" });
  Object.assign(slot(p, "MIKE"), { runRole: "gap", runGap: "bLeft" });
  slot(p, "WILL").path = [[-3, 2]];
  const before = structuredClone(p);
  const { assignments } = inspectFormation(p);
  for (const [id, value] of [["FS","match lock"],["FS","key right2"],["MIKE","bLeft"],["WILL","movement path"]])
    assert.ok(assignments.find(a => a.id === id).settings.includes(value));
  assert.deepEqual(p, before);
});

test("34 · current inspection of archived and experimental films preserves both seeds and original versions", () => {
  const seen = new Set();
  for (const [name, i] of [["man-observation",0],["man-observation",1],["rip-hook",0],
    ["man-profile",2],["pursuit-motion",1],["strict-qb",1]]) {
    const { play, replay } = load(name).reps[i];
    for (const seed of [0, 27]) {
      const options = { ...replay, seed };
      const film = simulate(play, options);
      const r = sample(play, film);
      assert.deepEqual(r.versions, { coverage:18, runFit:11, blocking:8, play:6 });
      const v = r.recorded;
      seen.add([v.coverage, v.runFit, v.blocking, v.play].join("/"));
      assert.equal(v.coverage, replay.coverageVersion);
      assert.equal(film.replay.seed, seed);
      compareFilm(film, simulate(play, options));
    }
  }
  assert.deepEqual([...seen], ["16/11/8/6","17/11/8/6","18/11/8/6","19/11/8/6","17/12/8/6","17/11/8/7"]);
});

test("35 · full film, worker job, headless, saved calls, backup, practice and staff film agree after inspection", async () => {
  const bytes = serializePractice(script);
  const setups = [], expected = [];
  assert.equal(script.reps.length, 8);
  for (const rep of script.reps) {
    const p = setupPracticeRep(script, rep);
    const film = simulate(p, rep.replay);
    assert.equal(rep.replay.seed, 27);
    const card = captureInstallFilm(p, film);
    const r = sample(p, film);
    assert.equal(r.available, true);
    r.snap.gaps.cRight = -90;
    const library = { calls: [{ kind:"offense", play:p, name:"Review", id:"pin" }], scripts:[script], plans:[] };
    const saved = JSON.parse(serializePlaybookBackup(library, { draft:p, grid:.5, drive:null }));
    const restored = mergePlaybookBackup(saved, { calls:[], scripts:[], plans:[] });
    const again = simulate(restored.library.calls[0].play, rep.replay);
    compareFilm(film, again);
    assert.deepEqual(card, captureInstallFilm(p, again));
    assert.deepEqual(film.result, simulate(p, { ...rep.replay, recordFrames:false }).result);
    setups.push(p);
    expected.push(film.result);
  }
  assert.equal(serializePractice(script), bytes);
  const groups = [];
  await executeAnalysis({ setups, seeds:[27], replays:script.reps.map(r => r.replay) }, {
    running: () => true, onProgress() {}, onGroup(i, reps) { groups[i] = reps[0].result; }
  });
  assert.deepEqual(groups, expected);
});
