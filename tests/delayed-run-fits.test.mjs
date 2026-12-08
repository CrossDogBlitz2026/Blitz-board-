import assert from "node:assert/strict";
import test from "node:test";
import { createPlay, simulate, STEP } from "../dist/simulation.js";
import { applyHash, COUNTER_BLOCKING_VERSION } from "../dist/situation.js";

const at = (film, time) => film.frames[Math.round(time / STEP)];
const note = (film, text) => film.runFit.notes.find(event => event.text === text);

function setup(hash, call, defense, rusher, delay = .90) {
  const play = createPlay(call, defense);
  play.defense.find(player => player.id === rusher).delay = delay;
  applyHash(play, hash, "hs");
  return play;
}

function playerAt(play, film, time, side, id) {
  return at(film, time)[side][play[side].findIndex(player => player.id === id)];
}

function hasBlock(play, film, time, blocker, defender) {
  return at(film, time).blocks.some(([a, d]) => play.offense[a].id === blocker && play.defense[d].id === defender);
}

for (const hash of ["left", "right"]) {
  test(`Wing Power accounts for the delayed end when he reads the pull on the ${hash} HS hash`, () => {
    const play = setup(hash, "wingRPower", "under34Spill", "RE");
    const film = simulate(play, { seed: 33 });
    const prior = simulate(play, { seed: 33, blockingVersion: COUNTER_BLOCKING_VERSION });
    const immediate = simulate(setup(hash, "wingRPower", "under34Spill", "RE", 0), { seed: 33 });
    const pull = note(film, "LG pulls right.");
    const read = note(film, "Right end reads LG pulling and leaves the blitz delay · Right C gap.");
    const pickup = film.events.find(event => event.text === "RT picked up Right end.");
    const wrap = note(film, "LG engaged a defender at the lane.");
    const crossing = note(film, "RB crossed behind the lead blocks.");
    const endAt = time => playerAt(play, film, time, "defense", "RE");

    assert.ok(pull && read && pickup && wrap && crossing);
    assert.equal(read.time, pull.time);
    assert.equal(read.fit.id, "RE");
    assert.deepEqual(endAt(.20), endAt(0));
    assert.ok(read.time <= pickup.time && pickup.time < .50);
    assert.ok(hasBlock(play, film, pickup.time, "RT", "RE"));
    assert.ok(!hasBlock(play, prior, pickup.time, "RT", "RE"));
    assert.ok(immediate.events.some(event => event.text === pickup.text && event.time < read.time));
    assert.ok(!immediate.runFit.notes.some(event => event.text.includes("leaves the blitz delay")));
    assert.equal(wrap.time, film.runFit.action.readyAt);
    assert.ok(hasBlock(play, film, wrap.time, "LG", "MIKE"));
    assert.ok(playerAt(play, film, wrap.time, "offense", "RB")[1] < -1.5);
    assert.ok(crossing.time > wrap.time && at(film, crossing.time).ball[1] >= .04);
  });

  test(`the fullback is still short of the lane after the delayed Mike sheds on the ${hash} HS hash`, () => {
    const play = setup(hash, "strongPistolInsert", "doubleA", "MIKE");
    const film = simulate(play, { seed: 33 });
    const prior = simulate(play, { seed: 33, blockingVersion: COUNTER_BLOCKING_VERSION });
    const read = note(film, "Mike reads the guard steps and leaves the blitz delay · Right A gap.");
    const stall = note(film, "FB was tied up short of the lead lane.");
    const fallback = note(film, "RB took the lane as the lead block stalled.");
    const nextBlock = film.events.find(event => event.text === "FB picked up Nickel.");
    const center = play.offense.find(player => player.id === "C").x;
    assert.equal(read.fit.id, "MIKE");
    assert.ok(read.time < .35 && read.time < stall.time);
    assert.equal(prior.runFit.action.readyAt, stall.time);
    assert.ok(hasBlock(play, film, stall.time, "H", "MIKE"));
    const [x, y] = playerAt(play, film, stall.time, "offense", "H");
    assert.ok(x < center + 2.5 && y < -.65);
    assert.ok(fallback.time > stall.time + .5);
    const earlyLine = prior.runFit.action.crossedAt;
    assert.ok(at(prior, earlyLine).ball[1] >= .04);
    assert.ok(at(film, earlyLine).ball[1] < -1.30);
    assert.ok(nextBlock.time > fallback.time && hasBlock(play, film, nextBlock.time, "H", "NCB"));
    assert.equal(film.runFit.action.readyAt, null);
    assert.ok(!film.runFit.notes.some(event => event.text.includes("crossed behind the lead blocks")));
    if (hash === "left") assert.equal(film.runFit.action.crossedAt, null);
    else assert.ok(note(film, "RB crossed before FB reached the lane.").time > fallback.time);
  });

  test(`the fullback can engage the delayed Mike at a reachable turn on the ${hash} HS hash`, () => {
    const play = setup(hash, "strongPistolInsert", "doubleA", "MIKE");
    const fullback = play.offense.find(player => player.id === "H");
    fullback.path = fullback.path.map(([x, y], index) => [index ? x - .40 : x, y]);
    const film = simulate(play, { seed: 33 });
    const arrival = note(film, "FB engaged a defender at the lane.");
    const crossing = note(film, "RB crossed behind the lead blocks.");
    assert.ok(arrival && crossing);
    assert.equal(arrival.time, film.runFit.action.readyAt);
    assert.ok(hasBlock(play, film, arrival.time, "H", "MIKE"));
    assert.ok(!note(film, "FB was tied up short of the lead lane."));
    assert.ok(crossing.time > arrival.time && at(film, crossing.time).ball[1] >= .04);
  });

  test(`the delayed edge still waits on a play-action pass on the ${hash} HS hash`, () => {
    const play = setup(hash, "wingRBoot", "under34Spill", "RE");
    const film = simulate(play, { seed: 33 });
    const prior = simulate(play, { seed: 33, blockingVersion: COUNTER_BLOCKING_VERSION });
    const endAt = time => playerAt(play, film, time, "defense", "RE");
    assert.deepEqual(endAt(.85), endAt(0));
    assert.ok(endAt(1.01)[1] < endAt(0)[1] - .5);
    assert.deepEqual(film.frames, prior.frames);
    assert.deepEqual(film.events, prior.events);
  });
}
