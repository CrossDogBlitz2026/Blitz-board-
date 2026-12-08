import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { importPractice, setupPracticeRep } from "../dist/practice.js";
import { simulate, STEP } from "../dist/simulation.js";
import { FULL_SLIDE_BLOCKING_VERSION } from "../dist/situation.js";

const file = new URL("../docs/examples/full-slide-coach-review.json", import.meta.url);
const script = importPractice(JSON.parse(readFileSync(file, "utf8")));
const frame = (film, time) => film.frames[Math.round(time / STEP)];

function rbTarget(setup, frame) {
  const back = setup.offense.findIndex(player => player.id === "RB");
  const link = frame.blocks.find(([blocker]) => blocker === back);
  return link && setup.defense[link[1]].id;
}

for (const [index, hash, protection, edge, inside] of [
  [0, "left", "fullRight", "LE", "DT"], [3, "right", "fullLeft", "RE", "NT"]
]) {
  test(`full slide keeps the back on the delayed backside edge on the ${hash} high school hash`, () => {
    const rep = script.reps[index];
    const setup = setupPracticeRep(script, rep);
    const film = simulate(setup, rep.replay);
    const old = simulate(setup, { ...rep.replay, blockingVersion: 2 });
    assert.equal(setup.hash, hash);
    assert.equal(setup.hashProfile, "hs");
    assert.equal(setup.protection, protection);
    assert.equal(rep.replay.blockingVersion, FULL_SLIDE_BLOCKING_VERSION);

    const read = film.events.find(event => event.lineAction === "scan");
    const pickup = film.events.find(event => event.lineAction === "pickup" && event.links[0][0] === "RB");
    const delay = setup.defense.find(player => player.id === edge).delay;
    assert.deepEqual(read.links, [["RB", edge, true]]);
    assert.ok(read.time >= delay && read.time < delay + .05);
    assert.deepEqual(pickup.links, [["RB", edge]]);
    assert.ok(pickup.time > read.time && pickup.time < 1.0);
    assert.equal(rbTarget(setup, frame(film, read.time)), undefined);
    assert.equal(rbTarget(setup, frame(film, pickup.time)), edge);

    const firstOldBlock = old.frames.find(item => rbTarget(setup, item));
    const other = setup.defense.find(player => player.id === rbTarget(setup, firstOldBlock));
    const spot = setup.offense.find(player => player.id === "C").x;
    assert.ok((other.x - spot) * (protection === "fullRight" ? 1 : -1) > 0);
    assert.ok(!firstOldBlock.blocks.some(([, defender]) => setup.defense[defender].id === edge));
  });

  test(`the back can help inside once the end visibly drops on the ${hash} hash`, () => {
    const [rushRep, dropRep] = script.reps.slice(index + 1, index + 3);
    const rush = setupPracticeRep(script, rushRep);
    const drop = setupPracticeRep(script, dropRep);
    const edgeIndex = rush.defense.findIndex(player => player.id === edge);
    assert.deepEqual(rushRep.replay, dropRep.replay);
    assert.deepEqual(drop, { ...rush, defense: rush.defense.map((player, i) => i === edgeIndex ? drop.defense[i] : player) });
    assert.equal(drop.defense[edgeIndex].kind, "zone");
    assert.equal(rush.defense[edgeIndex].kind, "blitz");

    const held = simulate(rush, rushRep.replay);
    const cleared = simulate(drop, dropRep.replay);
    const scan = held.events.filter(event => event.lineAction === "scan");
    assert.deepEqual(scan.map(event => event.links[0]), [["RB", edge, true]]);
    assert.ok(scan[0].time >= rush.defense[edgeIndex].delay);
    assert.deepEqual(held.events.find(event => event.text.endsWith("checked the hot outlets.")).links, [[inside, "QB"]]);

    const across = cleared.events.find(event => event.lineAction === "scan");
    assert.match(across.text, /cleared the backside/);
    assert.deepEqual(across.links, [["RB", inside, true]]);
    assert.ok(frame(cleared, across.time).defense[edgeIndex][1] - cleared.frames[0].defense[edgeIndex][1] > 1.5);
    const pickup = cleared.events.find(event => event.lineAction === "pickup" && event.links[0][0] === "RB");
    assert.ok(pickup.time > across.time && pickup.time < cleared.pass.start);
    assert.equal(rbTarget(drop, frame(cleared, pickup.time)), inside);
  });
}

test("full slide respects a coach-drawn set for the back", () => {
  const rep = script.reps[0];
  const setup = setupPracticeRep(script, rep);
  const back = setup.offense.find(player => player.id === "RB");
  const center = setup.offense.find(player => player.id === "C");
  back.blockPath = [[center.x - 2.1, -4.2], [center.x - 5.5, -3.4]];
  const previous = simulate(setup, { ...rep.replay, blockingVersion: 2 });
  const current = simulate(setup, rep.replay);
  assert.deepEqual(current.events, previous.events);
  assert.deepEqual(current.frames, previous.frames);
});
