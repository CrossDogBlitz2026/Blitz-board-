import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { readCoverage, startCoverage } from "../dist/coverage.js";
import { simulate, STEP } from "../dist/simulation.js";
import { COVERAGE_VERSION } from "../dist/situation.js";

const { cases } = JSON.parse(readFileSync(new URL("fixtures/v9-rip-crossing-replays.json", import.meta.url), "utf8"));
const frameAt = (film, time) => film.frames[Math.round(time / STEP)];
const walling = (frame, defender, receiver = "H") =>
  frame.zones?.some(([id, key, technique]) => id === defender && key === receiver && technique === "wall");
const handoffs = events => events.filter(event => event.text.includes("passed the crosser H"));
const position = (play, frame, team, id) => frame[team][play[team].findIndex(player => player.id === id)];

for (const { name, setup, replay } of cases) {
  const left = setup.hash === "left";
  const direction = left ? -1 : 1;
  const [first, next] = left ? ["MIKE", "WILL"] : ["WILL", "MIKE"];

  test(`Rip/Liz keeps the first hook on the crosser while help is distant or occupied (${name})`, () => {
    const old = simulate(setup, replay);
    const current = simulate(setup, { ...replay, coverageVersion: COVERAGE_VERSION });
    const early = frameAt(old, 1.13);
    const [crossX] = position(setup, early, "offense", "H");
    const [helpX] = position(setup, early, "defense", next);
    assert.ok(walling(early, next) && Math.abs(helpX - crossX) > 7.5);
    for (const frame of current.frames.slice(Math.round(.88 / STEP), Math.round(current.pass.start / STEP))) {
      assert.ok(walling(frame, first));
      assert.ok(!walling(frame, next));
    }
    assert.ok(walling(frameAt(current, 1.55), next, "Y"), "the other hook has its own receiver");
    assert.ok(current.coverage.notes.some(event => event.text.includes("stayed with crosser H")));
    assert.equal(handoffs(current.coverage.notes).length, 0);
  });

  test(`Rip/Liz hands the shallow off once the receiving hook is in range (${name})`, () => {
    const play = structuredClone(setup);
    const helper = play.defense.find(player => player.id === next);
    const x = direction * 6.1;
    Object.assign(helper, { x, y: 5.95, path: [[x, 5.95]], fixedAlignment: true });
    const film = simulate(play, { ...replay, coverageVersion: COVERAGE_VERSION });
    const [handoff] = handoffs(film.coverage.notes);
    assert.ok(handoff && handoff.time > 1.13);
    assert.deepEqual(handoff.links, [[next, "H"]]);
    assert.ok(walling(frameAt(film, handoff.time - STEP), first));
    const frame = frameAt(film, handoff.time);
    const [rx, ry] = position(play, frame, "offense", "H");
    const [dx, dy] = position(play, frame, "defense", next);
    assert.ok(Math.abs(rx - dx) <= 3.8 && Math.abs(ry - dy) <= 3.6);
    assert.ok(walling(frame, next) && !walling(frame, first));
    assert.equal(handoffs(film.coverage.notes).length, 1);
  });

  test(`a blocked hook or one carrying another crosser cannot take the shallow (${name})`, () => {
    for (const busy of [true, false]) {
      const play = structuredClone(setup);
      const offense = play.offense.map(player => ({ player, pos: [player.x, player.y] }));
      const crosser = offense.find(athlete => athlete.player.id === "H");
      const other = offense.find(athlete => athlete.player.id === "RB");
      for (const athlete of offense) if (athlete !== crosser && athlete !== other) athlete.player.path = [];
      other.isBlocking = !busy;
      const actor = (id, pos) => ({ player: play.defense.find(player => player.id === id), pos });
      const initial = actor(first, [-direction * 3, 5.1]);
      const helper = actor(next, [direction * 5, 5.6]);
      const unit = startCoverage(play, offense, [initial, helper], [], player => player.id);
      crosser.pos = [-direction * 2.8, 4];
      other.pos = [direction * 9.4, 5.25];
      readCoverage(unit, .55, unit.goal);
      assert.equal(initial.coverage.focus, "H");
      assert.equal(helper.coverage.focus, busy ? "RB" : null);

      crosser.pos = [direction * 2.5, 4.3];
      other.pos = [direction * 8.25, 5.4];
      helper.blocked = !busy;
      readCoverage(unit, 1.15, unit.goal);
      assert.equal(initial.coverage.focus, "H");
      assert.equal(helper.coverage.focus, busy ? "RB" : null);
      assert.equal(handoffs(unit.notes).length, 0);

      other.isBlocking = true;
      helper.blocked = false;
      crosser.pos[0] = direction * 3.4;
      readCoverage(unit, 1.25, unit.goal);
      if (busy) {
        assert.equal(initial.coverage.focus, "H");
        crosser.pos[0] = direction * 4.3;
        readCoverage(unit, 1.35, unit.goal);
      }
      assert.equal(helper.coverage.focus, "H");
      assert.deepEqual(handoffs(unit.notes).map(event => event.links), [[[next, "H"]]]);
    }
  });
}
