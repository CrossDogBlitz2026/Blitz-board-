import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { coveragePlan, readCoverage, startCoverage } from "../dist/coverage.js";
import { importPractice, setupPracticeRep } from "../dist/practice.js";
import { createPlay, makeOffense, simulate, STEP } from "../dist/simulation.js";
import { applyHash, COVERAGE_VERSION, hashOffset, shiftedPlayer } from "../dist/situation.js";

function setupOnHash(call, defense, hash) {
  const side = hash === "left" ? "L" : "R";
  const setup = createPlay(call.replace("Side", side), defense);
  applyHash(setup, hash, "hs");
  return setup;
}

function observedReleases(setup) {
  const actors = players => players.map(player => ({ player, pos: [player.x, player.y] }));
  const offense = actors(setup.offense);
  const defense = actors(setup.defense);
  const unit = startCoverage(setup, offense, defense, [], player => player.id);
  const side = unit.read.strong;
  const receivers = unit.read[side].map(({ id }) => offense.find(athlete => athlete.player.id === id));
  const defender = id => defense.find(athlete => athlete.player.id === id);
  return { unit, receivers, defender, sign: side === "left" ? -1 : 1,
    high: defender(side === "left" ? "FS" : "SS"),
    back: defender(side === "left" ? "SS" : "FS"),
    corner: defender(side === "left" ? "LCB" : "RCB"),
    read: time => readCoverage(unit, time, unit.goal) };
}

const passTo = (unit, from, to, receiver) => unit.notes.find(note => note.text.startsWith(from.player.id + " passed ")
  && note.links.some(([defender, route]) => defender === to.player.id && route === receiver.player.id));
const hasLink = (links, defender, receiver) => links?.some(([d, r]) => d === defender && r === receiver);
const position = (setup, frame, team, id) => frame[team][setup[team].findIndex(player => player.id === id)];

function assertOverTop(setup, frame, defender, receiver) {
  const [x, y] = position(setup, frame, "defense", defender);
  const [keyX, keyY] = position(setup, frame, "offense", receiver);
  assert.ok(Math.abs(x - keyX) <= 4.4, `${defender} must be within reach of ${receiver}`);
  assert.ok(y > keyY, `${defender} must be over the top of ${receiver}`);
}

test("the coach review import preserves the helper lock controls in playable film", async () => {
  const file = new URL("../docs/examples/trips-bunch-coach-review.json", import.meta.url);
  const script = importPractice(JSON.parse(await readFile(file, "utf8")));
  const pairs = [
    { hash: "left", defense: "poach", safety: "SS", helper: "FS", route: "H", lock: "left1", other: "X" },
    { hash: "left", defense: "box", safety: "FS", helper: "LCB", route: "X", lock: "left3", other: "H" },
    { hash: "right", defense: "poach", safety: "FS", helper: "SS", route: "Y", lock: "right1", other: "Z" },
    { hash: "right", defense: "box", safety: "SS", helper: "RCB", route: "Z", lock: "right3", other: "Y" },
  ];
  assert.equal(script?.reps.length, pairs.length * 2);
  for (const [index, { hash, defense, safety, helper, route, lock, other }] of pairs.entries()) {
    const [stock, control] = script.reps.slice(index * 2, index * 2 + 2);
    assert.deepEqual(control.replay, stock.replay);
    assert.equal(stock.replay.seed, 27);
    assert.equal(stock.replay.coverageVersion, 6);
    const setup = setupPracticeRep(script, stock);
    const locked = setupPracticeRep(script, control);
    assert.deepEqual([setup.ballOn, setup.down, setup.toGo, setup.hash], [30, 1, 10, hash]);
    assert.equal(setup.defenseCall, defense);
    const expected = structuredClone(setup);
    Object.assign(expected.defense.find(player => player.id === helper), { matchRule: "lock", match: lock });
    assert.deepEqual(locked, expected);

    const passesToHelper = note => note.text.startsWith(safety + " passed " + route + " ") && hasLink(note.links, helper, route);
    const calledFilm = simulate(setup, stock.replay);
    const exchange = calledFilm.coverage.notes.find(passesToHelper);
    assert.ok(exchange, hash + " " + defense + " stock handoff");
    const at = Math.round(exchange.time / STEP);
    assert.ok(hasLink(calledFilm.frames[at - 1].zones, safety, route));
    assert.ok(hasLink(calledFilm.frames[at].matches, helper, route));
    assertOverTop(setup, calledFilm.frames[at], helper, route);

    const controlFilm = simulate(locked, control.replay);
    assert.ok(!controlFilm.coverage.notes.some(passesToHelper));
    const sameMoment = controlFilm.frames[at];
    assert.ok(hasLink(sameMoment.matches, helper, other));
    assert.ok(hasLink(sameMoment.matches, safety, route) || hasLink(sameMoment.zones, safety, route));
  }
});

test("current Bunch Box keeps the Mike from locking a wide vertical in the original review reps", async () => {
  const file = new URL("../docs/examples/trips-bunch-coach-review.json", import.meta.url);
  const script = importPractice(JSON.parse(await readFile(file, "utf8")));
  for (const [index, receiver] of [[2, "Y"], [6, "H"]]) {
    const rep = script.reps[index];
    const setup = setupPracticeRep(script, rep);
    const oldFilm = simulate(setup, rep.replay);
    const corrected = simulate(setup, { ...rep.replay, coverageVersion: COVERAGE_VERSION });
    const at = Math.round(1.69 / STEP);
    assert.ok(hasLink(oldFilm.frames[at].matches, "MIKE", receiver));
    assert.ok(!corrected.frames.some(frame => hasLink(frame.matches, "MIKE", receiver)));
    assert.ok(hasLink(corrected.frames[at].matches, "NCB", receiver));
  }
});

const wheelCases = JSON.parse(await readFile(new URL("fixtures/v8-poach-wheel-replays.json", import.meta.url), "utf8")).cases;
for (const { name, setup, replay } of wheelCases) {
  const left = setup.hash === "left";
  const safety = left ? "SS" : "FS";
  const helper = left ? "FS" : "SS";
  const field = left ? "right" : "left";
  const at = (film, time) => film.frames[Math.round(time / STEP)];

  test(`Poach holds the established seam until the helper is on top of the wheel (${name})`, () => {
    const [, two, three] = coveragePlan(setup).read[field];
    const film = simulate(setup, { ...replay, coverageVersion: COVERAGE_VERSION });
    const turn = film.coverage.notes.find(note => note.text.includes("wheel turned up") && hasLink(note.links, helper, three.id));
    const handoff = film.coverage.notes.find(note => note.text.startsWith(safety + " passed ") && hasLink(note.links, helper, three.id));
    assert.ok(turn && handoff && handoff.time > turn.time);
    assert.ok(film.coverage.notes.some(note => hasLink(note.links, safety, two.id) && hasLink(note.links, safety, three.id)));

    const beforeTurn = at(film, turn.time - STEP);
    const turnFrame = at(film, turn.time);
    const [x, y] = position(setup, turnFrame, "offense", three.id);
    const [earlierX, earlierY] = position(setup, at(film, turn.time - .17), "offense", three.id);
    assert.ok(y >= 3.6 && y - earlierY > Math.abs(x - earlierX));
    assert.ok(!hasLink(beforeTurn.matches, helper, three.id));
    assert.ok(hasLink(turnFrame.matches, helper, three.id));
    assert.ok(Math.abs(position(setup, turnFrame, "defense", helper)[0] - x) > 4.4);

    for (const frame of film.frames.slice(Math.round(turn.time / STEP), Math.round(handoff.time / STEP))) {
      assert.ok(hasLink(frame.zones, safety, two.id));
      assert.ok(!hasLink(frame.matches, safety, two.id));
    }
    assertOverTop(setup, at(film, handoff.time - STEP), safety, two.id);
    const exchange = at(film, handoff.time);
    assertOverTop(setup, exchange, helper, three.id);
    assert.ok(hasLink(exchange.matches, helper, three.id));
    assert.ok(hasLink(exchange.matches, safety, two.id));
  });

  test(`Poach keeps the seam when the wheel helper is locked elsewhere (${name})`, () => {
    const locked = structuredClone(setup);
    Object.assign(locked.defense.find(player => player.id === helper), {
      matchRule: "lock", match: left ? "left1" : "right1"
    });
    const [, two, three] = coveragePlan(locked).read[field];
    const film = simulate(locked, { ...replay, coverageVersion: COVERAGE_VERSION });
    const split = film.coverage.notes.find(note => hasLink(note.links, safety, two.id) && hasLink(note.links, safety, three.id));
    assert.ok(split);
    assert.ok(hasLink(at(film, split.time + .45).zones, safety, two.id));
    assert.ok(!film.frames.some(frame => hasLink(frame.matches, helper, three.id)));
    assert.ok(!film.coverage.notes.some(note => note.text.startsWith(safety + " passed ") && hasLink(note.links, helper, three.id)));
  });

  test(`an out that stays flat keeps its original read (${name})`, () => {
    const flat = structuredClone(setup);
    const [, two, three] = coveragePlan(flat).read[field];
    three.path = [...three.path.slice(0, 2), [three.x + (left ? 20 : -20), 2.1]];
    const film = simulate(flat, { ...replay, coverageVersion: COVERAGE_VERSION });
    assert.ok(hasLink(at(film, 1.9).zones, safety, two.id));
    assert.ok(!film.frames.some(frame => hasLink(frame.matches, helper, three.id)));
    assert.ok(!film.coverage.notes.some(note => note.text.includes("wheel turned up")));
  });
}

for (const hash of ["left", "right"]) {
  test(`stock bunch splits stay intact to the field and boundary (${hash} HS hash)`, () => {
    for (const side of ["L", "R"]) {
      const setup = createPlay("bunch" + side + "Switch", "box");
      const { read } = coveragePlan(setup);
      const before = read[read.strong].map(receiver => receiver.x - read.center);
      applyHash(setup, hash, "hs");
      const moved = coveragePlan(setup).read;
      assert.equal(moved.center, hashOffset(hash, "hs"));
      assert.ok(moved.checks, moved.text);
      const after = moved[moved.strong].map(receiver => receiver.x - moved.center);
      assert.ok(after.every((split, index) => Math.abs(split - before[index]) < .0001));
      assert.deepEqual(setup.offense, makeOffense(setup.offenseCall, setup.personnel, setup.formation, hash, "hs"));
    }
  });

  test(`the Box hook only carries a reachable third vertical in its lane (${hash} HS hash)`, () => {
    for (const [width, expectedCarry] of [[10, true], [20, false]]) {
      const { receivers: [one, two, three], high, corner, defender, sign, read } = observedReleases(setupOnHash("bunchSideSwitch", "box", hash));
      const mike = defender("MIKE");
      corner.matched = one.player.id;
      high.matched = two.player.id;
      three.pos = [sign * width, 7];
      mike.pos = [sign * (width - 1.5), 6.05];
      read(1.3);
      assert.equal(mike.matched === three.player.id, expectedCarry);
    }
  });

  test(`Trips Poach keeps No. 3 capped until the backside safety is in phase (${hash} HS hash)`, () => {
    const { unit, receivers: [, two, three], high, back, sign, read } = observedReleases(setupOnHash("tripsSideVerts", "poach", hash));
    assert.equal(unit.read.checks, true);
    three.pos[1] = 3.1;
    read(.45);
    assert.equal(high.coverage.focus, three.player.id);
    assert.equal(back.coverage.focus, three.player.id);

    two.pos[1] = 6.5;
    three.pos[1] = 6.7;
    back.pos = [three.pos[0] - sign * 6, 12];
    read(.85);
    assert.equal(back.matched, three.player.id);
    assert.equal(high.coverage.focus, three.player.id);
    assert.ok(!high.matched);
    assert.ok(!passTo(unit, high, back, three));

    three.pos[1] = 7.9;
    back.pos = [three.pos[0], 7.2];
    read(1);
    assert.equal(high.coverage.focus, three.player.id);
    assert.ok(!high.matched);

    three.pos[1] = 9.1;
    back.pos[1] = 12;
    back.blocked = true;
    read(1.15);
    assert.equal(high.coverage.focus, three.player.id);
    assert.ok(!high.matched);
    assert.ok(!passTo(unit, high, back, three));

    three.pos[1] = 10.3;
    back.blocked = false;
    read(1.3);
    assert.equal(high.matched, two.player.id);
    assert.equal(passTo(unit, high, back, three)?.time, 1.3);
  });

  test(`Trips Poach keeps the overlap when the backside safety has a different job (${hash} HS hash)`, () => {
    const setup = setupOnHash("tripsSideVerts", "poach", hash);
    const backID = hash === "left" ? "SS" : "FS";
    const player = setup.defense.find(player => player.id === backID);
    player.matchRule = "lock";
    player.match = hash === "left" ? "right1" : "left1";
    const { unit, receivers: [, two, three], high, back, read } = observedReleases(setup);
    three.pos[1] = 3;
    read(.45);
    two.pos[1] = 6.5;
    three.pos[1] = 6.7;
    back.pos = [three.pos[0], 12];
    read(.85);
    assert.equal(back.matched, player.match === "right1" ? "Z" : "X");
    assert.equal(high.coverage.focus, three.player.id);
    assert.ok(!high.matched);
    assert.ok(!passTo(unit, high, back, three));
  });

  test(`Bunch Box caps the first inside release until the outside corner can take it (${hash} HS hash)`, () => {
    const { unit, receivers: [point, two, three], high, corner, sign, read } = observedReleases(setupOnHash("bunchSideSwitch", "box", hash));
    assert.equal(unit.read.checks, true);
    point.pos = [two.pos[0] - sign * .65, 3.2];
    read(.45);
    assert.equal(high.coverage.focus, point.player.id);

    point.pos[1] = 6.5;
    three.pos[1] = 4;
    corner.pos = [point.pos[0] + sign * 6, 12];
    read(.85);
    assert.equal(corner.matched, point.player.id);
    assert.equal(high.coverage.focus, point.player.id);
    assert.ok(!high.matched);

    point.pos[1] = 8.3;
    three.pos[1] = 6.5;
    read(1.07);
    assert.equal(high.coverage.focus, point.player.id);
    assert.ok(!high.matched);
    assert.ok(!passTo(unit, high, corner, point));

    point.pos[1] = 9.6;
    three.pos[1] = 7.8;
    corner.pos = [point.pos[0] + sign, 12];
    read(1.23);
    assert.equal(high.matched, three.player.id);
    assert.equal(passTo(unit, high, corner, point)?.time, 1.23);
  });

  test(`Rip/Liz post holds No. 2 until the assigned hook takes over after fast No. 3 (${hash} HS hash)`, () => {
    const { unit, receivers: [one, two, three], defender, sign, read } = observedReleases(setupOnHash("tripsSideSail", "ripLiz", hash));
    const post = defender("FS");
    const seam = defender(hash === "left" ? "NCB" : "SS");
    const hook = defender(hash === "left" ? "WILL" : "MIKE");
    three.pos = [three.pos[0] + sign * 3.9, .7];
    two.pos[1] = 3.4;
    read(.45);
    assert.equal(seam.matched, three.player.id);
    assert.equal(post.coverage.focus, two.player.id);

    two.pos[1] = 6.6;
    one.pos[1] = 6.8;
    hook.pos = [two.pos[0], 5.2];
    read(.85);
    assert.equal(hook.matched, two.player.id);
    assert.equal(post.coverage.focus, two.player.id);
    assert.ok(!passTo(unit, post, hook, two));

    two.pos[1] = 7.9;
    hook.pos[1] = 10.2;
    read(1.02);
    assert.notEqual(post.coverage.focus, two.player.id);
    assert.equal(passTo(unit, post, hook, two)?.time, 1.02);
  });

  test(`stock Trips Poach and Bunch Box show the inside cap and Box handoff in film (${hash} HS hash)`, () => {
    const safety = hash === "left" ? "FS" : "SS";
    const trips = setupOnHash("tripsSideVerts", "poach", hash);
    const tripsFilm = simulate(trips, { seed: 27 });
    const three = hash === "left" ? "Y" : "H";
    const tripsFrame = tripsFilm.frames[Math.round(1.3 / STEP)];
    assert.ok(hasLink(tripsFrame.zones, safety, three));
    assertOverTop(trips, tripsFrame, safety, three);

    const bunch = setupOnHash("bunchSideSwitch", "box", hash);
    const bunchFilm = simulate(bunch, { seed: 27 });
    const point = hash === "left" ? "X" : "Z";
    const bunchFrame = bunchFilm.frames[Math.round(.63 / STEP)];
    assert.ok(hasLink(bunchFrame.zones, safety, point));

    const corner = hash === "left" ? "LCB" : "RCB";
    const next = hash === "left" ? "H" : "Y";
    const release = bunchFilm.coverage.notes.find(note => note.text.startsWith(safety + " passed ")
      && hasLink(note.links, corner, point));
    assert.ok(release);
    const index = Math.round(release.time / STEP);
    assert.ok(hasLink(bunchFilm.frames[index - 1].zones, safety, point));
    assertOverTop(bunch, bunchFilm.frames[index - 1], safety, point);
    assert.ok(hasLink(bunchFilm.frames[index].matches, corner, point));
    assertOverTop(bunch, bunchFilm.frames[index], corner, point);
    assert.ok(hasLink(bunchFilm.frames[index].zones, safety, next));
    assert.ok(bunchFilm.frames.slice(index + 1).some(frame => hasLink(frame.matches, safety, next)));
  });

  test(`stock field-side Trips Poach shows the backside safety in phase at the exchange (${hash} HS hash)`, () => {
    const trips = createPlay(hash === "left" ? "tripsRVerts" : "tripsLVerts", "poach");
    applyHash(trips, hash, "hs");
    const film = simulate(trips, { seed: 27 });
    const first = hash === "left" ? "SS" : "FS";
    const helper = hash === "left" ? "FS" : "SS";
    const [two, three] = hash === "left" ? ["Y", "H"] : ["H", "Y"];
    const exchange = film.coverage.notes.find(note => note.text.startsWith(first + " passed ") && hasLink(note.links, helper, three));
    assert.ok(exchange);
    const index = Math.round(exchange.time / STEP);
    assert.ok(hasLink(film.frames[index - 1].zones, first, three));
    assert.ok(hasLink(film.frames[index].matches, first, two));
    assert.ok(hasLink(film.frames[index].matches, helper, three));
    assertOverTop(trips, film.frames[index], helper, three);
  });

  test(`Bunch Box leaves the short out with the apex and falls back without a tight bunch (${hash} HS hash)`, () => {
    const tight = observedReleases(setupOnHash("bunchSideSpot", "box", hash));
    const [one, , three] = tight.receivers;
    one.pos[1] = 3.1;
    three.pos = [three.pos[0] + tight.sign * 3.9, .7];
    tight.read(.45);
    assert.equal(tight.defender("NCB").matched, three.player.id);
    assert.equal(tight.high.coverage.focus, one.player.id);

    const spread = setupOnHash("bunchSideSwitch", "box", hash);
    const point = hash === "left" ? "X" : "Z";
    spread.offense = spread.offense.map(player => player.id === point ? shiftedPlayer(player, hash === "left" ? -2.5 : 2.5) : player);
    spread.customOffense = true;
    const fallback = observedReleases(spread);
    assert.equal(fallback.unit.read.checks, false);
    assert.equal(fallback.high.coverage.key, "quarterSafety");
    assert.equal(fallback.corner.coverage.key, "quarterCorner");
  });

  test(`Special and Palms keep their called short-out exchanges (${hash} HS hash)`, () => {
    const { receivers: [, two, three], high, defender, sign, read } = observedReleases(setupOnHash("tripsSideSail", "stubbie", hash));
    three.pos = [three.pos[0] + sign * 3.9, .7];
    two.pos[1] = 6.6;
    read(.7);
    assert.equal(defender("NCB").matched, three.player.id);
    assert.equal(high.matched, two.player.id);

    const palms = observedReleases(setupOnHash("tripsSideVerts", "palms", hash));
    const [outside, slot] = palms.receivers;
    slot.pos = [slot.pos[0] + sign * 3.9, .7];
    outside.pos[1] = 6.6;
    palms.read(.7);
    assert.equal(palms.corner.matched, slot.player.id);
    assert.equal(palms.high.matched, outside.player.id);
  });

  test(`Special and Palms keep their original vertical keys without a short-out cue (${hash} HS hash)`, () => {
    const special = observedReleases(setupOnHash("tripsSideVerts", "stubbie", hash));
    const [, two, three] = special.receivers;
    three.pos[1] = 3.2;
    special.read(.45);
    assert.equal(special.high.coverage.focus, three.player.id);

    two.pos[1] = 5.8;
    three.pos[1] = 4.2;
    special.read(.75);
    assert.equal(special.high.coverage.focus, three.player.id);

    two.pos[1] = 7.2;
    three.pos[1] = 6.6;
    special.read(1.05);
    assert.equal(special.high.matched, three.player.id);
    assert.equal(special.defender("NCB").matched, two.player.id);

    const palms = observedReleases(setupOnHash("tripsSideVerts", "palms", hash));
    const [outside, slot] = palms.receivers;
    outside.pos[1] = 6.5;
    slot.pos[1] = 6.4;
    palms.read(.85);
    assert.equal(palms.high.matched, slot.player.id);
    assert.equal(palms.corner.matched, outside.player.id);
  });
}
