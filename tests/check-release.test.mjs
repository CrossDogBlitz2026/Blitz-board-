import assert from "node:assert/strict";
import test from "node:test";
import { createPlay, simulate, STEP } from "../dist/simulation.js";
import { applyHash, TWIST_PICKUP_BLOCKING_VERSION } from "../dist/situation.js";

const at = (film, time) => film.frames[Math.round(time / STEP)];
const event = (film, text) => film.events.find(entry => entry.text === text);
const released = film => film.events.find(entry => entry.lineAction === "release");

function safetyLook(hash, drop = false) {
  const play = createPlay("aceYankee", "tampa2");
  play.protection = "check";
  const safety = play.defense.find(player => player.id === "SS");
  Object.assign(safety, { x: 1.45, y: 12.85, fixedAlignment: true });
  if (!drop) Object.assign(safety, { kind: "blitz", gap: "aRight", delay: .90 });
  applyHash(play, hash, "hs");
  return play;
}

function mikeLook(hash, depth, greenDog = false) {
  const play = createPlay("verts", "cover3");
  play.protection = "check";
  Object.assign(play.defense.find(player => player.id === "MIKE"), {
    x: 1.2, y: depth, kind: "blitz", gap: "aRight", delay: .90, fixedAlignment: true
  });
  if (greenDog) Object.assign(play.defense.find(player => player.id === "WILL"), {
    x: -2.5, y: 3.7, kind: "man", target: "RB", greenDog: true, fixedAlignment: true
  });
  applyHash(play, hash, "hs");
  return play;
}

function spot(play, frame, side, id) {
  return frame[side][play[side].findIndex(player => player.id === id)];
}

function blockedBy(play, frame, rusher) {
  return frame.blocks.filter(([, index]) => play.defense[index].id === rusher).map(([index]) => play.offense[index].id);
}

for (const hash of ["left", "right"]) {
  test(`check-release waits for the safety already coming downhill on the ${hash} HS hash`, () => {
    const play = safetyLook(hash);
    const film = simulate(play, { seed: 33 });
    const old = simulate(play, { seed: 33, blockingVersion: TWIST_PICKUP_BLOCKING_VERSION });
    const hold = event(film, "RB held his check for SS.");
    const pickup = event(film, "RB picked up SS and stayed in.");
    const early = event(old, "RB checked for pressure and released.");
    assert.ok(hold && pickup && early);
    assert.equal(hold.time, early.time);
    assert.deepEqual(hold.links, [["RB", "SS", true]]);
    const depth = time => spot(play, at(film, time), "defense", "SS")[1];
    assert.ok(depth(hold.time) > 10.5 && depth(hold.time - .15) - depth(hold.time) > 1);
    assert.deepEqual(blockedBy(play, at(film, hold.time), "SS"), []);
    assert.deepEqual(blockedBy(play, at(old, pickup.time), "SS"), []);
    assert.ok(pickup.time > hold.time + .5);
    assert.deepEqual(blockedBy(play, at(film, pickup.time), "SS"), ["RB"]);
    assert.deepEqual(pickup.links, [["RB", "SS"]]);
    assert.equal(released(film), undefined);
  });

  test(`the same back releases and is available underneath when the safety drops on the ${hash} HS hash`, () => {
    const play = safetyLook(hash, true);
    const film = simulate(play, { seed: 33 });
    const release = released(film);
    assert.ok(release?.time >= 1.12 && release.time < 1.15);
    assert.equal(release.text, "RB cleared the protection lane and released.");
    const [x, y] = spot(play, at(film, release.time), "offense", "RB");
    const [afterX, afterY] = spot(play, at(film, release.time + .5), "offense", "RB");
    assert.ok(Math.hypot(afterX - x, afterY - y) > 1.5);
    assert.equal(film.rush.sent, 4);
    assert.equal(film.pass?.receiver.player.id, "RB");
    assert.ok(film.pass.start > release.time);
  });

  test(`the back releases when the guard can take Mike on the ${hash} HS hash`, () => {
    const play = mikeLook(hash, 2.6);
    const film = simulate(play, { seed: 33 });
    const release = released(film);
    const guard = event(film, "LG picked up Mike.");
    assert.ok(release && guard);
    assert.ok(release.time < guard.time && guard.time < release.time + .15);
    assert.deepEqual(blockedBy(play, at(film, guard.time), "MIKE"), ["LG"]);
    assert.ok(!film.events.some(entry => entry.text.startsWith("RB held his check")));
  });
}

test("the green dog keys the back until check-release becomes a block", () => {
  const play = mikeLook("left", 6.8, true);
  const film = simulate(play, { seed: 33 });
  const hold = event(film, "RB held his check for Mike.");
  const pickup = event(film, "RB picked up Mike and stayed in.");
  const dog = film.events.find(entry => entry.technique === "green-dog");
  assert.ok(hold && pickup && dog && hold.time < pickup.time && pickup.time < dog.time);
  assert.ok(at(film, pickup.time - STEP).matches.some(([id, target]) => id === "WILL" && target === "RB"));
  assert.deepEqual(blockedBy(play, at(film, pickup.time), "MIKE"), ["RB"]);
  assert.equal(film.rush.added, 1);
  assert.ok(!at(film, dog.time).matches.some(([id, target]) => id === "WILL" && target === "RB"));
});

test("a check back without a release route can still pick up the late safety", () => {
  const play = safetyLook("right");
  play.offense.find(player => player.id === "RB").path = [];
  const film = simulate(play, { seed: 33 });
  const pickup = event(film, "RB picked up SS.");
  assert.ok(event(film, "RB stayed in protection with no release route drawn."));
  assert.ok(pickup && blockedBy(play, at(film, pickup.time), "SS").includes("RB"));
  assert.equal(released(film), undefined);
});
