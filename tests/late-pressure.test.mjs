import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { importPractice, setupPracticeRep } from "../dist/practice.js";
import { simulate, STEP } from "../dist/simulation.js";
import { LATE_PICKUP_BLOCKING_VERSION } from "../dist/situation.js";

const file = new URL("../docs/examples/late-pressure-coach-review.json", import.meta.url);
const script = importPractice(JSON.parse(readFileSync(file, "utf8")));
const frame = (film, time) => film.frames[Math.round(time / STEP)];
const hotCue = film => film.events.find(event => event.text.endsWith("checked the hot outlets."));
const redirect = film => film.events.find(event => event.lineAction === "exchange" && event.links.some(([, , read]) => read));

function blockersOn(setup, film, defender, time) {
  const target = setup.defense.findIndex(player => player.id === defender);
  return frame(film, time).blocks.filter(([, defense]) => defense === target)
    .map(([offense]) => setup.offense[offense].id).sort();
}

for (const [index, hash] of [[0, "left"], [3, "right"]]) {
  test(`an adjacent handoff and the back handle the delayed overload on the ${hash} high school hash`, () => {
    const [fiveRep, sixRep, singleRep] = script.reps.slice(index, index + 3);
    const five = setupPracticeRep(script, fiveRep);
    const six = setupPracticeRep(script, sixRep);
    const single = setupPracticeRep(script, singleRep);
    assert.equal(five.hash, hash);
    assert.equal(five.hashProfile, "hs");
    assert.equal(five.motion.style, "set");
    assert.equal(five.motion.response, "adjust");
    assert.deepEqual(six, { ...five, protection: "back" });
    assert.deepEqual(single, { ...six, passHelp: "off" });
    assert.deepEqual(fiveRep.replay, sixRep.replay);
    assert.deepEqual(sixRep.replay, singleRep.replay);
    assert.equal(sixRep.replay.blockingVersion, LATE_PICKUP_BLOCKING_VERSION);

    const fiveFilm = simulate(five, fiveRep.replay);
    const sixFilm = simulate(six, sixRep.replay);
    const singleFilm = simulate(single, singleRep.replay);
    assert.ok(sixFilm.motion.calls.some(event => event.time === -1 && event.text.includes("front reset")));
    assert.deepEqual(fiveFilm.frames[0].defense, sixFilm.frames[0].defense);
    assert.equal(fiveFilm.rush.sent, 6);
    assert.equal(sixFilm.rush.sent, 6);
    const will = six.defense.findIndex(player => player.id === "WILL");
    const helper = six.offense.findIndex(player => player.id === "LT");
    const end = six.defense.findIndex(player => player.id === "LE");
    const delay = six.defense[will].delay;
    assert.deepEqual(frame(sixFilm, delay - STEP).defense[will], sixFilm.frames[0].defense[will]);

    const handoff = redirect(sixFilm);
    assert.ok(handoff.time > delay);
    assert.deepEqual(handoff.links, [["LT", "LE"], ["LG", "WILL", true]]);
    const before = frame(sixFilm, handoff.time - STEP);
    const [x, y] = before.offense[helper];
    const [rx, ry] = before.defense[end];
    assert.ok(Math.hypot(x - rx, y - ry) <= 1.56);
    assert.deepEqual(blockersOn(six, sixFilm, "LE", handoff.time - STEP), ["LG", "LT"]);
    assert.deepEqual(blockersOn(six, sixFilm, "LE", handoff.time), ["LT"]);
    assert.deepEqual(blockersOn(six, sixFilm, "WILL", handoff.time), []);

    const pickup = sixFilm.events.find(event => event.lineAction === "pickup" && event.text === "LG picked up Will.");
    assert.deepEqual(pickup.links, [["LG", "WILL"]]);
    assert.deepEqual(blockersOn(six, sixFilm, "WILL", pickup.time), ["LG"]);
    assert.deepEqual(blockersOn(six, sixFilm, "MIKE", pickup.time), ["RB"]);
    const center = sixFilm.events.find(event => event.text === "LG passed Will to C.");
    assert.ok(handoff.time < pickup.time && pickup.time < center.time && center.time < sixFilm.pass.start);
    assert.deepEqual(blockersOn(six, sixFilm, "WILL", center.time), ["C"]);
    assert.equal(hotCue(sixFilm), undefined);
    assert.equal(sixFilm.pressure, null);
    assert.ok(!sixFilm.pass.hot);

    assert.deepEqual(hotCue(fiveFilm).links, [["MIKE", "QB"]]);
    assert.deepEqual(hotCue(singleFilm).links, [["WILL", "QB"]]);
    assert.equal(redirect(singleFilm), undefined);
    assert.equal(singleFilm.pressure.player.id, "WILL");
    assert.equal(singleFilm.result.code, "sack");
  });
}

test("the line keeps the double while the delayed defender is still holding", () => {
  const rep = script.reps[1];
  const setup = setupPracticeRep(script, rep);
  const will = setup.defense.findIndex(player => player.id === "WILL");
  setup.defense[will].delay = 3.2;
  const film = simulate(setup, rep.replay);
  assert.ok(film.pass.start < setup.defense[will].delay);
  assert.deepEqual(frame(film, film.pass.start).defense[will], film.frames[0].defense[will]);
  assert.ok(film.events.some(event => event.lineAction === "help" && event.links.some(([id]) => id === "LT")));
  assert.equal(redirect(film), undefined);
});
