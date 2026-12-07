import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { executeAnalysis } from "../dist/analysis-jobs.js";
import { importPractice, setupPracticeRep } from "../dist/practice.js";
import { scoutAssignments } from "../dist/scout-card.js";
import { createPlay, simulate, STEP } from "../dist/simulation.js";
import { applyDriveSnap, applyHash, driveReplayOptions, newDrive, RPO_KEEP_PLAY_VERSION } from "../dist/situation.js";

const file = new URL("../docs/examples/zone-read-bubble-coach-review.json", import.meta.url);
const script = importPractice(JSON.parse(readFileSync(file, "utf8")));
const frame = (film, time) => film.frames[Math.round(time / STEP)];
const player = (setup, team, id) => setup[team].find(item => item.id === id);
const position = (setup, film, team, id, time) => frame(film, time)[team][setup[team].findIndex(item => item.id === id)];
const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

function checkBubbleFlight(setup, film) {
  const { pass } = film;
  assert.ok(pass.start >= film.rpo.time + .12 && pass.start < .80);
  assert.ok(pass.origin[1] < pass.targetPoint[1] && pass.targetPoint[1] < 0);
  const time = pass.start + 5 * STEP;
  const fraction = (time - pass.start) / (pass.end - pass.start);
  const flight = pass.origin.map((point, axis) => point + (pass.targetPoint[axis] - point) * fraction);
  assert.ok(distance(frame(film, time).ball, flight) < 1e-6);
  assert.ok(distance(frame(film, time).ball, position(setup, film, "offense", "RB", time)) > 1);
}

for (const [index, hash, side, edge, apex, target, corner] of [
  [0, "left", 1, "RE", "SS", "Y", "RCB"], [3, "right", -1, "LE", "NCB", "H", "LCB"]
]) {
  test(`Zone Read Bubble gives, keeps or throws from the same mesh on the ${hash} high school hash`, () => {
    const reps = script.reps.slice(index, index + 3);
    const setups = reps.map(rep => setupPracticeRep(script, rep));
    const [give, keep, pull] = setups.map((setup, i) => simulate(setup, reps[i].replay));
    assert.deepEqual([give.rpo.decision, keep.rpo.decision, pull.rpo.decision], ["give", "keep", "pull"]);
    for (const [i, film] of [give, keep, pull].entries()) {
      const setup = setups[i];
      assert.equal(setup.hash, hash);
      assert.equal(setup.hashProfile, "hs");
      assert.equal(reps[i].replay.seed, reps[0].replay.seed);
      assert.equal(reps[i].replay.playVersion, RPO_KEEP_PLAY_VERSION);
      assert.equal(film.rpo.edge, edge);
      assert.equal(film.rpo.key, apex);
      assert.equal(film.rpo.time, .60);
      for (const time of [.16, .32, .48, .58]) {
        const ballAndBacks = (source, snap) => [frame(snap, time).ball, ...["QB", "RB"].map(id => position(source, snap, "offense", id, time))];
        assert.deepEqual(ballAndBacks(setup, film), ballAndBacks(setups[0], give));
      }
      const throughRelease = film.frames.slice(0, Math.round((film.pass?.start ?? .60) / STEP) + 1);
      const blocked = throughRelease.flatMap(frame => frame.blocks.map(([, defender]) => setup.defense[defender].id));
      assert.ok(blocked.length > 0);
      assert.ok(!blocked.includes(edge) && !blocked.includes(apex));
      assert.ok(film.runLine.combos.every(combo => ![edge, apex].includes(combo.down) && ![edge, apex].includes(combo.backer)));
    }

    assert.deepEqual(frame(give, .60).ball, position(setups[0], give, "offense", "RB", .60));
    assert.equal(give.result.scorer, "RB");
    assert.deepEqual(frame(keep, .60).ball, position(setups[1], keep, "offense", "QB", .60));
    assert.deepEqual(frame(keep, 1.05).ball, position(setups[1], keep, "offense", "QB", 1.05));
    assert.ok((frame(keep, 1.05).ball[0] - frame(keep, .60).ball[0]) * side > 2);
    assert.equal(keep.result.scorer, "QB");
    assert.equal(keep.pass, null);
    assert.equal(pull.isRun, false);
    assert.equal(pull.pass.receiver.player.id, target);
    checkBubbleFlight(setups[2], pull);
    assert.ok(pull.events.some(event => event.time === .60 && event.fit?.id === edge && event.text.includes("closed on the back")));
    assert.ok(pull.events.some(event => event.time === .60 && event.fit?.id === apex && event.text.startsWith("RPO pull to throw")));

    const cards = scoutAssignments(setups[2], reps[2].replay).blocks.filter(([name]) => name === "QB");
    assert.equal(cards.length, 2);
    assert.match(cards[0][1], /at the mesh · give or keep/);
    assert.match(cards[1][1], /on the pull · keep or throw the bubble/);
  });

  test(`the ${hash}-hash edge hold takes precedence and a covered bubble leaves the keeper`, () => {
    const pullRep = script.reps[index + 2];
    const pullSetup = setupPracticeRep(script, pullRep);
    const hold = structuredClone(pullSetup);
    player(hold, "defense", edge).delay = .95;
    const heldFilm = simulate(hold, pullRep.replay);
    assert.equal(heldFilm.rpo.decision, "give");
    assert.deepEqual(position(hold, heldFilm, "defense", edge, .60), position(hold, heldFilm, "defense", edge, 0));
    assert.ok(heldFilm.rpo.inside > .65 && heldFilm.rpo.downhill > .55);
    assert.equal(heldFilm.pass, null);

    const bubble = player(pullSetup, "offense", target);
    Object.assign(player(pullSetup, "defense", corner), { x: bubble.x, y: 1.5, kind: "man", target, fixedAlignment: true, path: [] });
    const covered = simulate(pullSetup, pullRep.replay);
    assert.equal(covered.rpo.edge, edge);
    assert.equal(covered.rpo.key, apex);
    assert.equal(covered.rpo.decision, "keep");
    assert.match(covered.rpo.cue, /Coverage closed the bubble/);
    assert.equal(covered.pass, null);
  });
}

test("the option edge can be a stand-up linebacker and stays separate from the apex", () => {
  const setup = createPlay("tripsRReadBubbleRPO", "under34SamFire");
  applyHash(setup, "left", "hs");
  const film = simulate(setup, { seed: 27 });
  assert.equal(film.rpo.edge, "NCB");
  assert.notEqual(film.rpo.key, film.rpo.edge);
  assert.ok(film.events.some(event => event.time === 0 && event.fit?.id === "NCB" && event.text.includes("for the give or keep")));
});

test("the original bubble throw follows the pass for new plays and retains old decisions", () => {
  for (const hash of ["left", "right"]) {
    const setup = createPlay("tripsRBubbleRPO", "overload");
    applyHash(setup, hash, "hs");
    const old = simulate(setup, { seed: 27, playVersion: 4 });
    const film = simulate(setup, { seed: 27 });
    assert.equal(film.rpo.decision, "pull");
    assert.deepEqual(film.rpo, old.rpo);
    assert.deepEqual(film.result, old.result);
    checkBubbleFlight(setup, film);
    const time = old.pass.start + 5 * STEP;
    assert.deepEqual(frame(old, time).ball, position(setup, old, "offense", "RB", time));
  }
});

test("batch review distinguishes all three RPO answers and a counted keep opens the same film", async () => {
  const setups = script.reps.slice(0, 3).map(rep => setupPracticeRep(script, rep));
  const selections = [];
  const ready = await executeAnalysis({ kind: "matchups", setups, seeds: [27] }, {
    running: () => true, onProgress: () => {}, onGroup: (_, [rep]) => selections.push(rep.rpoDecision)
  });
  assert.equal(ready, true);
  assert.deepEqual(selections, ["give", "keep", "pull"]);

  const keep = setups[1];
  const film = simulate(keep, script.reps[1].replay);
  const { drive } = applyDriveSnap(newDrive(keep), keep, film.result, film.replay);
  const [entry] = drive.entries;
  const reopened = simulate(entry.setup, driveReplayOptions(entry));
  assert.deepEqual(reopened.rpo, film.rpo);
  assert.deepEqual(reopened.frames, film.frames);
});
