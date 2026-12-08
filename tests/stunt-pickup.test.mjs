import assert from "node:assert/strict";
import test from "node:test";
import { applyStunt, createPlay, simulate, STEP } from "../dist/simulation.js";
import { applyHash, DELAYED_RUN_FIT_BLOCKING_VERSION } from "../dist/situation.js";

function setup(hash, drawTackle = false) {
  const play = createPlay("verts", "cover3");
  applyStunt(play.defense, "leftTE");
  if (drawTackle) play.offense.find(player => player.id === "LT").path = [[-6.4, -1.05], [-8, -2.1], [-8.8, -2.3]];
  applyHash(play, hash, "hs");
  return play;
}

const frameAt = (film, time) => film.frames[Math.round(time / STEP)];
const owner = (play, frame, defender) => frame.blocks
  .filter(([, d]) => play.defense[d].id === defender).map(([b]) => play.offense[b].id);

function separation(play, frame, blocker, defender) {
  const [x, y] = frame.offense[play.offense.findIndex(player => player.id === blocker)];
  const [dx, dy] = frame.defense[play.defense.findIndex(player => player.id === defender)];
  return Math.hypot(x - dx, y - dy);
}

for (const hash of ["left", "right"]) {
  test(`a free tackle takes the penetrator at contact on the ${hash} HS hash`, () => {
    const play = setup(hash);
    const film = simulate(play, { seed: 33 });
    const saved = simulate(play, { seed: 33, blockingVersion: DELAYED_RUN_FIT_BLOCKING_VERSION });
    const early = saved.events.find(event => event.lineAction === "twist");
    const trade = film.events.find(event => event.lineAction === "twist");
    const pickup = film.events.find(event => event.lineAction === "pickup" && event.text === "LG picked up Left end.");
    assert.ok(early && trade && pickup);
    assert.ok(early.time < trade.time && trade.time < pickup.time);
    assert.ok(separation(play, frameAt(saved, early.time - STEP), "LT", "NT") > 1.55);
    assert.deepEqual(owner(play, frameAt(film, early.time), "NT"), ["LG"]);
    assert.ok(separation(play, frameAt(film, trade.time - STEP), "LT", "NT") <= 1.35);
    assert.deepEqual(owner(play, frameAt(film, trade.time), "NT"), ["LT"]);
    assert.deepEqual(trade.links, [["LT", "NT"], ["LG", "LE", true]]);
    assert.match(trade.text, /LG set for the loop by Left end/);
    assert.deepEqual(owner(play, frameAt(film, trade.time), "LE"), []);
    assert.deepEqual(owner(play, frameAt(film, pickup.time), "LE"), ["LG"]);
    assert.deepEqual(pickup.links, [["LG", "LE"]]);
  });

  test(`the automatic twist pickup respects a drawn tackle set on the ${hash} HS hash`, () => {
    const play = setup(hash, true);
    const film = simulate(play, { seed: 33 });
    const prior = simulate(play, { seed: 33, blockingVersion: DELAYED_RUN_FIT_BLOCKING_VERSION });
    assert.ok(!film.events.some(event => event.lineAction === "twist"));
    assert.ok(film.events.some(event => event.text === "C picked up Left end."));
    assert.deepEqual(film.frames, prior.frames);
    assert.deepEqual(film.events, prior.events);
  });
}

test("single blocks still allow the two linemen to trade an active stunt", () => {
  const play = { ...setup("left"), passHelp: "off" };
  const film = simulate(play, { seed: 33 });
  const trade = film.events.find(event => event.lineAction === "twist");
  assert.ok(trade && owner(play, frameAt(film, trade.time), "NT").includes("LT"));
  assert.ok(!film.events.some(event => event.lineAction === "help"));
});
