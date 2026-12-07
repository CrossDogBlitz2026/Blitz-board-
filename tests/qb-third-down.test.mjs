import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { importPractice, setupPracticeRep } from "../dist/practice.js";
import { createPlay, simulate, STEP } from "../dist/simulation.js";
import { applyHash, nextDown, THIRD_DOWN_PLAY_VERSION } from "../dist/situation.js";

const file = new URL("../docs/examples/third-down-coach-review.json", import.meta.url);
const script = importPractice(JSON.parse(readFileSync(file, "utf8")));
const targetDepth = film => film.reads.reads.find(read => read.id === film.reads.target).depth;

for (const [index, hash] of [[0, "left"], [3, "right"]]) {
  test(`third-and-5 allows the checkdown and third-and-10 takes the open Y on the ${hash} high school hash`, () => {
    const [shortRep, longRep] = script.reps.slice(index, index + 2);
    const short = setupPracticeRep(script, shortRep);
    const long = setupPracticeRep(script, longRep);
    assert.equal(short.hash, hash);
    assert.equal(short.hashProfile, "hs");
    assert.equal(short.down, 3);
    assert.equal(short.toGo, 5);
    assert.deepEqual(long, { ...short, toGo: 10 });
    assert.deepEqual(shortRep.replay, longRep.replay);
    assert.equal(shortRep.replay.playVersion, THIRD_DOWN_PLAY_VERSION);

    const checkdown = simulate(short, shortRep.replay);
    const conversion = simulate(long, longRep.replay);
    const previous = simulate(long, { ...longRep.replay, playVersion: 3 });
    assert.equal(checkdown.pass.id, "RB");
    assert.ok(checkdown.pass.hot && checkdown.pass.canConvert && targetDepth(checkdown) < short.toGo);
    assert.equal(checkdown.reads.reason, "Room to reach the marker after the catch");
    assert.equal(nextDown(short, checkdown.result).down, 1);

    assert.equal(previous.pass.id, "RB");
    assert.ok(previous.pass.hot && !previous.pass.canConvert);
    assert.equal(nextDown(long, previous.result).down, 4);
    assert.equal(conversion.pass.id, "Y");
    assert.equal(conversion.pass.start, previous.pass.start);
    assert.ok(conversion.pass.hot && conversion.pass.canConvert && targetDepth(conversion) >= long.toGo);
    assert.ok(conversion.pass.lane < .32);
    assert.equal(conversion.reads.reason, "Third-down conversion window");
    assert.equal(conversion.reads.reads.find(read => read.id === "RB").note, "Short of the marker");
    assert.equal(nextDown(long, conversion.result).down, 1);
  });

  test(`a far-off marker leaves the QB a short outlet once pressure closes on the ${hash} hash`, () => {
    const rep = script.reps[index + 2];
    const play = setupPracticeRep(script, rep);
    assert.deepEqual(play, { ...setupPracticeRep(script, script.reps[index]), toGo: 28 });
    const film = simulate(play, rep.replay);
    const hot = film.events.find(event => event.text.endsWith("checked the hot outlets."));
    const rusherIndex = play.defense.findIndex(player => player.id === hot.links[0][0]);
    const qbIndex = play.offense.findIndex(player => player.id === "QB");
    const distanceAt = time => {
      const frame = film.frames[Math.round(time / STEP)];
      const [rx, ry] = frame.defense[rusherIndex];
      const [qx, qy] = frame.offense[qbIndex];
      return Math.hypot(rx - qx, ry - qy);
    };
    assert.ok(distanceAt(hot.time) > 3);
    assert.ok(film.pass.start > hot.time && distanceAt(film.pass.start) < 2.8);
    assert.equal(film.pass.id, "RB");
    assert.ok(!film.pass.canConvert && targetDepth(film) < play.toGo);
    assert.equal(film.reads.reason, "Short outlet as pressure closed");
    assert.equal(nextDown(play, film.result).down, 4);
  });

  test(`a clean pocket lets the QB work beyond the short TE leak on the ${hash} hash`, () => {
    const play = createPlay("wingLYLeak", "cover2");
    applyHash(play, hash, "hs");
    Object.assign(play, { down: 3, toGo: 18 });
    const seed = 8;
    const previous = simulate(play, { seed, playVersion: 3 });
    const film = simulate(play, { seed });
    assert.equal(previous.pass.id, "Y");
    assert.ok(!previous.pass.canConvert);
    assert.ok(!film.pressure && !film.pass.hot);
    assert.ok(film.events.some(event => event.time === previous.pass.start && event.text === "QB checked Y · short of the marker."));
    assert.ok(film.pass.start > previous.pass.start);
    assert.equal(film.pass.id, "X");
    assert.ok(targetDepth(film) >= play.toGo);
    assert.equal(film.reads.reason, "Third-down conversion window");
  });
}
