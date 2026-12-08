import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { importPractice, setupPracticeRep } from "../dist/practice.js";
import { simulate, STEP } from "../dist/simulation.js";
import { DUO_BLOCKING_VERSION, FULL_SLIDE_BLOCKING_VERSION } from "../dist/situation.js";

const file = new URL("../docs/examples/duo-coach-review.json", import.meta.url);
const script = importPractice(JSON.parse(readFileSync(file, "utf8")));
const at = (film, time) => film.frames[Math.round(time / STEP)];

function blocksOn(play, frame, defender) {
  return frame.blocks.filter(([, index]) => play.defense[index].id === defender)
    .map(([index]) => play.offense[index].id).sort();
}

function position(play, frame, side, id) {
  return frame[side][play[side].findIndex(player => player.id === id)];
}

function review(index) {
  const rep = script.reps[index];
  const play = setupPracticeRep(script, rep);
  assert.equal(play.hashProfile, "hs");
  assert.equal(rep.replay.blockingVersion, DUO_BLOCKING_VERSION);
  return { play, replay: rep.replay, film: simulate(play, rep.replay) };
}

const climbTo = (film, backer) => film.events.find(event => event.lineAction === "climb" && event.links[1][1] === backer);
const fitOn = (film, backer) => film.events.find(event => event.lineAction === "climb-fit" && event.links[0][1] === backer);

function assertExchange(play, film, owner, down, climber, backer) {
  const climb = climbTo(film, backer);
  assert.deepEqual(climb?.links, [[owner, down], [climber, backer, true]]);
  assert.deepEqual(blocksOn(play, at(film, climb.time - STEP), down), [owner, climber].sort());
  assert.deepEqual(blocksOn(play, at(film, climb.time), down), [owner]);
  assert.deepEqual(blocksOn(play, at(film, climb.time), backer), []);
  const pickup = fitOn(film, backer);
  assert.deepEqual(pickup?.links, [[climber, backer]]);
  assert.ok(pickup.time > climb.time && pickup.time - climb.time < .35);
  assert.deepEqual(blocksOn(play, at(film, pickup.time), backer), [climber]);
  assert.deepEqual(blocksOn(play, at(film, pickup.time), down), [owner]);
  return climb;
}

for (const [index, hash, helper, key] of [[0, "left", "LG", "WILL"], [4, "right", "RG", "MIKE"]]) {
  test(`Duo keeps the Even Over down lineman on the new owner's shoulder on the ${hash} hash`, () => {
    const { play, replay, film } = review(index);
    assert.equal(play.hash, hash);
    assert.equal(play.runFront, "over");
    assertExchange(play, film, "LG", "NT", "C", "MIKE");
    const exchange = assertExchange(play, film, "RG", "DT", "RT", "NCB");
    assert.match(exchange.text, /^RG took over DT/);

    const old = simulate(play, { ...replay, blockingVersion: FULL_SLIDE_BLOCKING_VERSION });
    const sample = fitOn(film, "NCB").time + .20;
    const relativeX = replayFilm => {
      const frame = at(replayFilm, sample);
      return position(play, frame, "offense", "RG")[0] - position(play, frame, "defense", "DT")[0];
    };
    assert.ok(relativeX(old) > .10);
    assert.ok(relativeX(film) < -.55);
    assert.deepEqual(blocksOn(play, at(film, sample), "DT"), ["RG"]);
  });

  test(`Duo leaves the center on the Odd nose when the near linebacker fits on the ${hash} hash`, () => {
    const { play, film } = review(index + 1);
    assert.equal(play.hash, hash);
    assert.equal(play.runFront, "odd");
    assertExchange(play, film, "C", "NT", helper, key);
  });

  test(`Duo keeps the guard from chasing the cross-face linebacker on the ${hash} hash`, () => {
    const { play, replay, film } = review(index + 2);
    assert.equal(play.hash, hash);
    const old = simulate(play, { ...replay, blockingVersion: FULL_SLIDE_BLOCKING_VERSION });
    const early = climbTo(old, key);
    assert.deepEqual(early?.links, [["C", "NT"], [helper, key]]);
    assert.equal(fitOn(old, key), undefined);
    assert.deepEqual(blocksOn(play, at(film, early.time), "NT"), ["C", helper]);

    if (hash === "right") {
      const exchange = assertExchange(play, film, helper, "NT", "C", key);
      assert.ok(exchange.time > early.time);
      assert.deepEqual(blocksOn(play, at(film, exchange.time + .25), "NT"), [helper]);
    } else {
      assert.equal(climbTo(film, key), undefined);
      assert.deepEqual(blocksOn(play, at(film, early.time + .25), "NT"), ["C", helper]);
    }
  });

  test(`Duo holds the Tite double while Mike scrapes and releases as he fits on the ${hash} hash`, () => {
    const { play, replay, film } = review(index + 3);
    assert.equal(play.hash, hash);
    assert.equal(play.runFront, "tite");
    const old = simulate(play, { ...replay, blockingVersion: FULL_SLIDE_BLOCKING_VERSION });
    const early = climbTo(old, "MIKE");
    const before = time => position(play, at(film, time - STEP), "defense", "MIKE");
    const lateral = before(early.time).map((value, i) => value - before(early.time - STEP)[i]);
    assert.ok(Math.abs(lateral[0]) > .08 && Math.abs(lateral[1]) < .02);
    assert.deepEqual(blocksOn(play, at(film, early.time), "RE"), ["RG", "RT"]);
    const exchange = assertExchange(play, film, "RT", "RE", "RG", "MIKE");
    assert.ok(exchange.time > early.time && before(exchange.time)[1] < before(exchange.time - STEP)[1] - .08);

    const stay = simulate({ ...play, runComboRule: "stay" }, replay);
    assert.equal(climbTo(stay, "MIKE"), undefined);
    assert.deepEqual(blocksOn(play, at(stay, exchange.time + .10), "RE"), ["RG", "RT"]);
  });
}
