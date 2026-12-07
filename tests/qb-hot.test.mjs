import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { importPractice, setupPracticeRep } from "../dist/practice.js";
import { createPlay, simulate, STEP } from "../dist/simulation.js";
import { applyHash, HOT_READ_PLAY_VERSION } from "../dist/situation.js";

const file = new URL("../docs/examples/qb-hot-coach-review.json", import.meta.url);
const script = importPractice(JSON.parse(readFileSync(file, "utf8")));
const hotCue = film => film.events.find(event => event.text.endsWith("checked the hot outlets."));

test("the left-hash Cover 0 hot read skips the occupied lane to RB and throws to Y", () => {
  const rep = script.reps[0];
  const play = setupPracticeRep(script, rep);
  const saved = simulate(play, { ...rep.replay, playVersion: 2 });
  const film = simulate(play, rep.replay);
  assert.equal(rep.replay.playVersion, HOT_READ_PLAY_VERSION);
  assert.equal(play.hash, "left");
  assert.equal(saved.pass.id, "RB");
  assert.ok(saved.pass.hot && saved.pass.lane > .8 && saved.pass.separation > 3.5);
  assert.equal(film.pass.start, saved.pass.start);
  assert.equal(film.pass.id, "Y");
  assert.ok(film.pass.hot && film.pass.lane < .32);
  assert.equal(film.reads.reads.find(read => read.id === "RB").note, "Defender in the throwing lane");
  assert.deepEqual(hotCue(film).links, [["LE", "QB"]]);
});

test("the QB can still take RB when the Cover 0 hot lane is clear on the right hash", () => {
  const rep = script.reps[3];
  const play = setupPracticeRep(script, rep);
  const film = simulate(play, rep.replay);
  assert.equal(play.hash, "right");
  assert.equal(rep.replay.seed, script.reps[0].replay.seed);
  assert.equal(film.pass.id, "RB");
  assert.ok(film.pass.hot && film.pass.lane < .32);
  assert.deepEqual(hotCue(film).links, [["RE", "QB"]]);
});

for (const [index, hash] of [[1, "left"], [4, "right"]]) {
  test(`the QB waits for an outlet against Cross Dog and stays on the progression with RB helping (${hash} hash)`, () => {
    const [rep, protectedRep] = script.reps.slice(index, index + 2);
    const play = setupPracticeRep(script, rep);
    const protectedPlay = setupPracticeRep(script, protectedRep);
    assert.equal(play.hash, hash);
    assert.equal(play.hashProfile, "hs");
    assert.equal(play.protection, "five");
    assert.deepEqual(protectedPlay, { ...play, protection: "back" });
    assert.deepEqual(protectedRep.replay, rep.replay);

    const film = simulate(play, rep.replay);
    const saved = simulate(play, { ...rep.replay, playVersion: 2 });
    const protectedFilm = simulate(protectedPlay, protectedRep.replay);
    const cue = hotCue(film);
    assert.deepEqual(cue.links, [["RE", "QB"]]);
    assert.match(cue.text, /Right end come free/);
    assert.equal(cue.time, saved.pass.start);
    assert.equal(saved.pass.id, "RB");
    assert.ok(saved.pass.hot && saved.pass.lane > .65);
    assert.ok(film.pass.start > cue.time);
    assert.equal(film.pass.id, "H");
    assert.ok(film.pass.hot && film.pass.lane < .32);
    assert.equal(film.reads.reads.find(read => read.id === "RB").note, "Defender in the throwing lane");

    const tick = Math.round(cue.time / STEP);
    const rightEnd = play.defense.findIndex(player => player.id === "RE");
    const rightTackle = play.offense.findIndex(player => player.id === "RT");
    assert.ok(!film.frames[tick].blocks.some(([, defender]) => defender === rightEnd));
    assert.ok(protectedFilm.frames[tick].blocks.some(([blocker, defender]) => blocker === rightTackle && defender === rightEnd));
    assert.ok(protectedFilm.events.some(event => event.text === "RB picked up Mike." && event.time < cue.time));
    assert.equal(hotCue(protectedFilm), undefined);
    assert.ok(!protectedFilm.pass.hot && protectedFilm.pass.start > film.pass.start);
    assert.equal(protectedFilm.reads.reads.find(read => read.id === "RB").note, "In protection");
  });
}

test("Film identifies the hot-read trigger after a blocker loses his rusher", () => {
  const play = createPlay("verts", "mugBuzz");
  applyHash(play, "left", "hs");
  const film = simulate(play, { seed: 2 });
  const pickup = film.events.find(event => event.text === "LG picked up Will.");
  const loss = film.events.find(event => event.text === "Will beat LG.");
  const cue = hotCue(film);
  assert.ok(pickup.time < loss.time && loss.time <= cue.time);
  assert.equal(cue.text, "QB saw Will beat the block and checked the hot outlets.");
  assert.deepEqual(cue.links, [["WILL", "QB"]]);
});
