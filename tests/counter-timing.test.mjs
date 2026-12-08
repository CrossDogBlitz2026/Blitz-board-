import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { importPractice, setupPracticeRep } from "../dist/practice.js";
import { createPlay, simulate, STEP } from "../dist/simulation.js";
import { applyHash, COUNTER_BLOCKING_VERSION, DUO_BLOCKING_VERSION } from "../dist/situation.js";

const file = new URL("../docs/examples/counter-coach-review.json", import.meta.url);
const script = importPractice(JSON.parse(readFileSync(file, "utf8")));
const at = (film, time) => film.frames[Math.round(time / STEP)];
const event = (film, text) => film.runFit.notes.find(note => note.text === text);
const arrival = (film, type) => film.runFit.action.leads.find(lead => lead.type === type).time;

function setup(index, hash) {
  const rep = script.reps[index];
  const play = setupPracticeRep(script, rep);
  assert.equal(play.hashProfile, "hs");
  assert.equal(play.hash, hash);
  assert.equal(rep.replay.blockingVersion, COUNTER_BLOCKING_VERSION);
  return { play, replay: rep.replay };
}

function attacker(play, film, time, id) {
  return at(film, time).offense[play.offense.findIndex(player => player.id === id)];
}

function blocks(play, film, time, blocker, defender) {
  return at(film, time).blocks.some(([offense, defense]) =>
    play.offense[offense].id === blocker && play.defense[defense].id === defender);
}

for (const [index, hash] of [[0, "left"], [3, "right"]]) {
  test(`Counter follows a clear kick-out and wrap on the ${hash} high school hash`, () => {
    const { play, replay } = setup(index, hash);
    const film = simulate(play, replay);
    const kick = event(film, "RG arrived to kick out.");
    const wrap = event(film, "RT turned up to lead.");
    const release = event(film, "RB accelerated behind the lead blocks.");
    assert.ok(kick.time < wrap.time);
    assert.equal(release.time, wrap.time);
    assert.equal(film.runFit.action.readyAt, wrap.time);
    const rt = attacker(play, film, wrap.time, "RT");
    const center = play.offense.find(player => player.id === "C").x;
    assert.ok(rt[0] < center - 6 && rt[1] > -.20);
    assert.ok(attacker(play, film, release.time, "RB")[1] < -1);
    const crossing = event(film, "RB crossed after the pullers reached the lane.");
    assert.equal(crossing.time, film.runFit.action.crossedAt);
    assert.ok(crossing.time > wrap.time && attacker(play, film, crossing.time, "RB")[1] >= .04);
  });

  test(`Counter treats a wrap blocked short of the turn as a stall on the ${hash} hash`, () => {
    const { play, replay } = setup(index + 1, hash);
    const old = simulate(play, { ...replay, blockingVersion: DUO_BLOCKING_VERSION });
    const film = simulate(play, replay);
    const stall = event(film, "RT was tied up short of the wrap turn.");
    assert.equal(stall.time, arrival(old, "wrap"));
    assert.ok(blocks(play, film, stall.time, "RT", "WILL"));
    const center = play.offense.find(player => player.id === "C").x;
    assert.ok(attacker(play, film, stall.time, "RT")[0] > center - 5);
    assert.equal(arrival(film, "wrap"), null);
    assert.equal(film.runFit.action.readyAt, null);
    assert.ok(arrival(film, "kick") > 0);
    assert.equal(event(film, "RB accelerated behind the lead blocks."), undefined);
    assert.ok(attacker(play, film, old.runFit.action.crossedAt, "RB")[1] < -.55);
    const fallback = event(film, "RB moved on while a puller was still short of the lane.");
    const crossing = event(film, "RB crossed before RT reached the lane.");
    assert.ok(fallback.time > stall.time + .5 && crossing.time > fallback.time);
    assert.equal(crossing.time, film.runFit.action.crossedAt);
    assert.ok(blocks(play, film, crossing.time, "RT", "WILL"));
  });

  test(`Counter counts a stalled kick-out when its blocker reaches the lane on the ${hash} hash`, () => {
    const { play, replay } = setup(index + 2, hash);
    const old = simulate(play, { ...replay, blockingVersion: DUO_BLOCKING_VERSION });
    const film = simulate(play, replay);
    const stall = event(film, "RG was tied up short of the kick-out landmark.");
    const recovered = event(film, "RG reached the lane while engaged.");
    const release = event(film, "RB accelerated behind the lead blocks.");
    assert.equal(stall.time, arrival(old, "kick"));
    assert.ok(blocks(play, film, stall.time, "RG", "LE"));
    assert.ok(blocks(play, film, recovered.time, "RG", "LE"));
    assert.ok(attacker(play, film, recovered.time, "RG")[0] < attacker(play, film, stall.time, "RG")[0] - .2);
    assert.ok(stall.time < arrival(film, "wrap") && arrival(film, "wrap") < recovered.time);
    assert.equal(arrival(film, "kick"), recovered.time);
    assert.equal(film.runFit.action.readyAt, recovered.time);
    assert.equal(release.time, recovered.time);
    assert.ok(attacker(play, film, old.runFit.action.crossedAt, "RB")[1] < -1);
  });
}

test("a squeezing edge can meet the Counter kick-out near its landmark", () => {
  const play = createPlay("counterRight", "tite34Spill");
  applyHash(play, "right", "hs");
  const film = simulate(play, { seed: 33 });
  const kick = event(film, "LG engaged a defender at the lane.");
  assert.ok(blocks(play, film, kick.time, "LG", "DT"));
  assert.equal(kick.time, arrival(film, "kick"));
  assert.ok(kick.time < arrival(film, "wrap"));
  assert.equal(event(film, "LG was tied up short of the kick-out landmark."), undefined);
});

test("Counter honors full pace and a coach's standard block override", () => {
  const { play, replay } = setup(1, "left");
  const direct = { ...play, runTempo: "direct" };
  const prior = { ...replay, blockingVersion: DUO_BLOCKING_VERSION };
  const film = simulate(direct, replay);
  assert.deepEqual(film.frames, simulate(direct, prior).frames);
  assert.equal(film.runFit.action.slowedAt, null);
  assert.equal(event(film, "RB moved on while a puller was still short of the lane."), undefined);

  play.offense.find(player => player.id === "RT").runBlock = "standard";
  const standard = simulate(play, replay);
  assert.deepEqual(standard.runFit.action.leads.map(lead => lead.player), ["RG"]);
  assert.deepEqual(standard.frames, simulate(play, prior).frames);
});
