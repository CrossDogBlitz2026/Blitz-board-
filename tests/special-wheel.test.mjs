import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { coveragePlan, readCoverage, startCoverage, zoneLinks } from "../dist/coverage.js";
import { importPractice, setupPracticeRep } from "../dist/practice.js";
import { simulate, STEP } from "../dist/simulation.js";
import { SPECIAL_WHEEL_COVERAGE_VERSION } from "../dist/situation.js";

const file = new URL("../docs/examples/special-wheel-coach-review.json", import.meta.url);
const script = importPractice(JSON.parse(readFileSync(file, "utf8")));
const tick = time => Math.round(time / STEP);
const linked = (links, defender, target) => links?.some(([id, route]) => id === defender && route === target) ?? false;
const note = (film, cue) => film.coverage.notes.find(event => event.text.includes(cue));
const position = (play, frame, team, id) => frame[team][play[team].findIndex(player => player.id === id)];

function rep(index, hash) {
  assert.equal(script?.reps.length, 6);
  const item = script.reps[index];
  const play = setupPracticeRep(script, item);
  const { read } = coveragePlan(play);
  const side = hash === "left" ? "right" : "left";
  const [one, two, three] = read[side];
  assert.deepEqual([play.hash, play.hashProfile, play.ballOn, play.down, play.toGo], [hash, "hs", 30, 1, 10]);
  assert.equal(play.defenseCall, "stubbie");
  assert.ok(read.checks);
  assert.equal(read.strong, side);
  assert.equal(item.replay.seed, 27);
  assert.equal(item.replay.coverageVersion, SPECIAL_WHEEL_COVERAGE_VERSION);
  return { play, replay: item.replay, one: one.id, two: two.id, three: three.id,
    safety: side === "right" ? "SS" : "FS", corner: side === "right" ? "RCB" : "LCB", sign: side === "right" ? 1 : -1 };
}

for (const [index, hash] of [[0, "left"], [3, "right"]]) {
  test(`Trips Special keeps No. 2 capped while helping on the wheel until Nickel takes over (${hash} HS hash)`, () => {
    const { play, replay, one, two, three, safety, corner, sign } = rep(index, hash);
    const film = simulate(play, replay);
    const prior = simulate(play, { ...replay, coverageVersion: SPECIAL_WHEEL_COVERAGE_VERSION - 1 });
    const trap = note(film, "Special trap on No. 3 out");
    const seam = note(film, "Special exchange to No. 2");
    const turn = note(film, "after the Special trap");
    const shade = note(film, "shades " + three + "'s wheel");
    const handoff = note(film, safety + " passed " + three + " over the top to Nickel");
    assert.ok(trap && seam && turn && shade && handoff);
    assert.ok(trap.time < seam.time && seam.time < turn.time && turn.time === shade.time && shade.time < handoff.time);
    assert.ok(linked(trap.links, "NCB", three) && linked(seam.links, safety, two));
    assert.ok(linked(turn.links, "NCB", three) && linked(handoff.links, "NCB", three));
    assert.ok(linked(shade.links, safety, two) && linked(shade.links, safety, three));
    assert.deepEqual(film.frames.slice(0, tick(turn.time)), prior.frames.slice(0, tick(turn.time)));

    const point = (frame, id) => position(play, frame, "offense", id);
    const plant = point(film.frames[tick(turn.time)], three);
    const before = point(film.frames[tick(turn.time - .1)], three);
    assert.ok(plant[1] - before[1] > .45 && Math.abs(plant[0] - before[0]) < .48);
    for (const frame of film.frames.slice(tick(shade.time), tick(handoff.time))) {
      assert.ok(linked(frame.zones, safety, three));
      assert.ok(linked(frame.matches, safety, two) && linked(frame.matches, "NCB", three) && linked(frame.matches, corner, one));
      assert.ok(position(play, frame, "defense", safety)[1] > point(frame, two)[1]);
    }
    const lastHelp = tick(handoff.time) - 1;
    const x = frame => position(play, frame, "defense", safety)[0];
    assert.ok(sign * (x(film.frames[lastHelp]) - x(prior.frames[lastHelp])) > .25);

    const release = film.frames[tick(handoff.time)];
    const [ax, ay] = position(play, release, "defense", "NCB");
    const [wx, wy] = point(release, three);
    assert.ok(Math.abs(ax - wx) <= 4.4 && ay >= wy + .12);
    assert.ok(linked(release.matches, "NCB", three) && linked(release.matches, safety, two));
    assert.ok(!linked(release.zones, safety, three));
    assert.ok(film.pass.start > handoff.time);
    const toRelease = film.frames.slice(tick(handoff.time), tick(film.pass.start));
    assert.ok(toRelease.every(frame => !linked(frame.zones, safety, three)));
  });

  test(`Trips Special preserves the trap when No. 3 stays in the flat (${hash} HS hash)`, () => {
    const { play, replay, two, three, safety } = rep(index + 1, hash);
    const film = simulate(play, replay);
    const prior = simulate(play, { ...replay, coverageVersion: SPECIAL_WHEEL_COVERAGE_VERSION - 1 });
    assert.ok(linked(note(film, "Special trap on No. 3 out")?.links, "NCB", three));
    assert.ok(linked(note(film, "Special exchange to No. 2")?.links, safety, two));
    assert.equal(note(film, "after the Special trap"), undefined);
    assert.deepEqual(film.frames, prior.frames);
    assert.deepEqual(film.events, prior.events);
  });

  test(`Trips Special keeps the wheel shade when Nickel has a lock on No. 2 (${hash} HS hash)`, () => {
    const { play, replay, one, two, three, safety, corner } = rep(index + 2, hash);
    const film = simulate(play, replay);
    const shade = note(film, "shades " + three + "'s wheel");
    const locked = note(film, "on " + two + " · man lock.");
    assert.ok(shade && linked(locked?.links, "NCB", two));
    assert.equal(note(film, safety + " passed " + three + " over the top to Nickel"), undefined);
    assert.equal(note(film, "after the Special trap"), undefined);
    for (const frame of film.frames.slice(tick(shade.time), tick(shade.time + .4))) {
      assert.ok(linked(frame.matches, "NCB", two) && linked(frame.matches, corner, one));
      assert.ok(!linked(frame.matches, "NCB", three));
      assert.ok(linked(frame.matches, safety, two) && linked(frame.zones, safety, three));
    }
  });

  test(`Trips Special keeps its original keys when No. 3 releases straight upfield (${hash} HS hash)`, () => {
    const { play, replay, two, three, safety } = rep(index, hash);
    const inside = play.offense.find(player => player.id === three);
    inside.path = [[inside.x, 28.6]];
    const film = simulate(play, replay);
    assert.ok(linked(note(film, "trips No. 3 vertical carry")?.links, safety, three));
    assert.ok(linked(note(film, "matched trips No. 2")?.links, "NCB", two));
    assert.equal(note(film, "after the Special trap"), undefined);
    const prior = simulate(play, { ...replay, coverageVersion: SPECIAL_WHEEL_COVERAGE_VERSION - 1 });
    assert.deepEqual(film.frames, prior.frames);
    assert.deepEqual(film.events, prior.events);
  });
}

test("Trips Special checks Nickel's path, depth and contact before releasing wheel help", () => {
  const { play, two, three, safety, sign } = rep(0, "left");
  const actors = players => players.map(player => ({ player, pos: [player.x, player.y] }));
  const offense = actors(play.offense);
  const defense = actors(play.defense.filter(player => ["NCB", safety].includes(player.id)));
  const [apex, high] = ["NCB", safety].map(id => defense.find(athlete => athlete.player.id === id));
  const [seam, slot] = [two, three].map(id => offense.find(athlete => athlete.player.id === id));
  const unit = startCoverage(play, offense, defense, [], player => player.id);
  const help = () => linked(zoneLinks(unit), safety, three);
  const handoff = () => unit.notes.find(event => event.text.startsWith(safety + " passed " + three));
  seam.pos[1] = 6.6;
  slot.pos = [slot.player.x + sign * 4.6, 1.1];
  readCoverage(unit, .52, 70);
  assert.equal(apex.matched, three);
  assert.equal(high.matched, two);
  assert.equal(help(), false);

  slot.pos[1] = 4.3;
  apex.pos = [slot.pos[0], 4.8];
  apex.velocity = [0, 1];
  readCoverage(unit, .74, 70);
  assert.ok(help(), "Nickel is ahead for one instant but cannot hold that depth");
  assert.equal(handoff(), undefined);

  slot.pos[1] = 5.45;
  apex.pos[1] = 6.7;
  apex.velocity = [0, 8.2];
  apex.blocked = {};
  readCoverage(unit, .89, 70);
  assert.ok(help(), "Nickel is in contact");
  assert.equal(handoff(), undefined);

  slot.pos[1] = 6.6;
  apex.pos = [slot.pos[0] + sign * 5.2, 8];
  apex.blocked = null;
  readCoverage(unit, 1.04, 70);
  assert.ok(help(), "Nickel is too far outside to own the wheel");
  assert.equal(handoff(), undefined);

  slot.pos[1] = 7.75;
  apex.pos = [slot.pos[0] + sign * .6, 9.1];
  readCoverage(unit, 1.19, 70);
  assert.ok(linked(handoff()?.links, "NCB", three));
  assert.equal(help(), false);
  assert.equal(high.matched, two);
});
