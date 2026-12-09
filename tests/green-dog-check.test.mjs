import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { importPractice, setupPracticeRep } from "../dist/practice.js";
import { simulate, STEP } from "../dist/simulation.js";
import { EDGE_TIGHT_END_COVERAGE_VERSION, GREEN_DOG_CHECK_COVERAGE_VERSION } from "../dist/situation.js";

const file = new URL("../docs/examples/green-dog-coach-review.json", import.meta.url);
const script = importPractice(JSON.parse(readFileSync(file, "utf8")));
assert.equal(script.reps.length, 6);

const tick = time => Math.round(time / STEP);
const manOnBack = frame => frame.matches.some(([defender, target]) => defender === "DT" && target === "RB");
const greenDog = film => film.events.find(event => event.technique === "green-dog");
const hold = film => film.events.find(event => event.lineAction === "check");
const pickup = film => film.events.find(event => event.text === "RB picked up Mike and stayed in.");

function readRep(hash, offset) {
  const rep = script.reps.findIndex(entry => entry.hash === hash) + offset;
  const { replay } = script.reps[rep];
  const play = setupPracticeRep(script, script.reps[rep]);
  assert.equal(replay.coverageVersion, GREEN_DOG_CHECK_COVERAGE_VERSION);
  assert.equal(play.hash, hash);
  assert.equal(play.hashProfile, "hs");
  assert.equal(play.defensePackage, "odd34");
  assert.equal(play.protection, "check");
  return { play, replay, film: simulate(play, replay) };
}

function backBlocksMike(play) {
  const back = play.offense.findIndex(player => player.id === "RB");
  const mike = play.defense.findIndex(player => player.id === "MIKE");
  return frame => frame.blocks.some(([blocker, defender]) => blocker === back && defender === mike);
}

for (const hash of ["left", "right"]) {
  const blocks = readRep(hash, 0);
  const drops = readRep(hash, 1);
  const manOnly = readRep(hash, 2);

  test(`3–4 green dog confirms a check-release block on the ${hash} high school hash`, () => {
    const { play, replay, film } = blocks;
    const key = film.events.find(event => event.technique === "back-man" && event.links[0][0] === "DT");
    assert.deepEqual([key.time, ...key.links], [0, ["DT", "RB"]]);
    assert.deepEqual(hold(film).links, [["RB", "MIKE", true]]);
    const contact = pickup(film);
    const dog = greenDog(film);
    assert.ok(contact.time > hold(film).time + .20);
    assert.ok(dog.time - contact.time >= .10 - 1e-9);
    assert.ok(tick(dog.time) <= tick(contact.time) + 7);
    assert.equal(dog.text, "Rush OLB added to the rush after RB held the block on Mike.");
    assert.deepEqual(dog.links, [["DT", "RB"], ["MIKE", "RB"]]);

    const blocked = backBlocksMike(play);
    assert.equal(blocked(film.frames[tick(contact.time) - 1]), false);
    assert.ok(film.frames.slice(tick(contact.time), tick(dog.time) + 1).every(blocked));
    assert.ok(film.frames.slice(0, tick(dog.time)).every(manOnBack));
    assert.equal(manOnBack(film.frames[tick(dog.time)]), false);

    const edge = play.defense.findIndex(player => player.id === "DT");
    const beforeRush = tick(dog.time) - 1;
    const inRush = tick(dog.time) + 5;
    assert.deepEqual(film.frames[beforeRush].defense[edge], manOnly.film.frames[beforeRush].defense[edge]);
    assert.ok(film.frames[inRush].defense[edge][1] < manOnly.film.frames[inRush].defense[edge][1] - .5);
    assert.equal(film.rush.added, 1);
    assert.equal(film.rush.sent, manOnly.film.rush.sent + 1);

    const prior = simulate(play, { ...replay, coverageVersion: EDGE_TIGHT_END_COVERAGE_VERSION });
    assert.equal(tick(greenDog(prior).time), tick(contact.time) + 1);
  });

  test(`3–4 green dog covers the outlet when Mike drops on the ${hash} hash`, () => {
    const { play, film } = drops;
    const matchedCall = structuredClone(blocks.play);
    matchedCall.defense.find(player => player.id === "MIKE").kind = "zone";
    assert.deepEqual(play, matchedCall);
    const release = film.events.find(event => event.lineAction === "release");
    assert.equal(release.time, hold(blocks.film).time);
    assert.ok(!film.frames.some(backBlocksMike(play)));
    assert.equal(hold(film), undefined);
    assert.equal(greenDog(film), undefined);
    assert.equal(film.rush.added, 0);
    const start = tick(release.time);
    const end = start + 21;
    assert.ok(film.frames.slice(0, end + 1).every(manOnBack));
    const edge = play.defense.findIndex(player => player.id === "DT");
    const back = play.offense.findIndex(player => player.id === "RB");
    const direction = hash === "left" ? -1 : 1;
    for (const [unit, index] of [["offense", back], ["defense", edge]]) {
      assert.ok(direction * (film.frames[end][unit][index][0] - film.frames[start][unit][index][0]) > 1);
    }
  });

  test(`3–4 man on RB needs a called green dog to rush on the ${hash} hash`, () => {
    const { play, film } = manOnly;
    const matchedCall = structuredClone(blocks.play);
    delete matchedCall.defense.find(player => player.id === "DT").greenDog;
    assert.deepEqual(play, matchedCall);
    const contact = pickup(film);
    assert.equal(contact.time, pickup(blocks.film).time);
    assert.ok(backBlocksMike(play)(film.frames[tick(contact.time)]));
    assert.ok(film.frames.slice(0, tick(film.pass.start) + 1).every(manOnBack));
    assert.equal(greenDog(film), undefined);
    assert.equal(film.rush.added, 0);
  });

  test(`3–4 green dog retains the called stay-in read on the ${hash} hash`, () => {
    const play = structuredClone(blocks.play);
    play.offense.find(player => player.id === "RB").path = [];
    const film = simulate(play, blocks.replay);
    const dog = greenDog(film);
    assert.equal(dog.text, "Rush OLB added to the rush after RB stayed in.");
    assert.deepEqual(dog.links, [["DT", "RB"]]);
    assert.ok(manOnBack(film.frames[tick(dog.time) - 1]));
    assert.equal(manOnBack(film.frames[tick(dog.time)]), false);
    const blocked = backBlocksMike(play);
    assert.ok(!film.frames.slice(0, tick(dog.time) + 1).some(blocked));
    assert.equal(film.rush.added, 1);
  });
}
