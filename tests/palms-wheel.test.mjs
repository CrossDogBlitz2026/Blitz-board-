import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { coveragePlan, readCoverage, startCoverage, zoneLinks } from "../dist/coverage.js";
import { importPractice, setupPracticeRep } from "../dist/practice.js";
import { breaksOnPass } from "../dist/quarterback.js";
import { simulate, STEP } from "../dist/simulation.js";
import { PALMS_WHEEL_COVERAGE_VERSION } from "../dist/situation.js";

const file = new URL("../docs/examples/palms-wheel-coach-review.json", import.meta.url);
const script = importPractice(JSON.parse(readFileSync(file, "utf8")));

function doubles(hash, index) {
  assert.equal(script?.reps.length, 6);
  const rep = script.reps[index];
  const play = setupPracticeRep(script, rep);
  assert.deepEqual([play.hash, play.hashProfile, play.ballOn, play.down, play.toGo], [hash, "hs", 30, 1, 10]);
  assert.equal(rep.replay.coverageVersion, PALMS_WHEEL_COVERAGE_VERSION);
  assert.equal(rep.replay.seed, 27);
  const side = hash === "left" ? "right" : "left";
  const sign = side === "right" ? 1 : -1;
  const corner = side === "right" ? "RCB" : "LCB";
  const safety = side === "right" ? "SS" : "FS";
  const [one, two] = coveragePlan(play).read[side];
  return { play, replay: rep.replay, one: one.id, two: two.id, corner, safety, sign };
}

const tick = time => Math.round(time / STEP);
const at = (film, time) => film.frames[tick(time)];
const linked = (links, a, b) => links?.some(([id, target]) => id === a && target === b) ?? false;
const point = (play, frame, team, id) => frame[team][play[team].findIndex(player => player.id === id)];
const note = (film, cue) => film.coverage.notes.find(event => event.text.includes(cue));
const prior = (play, film) => simulate(play, { ...film.replay, coverageVersion: 11 });

for (const [hash, index] of [["left", 0], ["right", 3]]) {
  test(`Palms shades the out-and-up until the trap corner has leverage (${hash} HS hash)`, () => {
    const { play, replay, corner, safety, one, two } = doubles(hash, index);
    const film = simulate(play, replay);
    const previous = prior(play, film);
    const trap = note(film, "Palms trap on No. 2 out");
    const turn = note(film, "after the Palms trap");
    const shade = note(film, "shades " + two + "'s wheel");
    const pass = film.coverage.notes.find(event => event.text.startsWith(safety + " passed " + two));
    assert.ok(trap && turn && shade && pass && trap.time < turn.time && turn.time === shade.time && shade.time < pass.time);
    assert.ok(linked(trap.links, corner, two) && linked(pass.links, corner, two));
    assert.ok(linked(shade.links, safety, one) && linked(shade.links, safety, two));
    assert.equal(note(previous, "after the Palms trap"), undefined);
    assert.deepEqual(film.frames.slice(0, tick(turn.time)), previous.frames.slice(0, tick(turn.time)));

    const initial = point(play, at(film, turn.time - .1), "offense", two);
    const plant = point(play, at(film, turn.time), "offense", two);
    assert.ok(plant[1] - initial[1] > .45 && Math.abs(plant[0] - initial[0]) < .3);
    for (const frame of film.frames.slice(tick(shade.time), tick(pass.time))) {
      assert.ok(linked(frame.zones, safety, two));
      assert.ok(linked(frame.matches, safety, one) && linked(frame.matches, corner, two));
      assert.ok(point(play, frame, "defense", safety)[1] >= point(play, frame, "offense", one)[1] + .12);
    }
    const release = at(film, pass.time);
    const [cx, cy] = point(play, release, "defense", corner);
    const [wx, wy] = point(play, release, "offense", two);
    assert.ok(Math.abs(cx - wx) <= 4.4 && cy >= wy + .12);
    assert.ok(linked(release.matches, corner, two) && linked(release.matches, safety, one));
    assert.ok(!linked(release.zones, safety, two));
  });

  test(`the same out staying flat keeps the original trap (${hash} HS hash)`, () => {
    const { play, replay, one, two, corner, safety } = doubles(hash, index + 1);
    const film = simulate(play, replay);
    const old = prior(play, film);
    assert.ok(linked(note(film, "Palms trap on No. 2 out")?.links, corner, two));
    assert.ok(linked(note(film, "Palms exchange to No. 1")?.links, safety, one));
    assert.equal(note(film, "after the Palms trap"), undefined);
    assert.deepEqual(film.frames, old.frames);
    assert.deepEqual(film.events, old.events);
  });

  test(`a locked corner keeps No. 1 while the safety still helps on the wheel (${hash} HS hash)`, () => {
    const { play, replay, one, two, corner, safety } = doubles(hash, index + 2);
    const film = simulate(play, replay);
    const help = note(film, "shades " + two + "'s wheel");
    assert.ok(help);
    assert.ok(!film.coverage.notes.some(event => event.text.startsWith(safety + " passed " + two)));
    for (const frame of film.frames.slice(tick(help.time), tick(help.time + .4))) {
      assert.ok(linked(frame.matches, corner, one));
      assert.ok(!linked(frame.matches, corner, two));
      assert.ok(linked(frame.matches, safety, one) && linked(frame.zones, safety, two));
    }
  });
}

test("a trapped corner still in contact gives Palms no release cue", () => {
  const { play, one, two, corner, safety, sign } = doubles("left", 0);
  const actors = players => players.map(player => ({ player, pos: [player.x, player.y] }));
  const offense = actors(play.offense);
  const defense = actors(play.defense.filter(player => [corner, safety].includes(player.id)));
  const [cb, high] = [corner, safety].map(id => defense.find(athlete => athlete.player.id === id));
  const [outside, slot] = [one, two].map(id => offense.find(athlete => athlete.player.id === id));
  const unit = startCoverage(play, offense, defense, [], player => player.id);
  outside.pos[1] = 6.6;
  slot.pos = [slot.player.x + sign * 4.6, 1.1];
  readCoverage(unit, .52, 70);
  assert.equal(cb.matched, two);
  assert.equal(high.matched, one);
  slot.pos[1] = 4.3;
  cb.pos = [slot.pos[0], 5.6];
  cb.velocity = [0, 8];
  cb.blocked = {};
  readCoverage(unit, .74, 70);
  assert.ok(linked(zoneLinks(unit), safety, two));
  assert.ok(!unit.notes.some(event => event.text.startsWith(safety + " passed " + two)));
  cb.blocked = null;
  slot.pos[1] = 5.25;
  cb.pos[1] = 6.8;
  readCoverage(unit, .89, 70);
  assert.ok(unit.notes.some(event => event.text.startsWith(safety + " passed " + two) && linked(event.links, corner, two)));
  assert.ok(!linked(zoneLinks(unit), safety, two));
  assert.equal(high.matched, one);
});

test("the safety helping on the wheel can break once the pass is in flight", () => {
  const defender = { player: { kind: "zone", role: "safety" }, matched: "Z", pos: [8, 14], coverage: { palmsHelp: "Y" } };
  const pass = { start: 1.6, receiver: { player: { id: "Y" } }, targetPoint: [7.6, 13.3] };
  assert.equal(breaksOnPass(defender, pass, 1.75), false);
  assert.equal(breaksOnPass(defender, pass, 1.92), true);
  defender.coverage.palmsHelp = null;
  assert.equal(breaksOnPass(defender, pass, 1.92), false);
});
