import assert from "node:assert/strict";
import test from "node:test";
import { closeMatchupTag, coverageLandmarks, coverageMatchups } from "../dist/board-coverage.js";
import { coveragePlan } from "../dist/coverage.js";
import { createPlay, simulate, STEP, ZONES } from "../dist/simulation.js";
import { applyHash } from "../dist/situation.js";

const defense = { side: "defense", paths: "team", selected: "MIKE" };

test("Film leaves a visible coverage link alone and keeps a close label inside the sideline", () => {
  const view = { width: 360, height: 280 };
  assert.equal(closeMatchupTag(view, [90, 120], [90, 150], 10, "S", "Y", []), null);
  assert.equal(closeMatchupTag(view, [-38, 5], [-30, 9], 10, "S", "Y", []), null);
  const tag = closeMatchupTag(view, [348, 10], [351, 9], 10, "S", "Y", []);
  assert.ok(tag.y > 10 + 10 && tag.x + 27 <= view.width);
});

test("the defense board shows each Bunch Box landmark from either high school hash", () => {
  for (const [hash, call, flat] of [["left", "bunchLSwitch", "flatLeft"], ["right", "bunchRSwitch", "flatRight"]]) {
    const play = createPlay(call, "box");
    applyHash(play, hash, "hs");
    const { jobs } = coveragePlan(play);
    const landmarks = coverageLandmarks(play.defense, jobs, defense);
    assert.equal(landmarks.length, 7, hash);
    assert.equal(landmarks.filter(spot => spot.label === "Quarter").length, 4, hash);
    assert.deepEqual(landmarks.find(spot => spot.label === "Flat")?.point, ZONES[flat].point, hash);
    assert.ok(!landmarks.some(spot => spot.label === "Curl"), hash);
    assert.equal(landmarks.filter(spot => spot.active).length, 1, hash);
    assert.deepEqual(coverageLandmarks(play.defense, jobs, { ...defense, paths: "selected" }),
      landmarks.filter(spot => spot.active));
    assert.deepEqual(coverageLandmarks(play.defense, jobs, { ...defense, paths: "none" }), []);
    assert.deepEqual(coverageMatchups(play, null, defense), []);
  }
});

test("a drawn drop takes precedence and defenders sharing the drop use one highlight", () => {
  const play = createPlay("mesh", "cover3");
  for (const id of ["WILL", "MIKE"]) play.defense.find(player => player.id === id).path = [[1, 5], [3, 9]];
  const { jobs } = coveragePlan(play);
  const landmarks = coverageLandmarks(play.defense, jobs, defense);
  const drops = landmarks.filter(spot => spot.label === "Drop");
  assert.deepEqual(drops, [{ point: [3, 9], label: "Drop", active: true }]);
});

test("Cover 1 Robber shows the five man assignments and respects path visibility", () => {
  const play = createPlay("mesh", "cover1");
  const { jobs } = coveragePlan(play);
  const expected = [["WILL", "RB"], ["MIKE", "Y"], ["NCB", "H"], ["LCB", "X"], ["RCB", "Z"]];
  assert.deepEqual(coverageMatchups(play, null, defense), expected);
  assert.deepEqual(coverageLandmarks(play.defense, jobs, defense).map(spot => spot.label), ["Post", "Hook"]);
  assert.deepEqual(coverageMatchups(play, null, { ...defense, paths: "selected" }), [["MIKE", "Y"]]);
  assert.deepEqual(coverageMatchups(play, null, { ...defense, paths: "none" }), []);
  const offense = { ...defense, side: "offense" };
  assert.deepEqual(coverageMatchups(play, null, offense), []);
  assert.deepEqual(coverageLandmarks(play.defense, jobs, offense), []);
  const bothSides = { ...offense, paths: "all" };
  assert.deepEqual(coverageMatchups(play, null, bothSides), expected);
  assert.equal(coverageLandmarks(play.defense, jobs, bothSides).length, 2);
});

test("film follows recorded matches and drops the back key once Will rushes", () => {
  for (const hash of ["left", "right"]) {
    const play = createPlay("verts", "greenDogOne");
    play.protection = "back";
    applyHash(play, hash, "hs");
    const rep = simulate(play, { seed: 9 });
    const rush = rep.events.find(event => event.technique === "green-dog");
    assert.ok(rush, hash);
    const latest = rep.frames[Math.round(rush.time / STEP)];
    const will = { ...defense, paths: "selected", selected: "WILL" };
    assert.deepEqual(coverageMatchups(play, rep.frames[0], will), [["WILL", "RB"]]);
    assert.deepEqual(coverageMatchups(play, latest, will), []);
    assert.equal(coverageMatchups(play, latest, defense).length, 4);
    assert.deepEqual(coverageMatchups(play, {}, defense), []);
  }
});

test("film shows committed pattern matches rather than ordinary zone reads", () => {
  const play = createPlay("tripsRVerts", "poach");
  const rep = simulate(play);
  const frame = rep.frames[Math.round(1.45 / STEP)];
  assert.ok(frame.matches.some(([defender, receiver]) => defender === "FS" && receiver === "H"));
  assert.ok(frame.zones.length);
  assert.deepEqual(coverageMatchups(play, rep.frames[0], defense), []);
  assert.deepEqual(coverageMatchups(play, frame, defense), frame.matches);
  assert.deepEqual(coverageMatchups(play, frame, { ...defense, paths: "selected", selected: "FS" }), [["FS", "H"]]);
});
