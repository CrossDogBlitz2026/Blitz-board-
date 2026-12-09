import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { coveragePlan, readCoverage, startCoverage, zoneLinks } from "../dist/coverage.js";
import { importPractice, setupPracticeRep } from "../dist/practice.js";
import { simulate, STEP } from "../dist/simulation.js";
import { RIP_WHEEL_COVERAGE_VERSION } from "../dist/situation.js";

const file = new URL("../docs/examples/rip-wheel-coach-review.json", import.meta.url);
const script = importPractice(JSON.parse(readFileSync(file, "utf8")));
const tick = time => Math.round(time / STEP);
const linked = (links, defender, receiver) => links.some(([id, route]) => id === defender && route === receiver);
const note = (film, cue) => film.coverage.notes.find(event => event.text.includes(cue));
const point = (play, frame, team, id) => frame[team][play[team].findIndex(player => player.id === id)];
const priorFilm = (play, replay) => simulate(play, { ...replay, coverageVersion: RIP_WHEEL_COVERAGE_VERSION - 1 });

function rep(index, hash) {
  assert.equal(script?.reps.length, 6);
  const item = script.reps[index];
  const play = setupPracticeRep(script, item);
  const { read } = coveragePlan(play);
  const side = hash === "left" ? "right" : "left";
  const [, two, three] = read[side];
  assert.deepEqual([play.hash, play.hashProfile, play.ballOn, play.down, play.toGo], [hash, "hs", 30, 1, 10]);
  assert.equal(play.defenseCall, "ripLiz");
  assert.equal(read.strong, side);
  assert.equal(item.replay.seed, 27);
  assert.equal(item.replay.coverageVersion, RIP_WHEEL_COVERAGE_VERSION);
  return { play, replay: item.replay, two: two.id, three: three.id, sign: side === "right" ? 1 : -1,
    seam: side === "right" ? "SS" : "NCB", hook: side === "right" ? "MIKE" : "WILL" };
}

for (const [index, hash] of [[0, "left"], [3, "right"]]) {
  test(`Rip/Liz shows the post over both routes until the seam defender can hold the wheel (${hash} HS hash)`, () => {
    const { play, replay, two, three, seam, hook } = rep(index, hash);
    const film = simulate(play, replay);
    const saved = priorFilm(play, replay);
    const push = note(film, "push to fast No. 3");
    const carry = note(film, "seam carry after the fast No. 3 push");
    const turn = note(film, "turns with " + three + " after the fast No. 3 push");
    const overlap = note(film, "FS stayed over " + two + " and " + three);
    const handoff = note(film, "FS passed " + three + " over the top");
    assert.ok(push && carry && turn && overlap && handoff);
    assert.ok(push.time < carry.time && carry.time < turn.time && turn.time <= overlap.time && overlap.time < handoff.time);
    assert.ok(linked(push.links, seam, three) && linked(carry.links, hook, two));
    assert.ok(linked(turn.links, seam, three) && linked(handoff.links, seam, three));
    assert.ok(linked(overlap.links, "FS", two) && linked(overlap.links, "FS", three));
    assert.deepEqual(film.frames.slice(0, tick(turn.time)), saved.frames.slice(0, tick(turn.time)));
    assert.equal(note(saved, "FS passed " + three + " over the top"), undefined);

    for (const frame of film.frames.slice(tick(overlap.time), tick(handoff.time))) {
      assert.ok(linked(frame.matches, seam, three) && linked(frame.matches, hook, two));
      assert.ok(linked(frame.zones, "FS", two) && linked(frame.zones, "FS", three));
      const [px, py] = point(play, frame, "defense", "FS");
      const [sx, sy] = point(play, frame, "offense", two);
      const [wx, wy] = point(play, frame, "offense", three);
      assert.ok(py > Math.max(sy, wy) && px >= Math.min(sx, wx) && px <= Math.max(sx, wx));
    }

    const release = film.frames[tick(handoff.time)];
    const [dx, dy] = point(play, release, "defense", seam);
    const [wx, wy] = point(play, release, "offense", three);
    assert.ok(Math.abs(dx - wx) <= 4.4 && dy >= wy + .12);
    assert.ok(linked(release.zones, "FS", two) && !linked(release.zones, "FS", three));
    assert.ok(linked(release.matches, seam, three) && linked(release.matches, hook, two));
    assert.ok(film.pass.start > handoff.time);
  });

  test(`fast No. 3 in the flat leaves the original Rip/Liz exchange in place (${hash} HS hash)`, () => {
    const { play, replay, two, three, seam, hook } = rep(index + 1, hash);
    const film = simulate(play, replay);
    const saved = priorFilm(play, replay);
    assert.ok(linked(note(film, "push to fast No. 3").links, seam, three));
    assert.ok(linked(note(film, "seam carry after the fast No. 3 push").links, hook, two));
    assert.equal(note(film, "turns with " + three), undefined);
    assert.deepEqual(film.frames, saved.frames);
    assert.deepEqual(film.events, saved.events);
  });

  test(`the Rip/Liz post keeps both threats when the wheel defender is too slow to hold depth (${hash} HS hash)`, () => {
    const base = rep(index, hash);
    const { play, replay, two, three, seam, hook } = rep(index + 2, hash);
    const expected = structuredClone(base.play);
    expected.defense.find(player => player.id === seam).speed = 7.1;
    assert.deepEqual(play, expected);
    assert.deepEqual(replay, base.replay);
    const film = simulate(play, replay);
    const turn = note(film, "turns with " + three);
    assert.ok(turn && film.pass.start > turn.time + .25);
    assert.equal(note(film, "FS passed " + three + " over the top"), undefined);
    for (const frame of film.frames.slice(tick(turn.time), tick(film.pass.start))) {
      assert.ok(linked(frame.matches, seam, three) && linked(frame.matches, hook, two));
      assert.ok(linked(frame.zones, "FS", two) && linked(frame.zones, "FS", three));
    }
  });
}

test("Rip/Liz releases the wheel and seam separately as each assigned teammate gets in position", () => {
  const { play, two, three, seam, hook, sign } = rep(0, "left");
  const actors = players => players.map(player => ({ player, pos: [player.x, player.y] }));
  const offense = actors(play.offense);
  const defense = actors(play.defense.filter(player => ["FS", seam, hook].includes(player.id)));
  const [post, carry, wall] = ["FS", seam, hook].map(id => defense.find(player => player.player.id === id));
  const [wheel, slot] = [three, two].map(id => offense.find(player => player.player.id === id));
  const unit = startCoverage(play, offense, defense, [], player => player.id);
  const help = target => linked(zoneLinks(unit), "FS", target);
  const handoff = target => unit.notes.find(event => event.text.startsWith("FS passed " + target + " over the top"));
  wheel.pos = [wheel.pos[0] + 5 * sign, 1.1];
  slot.pos[1] = 3.9;
  readCoverage(unit, .52, 70);
  assert.equal(carry.matched, three);
  assert.equal(post.coverage.focus, two);

  wheel.pos[0] += 1.8 * sign;
  wheel.pos[1] = 1.7;
  slot.pos[1] = 6.6;
  wall.pos = [slot.pos[0], 4.4];
  readCoverage(unit, .76, 70);
  assert.equal(wall.matched, two);
  assert.ok(help(two) && !help(three));

  wheel.pos[1] = 4.8;
  slot.pos[1] = 8.4;
  wall.pos[1] = 6.5;
  carry.pos = [wheel.pos[0], 5.07];
  carry.velocity = [0, 1.2];
  readCoverage(unit, .96, 70);
  assert.ok(help(two) && help(three), "The seam defender is briefly ahead but cannot hold depth");
  assert.equal(handoff(three), undefined);

  wheel.pos[1] = 6.08;
  slot.pos[1] = 9.75;
  wall.pos[1] = 8.65;
  carry.pos[1] = 7.3;
  carry.velocity = [0, 8.5];
  carry.blocked = {};
  readCoverage(unit, 1.12, 70);
  assert.ok(help(three), "A blocked seam defender cannot take the wheel");
  assert.equal(handoff(three), undefined);

  wheel.pos[1] = 7.35;
  slot.pos[1] = 10.96;
  carry.pos = [wheel.pos[0] + 5.2 * sign, 8.55];
  carry.blocked = null;
  readCoverage(unit, 1.28, 70);
  assert.ok(help(three), "The seam defender remains outside the wheel's reach");
  assert.equal(handoff(three), undefined);

  wheel.pos[1] = 8.64;
  slot.pos[1] = 12.25;
  carry.pos = [wheel.pos[0] + .65 * sign, 9.45];
  wall.pos[1] = 11.3;
  readCoverage(unit, 1.44, 70);
  assert.ok(linked(handoff(three).links, seam, three));
  assert.ok(help(two) && !help(three));
  assert.equal(handoff(two), undefined);

  wheel.pos[1] = 9.9;
  slot.pos[1] = 13.54;
  carry.pos[1] = 10.9;
  wall.pos[1] = 14.2;
  readCoverage(unit, 1.6, 70);
  assert.ok(linked(handoff(two).links, hook, two));
  assert.ok(!help(two) && !help(three));
});

test("Rip/Liz respects a locked seam defender when no fast No. 3 push was called", () => {
  const { play, replay, two, three, seam } = rep(0, "left");
  Object.assign(play.defense.find(player => player.id === seam), { matchRule: "lock", match: two });
  const film = simulate(play, replay);
  const saved = priorFilm(play, replay);
  assert.ok(linked(note(film, "on " + two + " · man lock").links, seam, two));
  assert.equal(note(film, "on " + three + " · push to fast No. 3"), undefined);
  assert.equal(note(film, "turns with " + three), undefined);
  assert.deepEqual(film.frames, saved.frames);
  assert.deepEqual(film.events, saved.events);
});
