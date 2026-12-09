import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { importPractice, serializePractice, setupPracticeRep } from "../dist/practice.js";
import { changePersonnel, defensePath, simulate, STEP } from "../dist/simulation.js";
import { EDGE_TIGHT_END_COVERAGE_VERSION } from "../dist/situation.js";

const file = new URL("../docs/examples/edge-tight-end-coach-review.json", import.meta.url);
const script = importPractice(JSON.parse(readFileSync(file, "utf8")));
const frameAt = (film, time) => film.frames[Math.round(time / STEP)];
const linked = (links, defender, receiver) => links?.some(([id, route]) => id === defender && route === receiver);
const keyed = (film, receiver = "Y") => film.events.find(event => event.technique === "te-man" && event.time === 0
  && event.text.endsWith("keyed " + receiver + " at the snap."));
const prior = (play, replay) => simulate(play, { ...replay, coverageVersion: EDGE_TIGHT_END_COVERAGE_VERSION - 1 });

function rep(index, hash, pack, edge) {
  assert.equal(script?.reps.length, 8);
  const item = script.reps[index];
  const play = setupPracticeRep(script, item);
  assert.deepEqual([play.hash, play.hashProfile, play.ballOn, play.down, play.toGo], [hash, "hs", 30, 1, 10]);
  assert.equal(play.defensePackage, pack);
  assert.equal(item.replay.coverageVersion, EDGE_TIGHT_END_COVERAGE_VERSION);
  assert.equal(item.replay.seed, 27);
  const defender = play.defense.find(player => player.id === edge);
  const receiver = play.offense.find(player => player.id === "Y");
  assert.equal(defender.kind, "man");
  assert.equal(defender.target, receiver.id);
  assert.ok(defender.path.at(-1)[1] < -5);
  return { play, replay: item.replay, defender, receiver };
}

function positions(play, film, time, edge) {
  const frame = frameAt(film, time);
  return { defense: frame.defense[play.defense.findIndex(player => player.id === edge)],
    offense: frame.offense[play.offense.findIndex(player => player.id === "Y")] };
}

function gap({ defense, offense }) {
  return Math.hypot(defense[0] - offense[0], defense[1] - offense[1]);
}

for (const [index, hash, pack, edge] of [[0, "left", "even43", "RE"], [2, "left", "odd34", "DT"],
  [4, "right", "even43", "LE"], [6, "right", "odd34", "NCB"]]) {
  test(`the assigned edge follows the tight end through chip and release in ${pack} (${hash} HS hash)`, () => {
    const { play, replay, defender, receiver } = rep(index, hash, pack, edge);
    const film = simulate(play, replay);
    const old = prior(play, replay);
    const chip = film.events.find(event => event.technique === "chip");
    const release = film.events.find(event => event.text === "Y released into the route.");
    assert.ok(chip && release && release.time - chip.time >= .39);
    assert.ok(chip.links.every(([id]) => id !== edge));
    assert.ok(linked(chip.links, receiver.chipTarget, "Y"));
    assert.ok(linked(keyed(film)?.links, edge, "Y") && linked(release.links, edge, "Y"));
    assert.deepEqual(defensePath(defender, play.offense, play), []);
    assert.deepEqual(defensePath(defender, play.offense, { ...play, coverageVersion: 14 }), defender.path);
    assert.deepEqual(film.frames[0].defense, old.frames[0].defense);

    const holding = positions(play, film, release.time - .06, edge);
    const following = positions(play, film, release.time + .35, edge);
    assert.ok(holding.defense[1] >= .15 && gap(holding) < .95);
    assert.ok(following.defense[1] > holding.defense[1] + .65 && gap(following) < 1.05);
    assert.ok(gap(positions(play, old, release.time + .35, edge)) > 5);
    assert.ok(film.frames.slice(0, 61).every(frame => linked(frame.matches, edge, "Y")));
    assert.notEqual(film.pressure?.player.id, edge);
  });

  test(`the edge takes the same man key on an immediate TE release in ${pack} (${hash} HS hash)`, () => {
    const chip = rep(index, hash, pack, edge);
    const { play, replay } = rep(index + 1, hash, pack, edge);
    delete chip.receiver.chipTarget;
    delete chip.receiver.chipTime;
    assert.deepEqual(play, chip.play);
    assert.deepEqual(replay, chip.replay);
    const film = simulate(play, replay);
    const hold = simulate(setupPracticeRep(script, script.reps[index]), replay);
    assert.ok(linked(keyed(film)?.links, edge, "Y"));
    assert.ok(!film.events.some(event => event.technique === "chip"));
    const early = positions(play, film, .82, edge);
    const delayed = positions(play, hold, .82, edge);
    assert.ok(early.defense[1] > delayed.defense[1] + 2.5 && gap(early) < 1.04);
    assert.ok(frameAt(film, .82).matches.some(([id, target]) => id === edge && target === "Y"));
  });
}

test("a deliberately drawn man path survives the practice export and continues to set the defender's first steps", () => {
  const authored = importPractice(JSON.parse(readFileSync(file, "utf8")));
  const item = authored.reps[0];
  item.play.defense.find(player => player.id === "RE").drawnManSteps = true;
  const restored = importPractice(JSON.parse(serializePractice(authored)));
  const play = setupPracticeRep(restored, restored.reps[0]);
  const defender = play.defense.find(player => player.id === "RE");
  const film = simulate(play, item.replay);
  const old = prior(play, item.replay);
  assert.equal(defender.drawnManSteps, true);
  assert.deepEqual(defensePath(defender, play.offense, play), defender.path);
  assert.deepEqual(film.frames, old.frames);
  assert.deepEqual(film.events, old.events);
});

test("an explicitly called rush and its path still execute", () => {
  const { play, replay, defender } = rep(0, "left", "even43", "RE");
  defender.kind = "blitz";
  const film = simulate(play, replay);
  const old = prior(play, replay);
  assert.deepEqual(defensePath(defender, play.offense, play).slice(0, -1), defender.path);
  assert.ok(frameAt(film, .35).blocks.some(([, index]) => play.defense[index].id === "RE"));
  assert.ok(gap(positions(play, film, .82, "RE")) > 2);
  assert.ok(!linked(frameAt(film, .82).matches, "RE", "Y"));
  assert.deepEqual(film.frames, old.frames);
  assert.deepEqual(film.events, old.events);
});

test("an older 3–4 setup can identify a stand-up outside linebacker and a second tight end by personnel", () => {
  const { play, replay, defender } = rep(2, "left", "odd34", "DT");
  changePersonnel(play, "12", "singlebackAce");
  const second = play.offense.find(player => player.id === "H");
  assert.equal(second.position, "TE");
  delete second.position;
  delete defender.baseDefenderType;
  defender.target = second.id;
  const film = simulate(play, replay);
  assert.ok(linked(keyed(film, "H")?.links, "DT", "H"));
  assert.deepEqual(defensePath(defender, play.offense, play), []);
});
