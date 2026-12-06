import assert from "node:assert/strict";
import test from "node:test";
import { createPlay, changePersonnel, simulate, STEP } from "../dist/simulation.js";
import { readCoverage, startCoverage } from "../dist/coverage.js";
import { applyDriveSnap, COVERAGE_VERSION, newDrive } from "../dist/situation.js";

const player = (play, team, id) => play[team].find(player => player.id === id);
const frameAt = (rep, time) => rep.frames[Math.round(time / STEP)];
const position = (play, frame, team, id) => frame[team][play[team].findIndex(player => player.id === id)];
const hasLink = (links, defender, receiver) => links?.some(([d, r]) => d === defender && r === receiver);

function crowdedPost(sign) {
  const play = createPlay("blank", "cover3");
  const outer = sign > 0 ? "Z" : "X";
  Object.assign(player(play, "offense", outer), { x: sign * 7.45, y: -.35,
    path: [[sign * 7.45, 9], [sign * 9.1, 18], [sign * 18, 30]] });
  Object.assign(player(play, "offense", "Y"), { x: sign, y: -6, path: [[sign, 30]] });
  play.qbProgression = ["Y", outer];
  return { play, outer };
}

test("the post safety comes back to the inside streak while the corner tops the outside route", () => {
  for (const sign of [1, -1]) {
    const { play, outer } = crowdedPost(sign);
    const before = simulate(play, { coverageVersion: 1 });
    const after = simulate(play);
    const read = frameAt(after, 1.5);
    const oldSafety = position(play, frameAt(before, 1.5), "defense", "FS");
    const [safetyX, safetyY] = position(play, read, "defense", "FS");
    assert.ok(Math.abs(oldSafety[0] - sign) > 3.5);
    assert.ok(Math.abs(safetyX - sign) < 1.8);
    assert.ok(safetyY > position(play, read, "offense", "Y")[1] + 1);
    assert.ok(hasLink(read.zones, "FS", "Y"));
    assert.ok(hasLink(read.zones, sign > 0 ? "RCB" : "LCB", outer));
    assert.ok(after.coverage.notes.some(note => note.text.includes("capped Y") && hasLink(note.links, "FS", "Y")));
  }
});

test("Cover 3 shades two inside verticals and Tampa 2 gains depth from the middle pole", () => {
  const cover3 = createPlay("verts", "cover3");
  const film = simulate(cover3);
  const split = film.coverage.notes.find(note => hasLink(note.links, "FS", "H") && hasLink(note.links, "FS", "Y"));
  assert.ok(split);
  const frame = frameAt(film, 1.5);
  const [x, y] = position(cover3, frame, "defense", "FS");
  assert.ok(Math.abs(x) <= 3.2);
  assert.ok(y > Math.max(position(cover3, frame, "offense", "H")[1], position(cover3, frame, "offense", "Y")[1]));
  const tampa = createPlay("verts", "tampa2");
  const pole = simulate(tampa);
  assert.ok(pole.frames.some(frame => position(tampa, frame, "defense", "MIKE")[1] > 14 &&
    (hasLink(frame.zones, "MIKE", "H") || hasLink(frame.zones, "MIKE", "Y"))));
});

test("the post safety stays on a live seam when a deep corner already caps the outside route", () => {
  for (const coordinatedCaps of [false, true]) {
    const play = createPlay("blank", "cover3");
    for (const [id, x] of [["Y", .9], ["Z", 7.2]]) {
      Object.assign(player(play, "offense", id), { x, y: -1.2, path: [[x, 28]] });
    }
    const offense = play.offense.map(player => ({ player, pos: [player.x, player.y] }));
    const corner = { player: player(play, "defense", "RCB"), pos: [7.9, 20] };
    const safety = { player: player(play, "defense", "FS"), pos: [0, 18] };
    const unit = startCoverage(play, offense, [corner, safety], [], player => player.id, { coordinatedCaps });
    const seam = offense.find(athlete => athlete.player.id === "Y");
    const outside = offense.find(athlete => athlete.player.id === "Z");
    seam.pos = [.9, 3.3];
    outside.pos = [7.2, 8.2];
    readCoverage(unit, .7, 70);
    assert.equal(safety.coverage.focus, "Y");
    seam.pos = [.9, 4.2];
    outside.pos = [7.2, 18];
    readCoverage(unit, 1.25, 70);
    assert.equal(corner.coverage.focus, "Z");
    assert.equal(safety.coverage.focus, coordinatedCaps ? "Y" : "Z");
    if (coordinatedCaps) assert.ok(Math.abs(safety.coverage.goal[0] - seam.pos[0]) < 1.5);
  }
});

test("a custom carry or lock holds its receiver even after an inside break", () => {
  for (const rule of ["vertical", "lock"]) {
    const play = createPlay("blank", "cover3");
    Object.assign(player(play, "defense", "FS"), { matchRule: rule, match: "right2" });
    player(play, "offense", "Y").path = [[10.2, 9], [-3.8, 12], [-10.2, 25]];
    player(play, "offense", "Z").path = [[21, 30]];
    const rep = simulate(play);
    const first = rep.frames.findIndex(frame => hasLink(frame.matches, "FS", "Y"));
    assert.ok(first > 0, rule);
    assert.ok(rep.frames.slice(first).every(frame => hasLink(frame.matches, "FS", "Y")));
  }
});

test("a Quarters safety can help over No. 1 without turning that help into a man lock", () => {
  const play = createPlay("blank", "quarters");
  player(play, "offense", "Y").path = [[11.2, 1.7], [21.5, 3]];
  player(play, "offense", "Z").path = [[21.3, 30]];
  const rep = simulate(play);
  assert.ok(rep.frames.some(frame => hasLink(frame.zones, "SS", "Z")));
  assert.ok(!rep.frames.some(frame => hasLink(frame.matches, "SS", "Z")));
  assert.ok(rep.frames.some(frame => hasLink(frame.matches, "RCB", "Z")));
});

test("Palms, Rip/Liz and Trips Poach still make their assigned exchanges", () => {
  const trap = createPlay("blank", "palms");
  player(trap, "offense", "Z").path = [[22, 30]];
  player(trap, "offense", "Y").path = [[15.1, 2.7], [24.8, 3.4]];
  const palms = simulate(trap, { seed: 17 }).frames.at(-1).matches;
  assert.ok(hasLink(palms, "RCB", "Y") && hasLink(palms, "SS", "Z"));

  const rip = simulate(createPlay("verts", "ripLiz"));
  assert.ok(rip.coverage.notes.some(note => hasLink(note.links, "NCB", "RB") && note.text.includes("fast No. 3")));
  assert.ok(rip.coverage.notes.some(note => hasLink(note.links, "WILL", "H") && note.text.includes("seam carry")));

  const trips = createPlay("verts", "poach");
  changePersonnel(trips, "11", "tripsRight");
  const poach = simulate(trips);
  assert.ok(hasLink(poach.frames.at(-1).matches, "FS", "H"));
  assert.ok(hasLink(poach.frames.at(-1).matches, "LCB", "X"));
});

function underneathLook(jobs, assignments) {
  const play = createPlay("blank", "cover3");
  const offense = play.offense.map(player => ({ player, pos: [player.x, player.y] }));
  const defense = play.defense.filter(player => jobs[player.id]).map(player => {
    const { zone, pos, zoneTechnique } = jobs[player.id];
    return { player: { ...player, kind: "zone", zone, zoneTechnique }, pos };
  });
  const notes = [];
  for (const [id, path] of Object.entries(assignments)) player(play, "offense", id).path = path;
  const unit = startCoverage({ ...play, defense: defense.map(athlete => athlete.player) }, offense, defense, notes, player => player.id);
  const move = (id, x, y) => { offense.find(athlete => athlete.player.id === id).pos = [x, y]; };
  const read = time => readCoverage(unit, time, 70);
  const state = id => defense.find(athlete => athlete.player.id === id).coverage;
  return { move, read, state, notes };
}

test("a hook defender passes a crosser only when the next hook defender is in range", () => {
  for (const ready of [true, false]) {
    const { move, read, state, notes } = underneathLook({
      WILL: { zone: "hookLeft", pos: [-5, 5] },
      MIKE: { zone: "hook", pos: [0, ready ? 5 : 14] }
    }, { H: [[-7.5, 4], [16, 4.3]] });
    move("H", -7.5, 4);
    read(.45);
    assert.equal(state("WILL").focus, "H");
    move("H", -1.7, 4.2);
    read(.9);
    assert.equal(notes.some(note => /passed the crosser/.test(note.text) && hasLink(note.links, "MIKE", "H")), ready);
    assert.equal(state(ready ? "MIKE" : "WILL").focus, "H");
  }
});

test("a curl-flat defender protects the higher route when the flat is threatened", () => {
  const { move, read, state } = underneathLook({
    SS: { zone: "curlRight", pos: [12, 7] },
    RCB: { zone: "flatRight", pos: [19, 4] }
  }, { Y: [[13.8, 9], [20.3, 10.3]], Z: [[23.8, 3.1]] });
  move("Y", 14, 8.5);
  move("Z", 23.8, 3.1);
  read(.7);
  assert.equal(state("SS").focus, "Y");
  assert.equal(state("RCB").focus, "Z");
  assert.ok(state("SS").goal[1] > state("RCB").goal[1] + 2);
});

test("the underneath defender stays with the seam until deep help takes over", () => {
  for (const ready of [false, true]) {
    const { move, read, state, notes } = underneathLook({
      SS: { zone: "curlRight", zoneTechnique: "seamCarry", pos: [10.6, 6.25] },
      FS: { zone: "thirdRight", pos: [ready ? 11 : 20.35, 13.8] }
    }, { Y: [[10.2, 25]] });
    move("Y", 10.2, 5.8);
    read(.4);
    assert.equal(state("SS").focus, "Y");
    assert.ok(notes.some(note => note.text.includes("carried Y underneath")));
    move("Y", 10.2, 10.7);
    read(.88);
    assert.equal(notes.some(note => /passed Y over the top/.test(note.text) && hasLink(note.links, "FS", "Y")), ready);
    assert.equal(state("SS").focus, ready ? null : "Y");
    if (!ready) assert.ok(state("SS").goal[1] < 10.7);
  }
});

test("press changes the receiver's release and press bail gains depth without a jam", () => {
  const play = createPlay("verts", "cover1");
  const corner = player(play, "defense", "LCB");
  const off = simulate(play, { seed: 12 });
  corner.pressTechnique = "jam";
  const jam = simulate(play, { seed: 12 });
  assert.ok(jam.events.some(event => event.technique === "press" && /jammed X/.test(event.text)));
  assert.ok(jam.frames.some(frame => hasLink(frame.contacts, "LCB", "X")));
  assert.ok(position(play, frameAt(off, .5), "offense", "X")[1] - position(play, frameAt(jam, .5), "offense", "X")[1] >= 1);
  corner.pressTechnique = "bail";
  const bail = simulate(play, { seed: 12 });
  assert.ok(bail.events.some(event => event.technique === "press" && event.text.includes("bailed")));
  assert.ok(bail.frames.every(frame => !hasLink(frame.contacts, "LCB", "X")));
  assert.ok(position(play, frameAt(bail, .3), "defense", "LCB")[1] > position(play, frameAt(jam, .3), "defense", "LCB")[1] + 1);

  Object.assign(corner, { pressTechnique: "jam", fixedAlignment: true, y: 8.5 });
  const fixed = simulate(play, { seed: 12 });
  assert.equal(position(play, fixed.frames[0], "defense", "LCB")[1], 8.5);
  assert.ok(fixed.events.every(event => event.technique !== "press"));
});

test("Cloud rotates a safety over the outside receiver while the corner plays underneath", () => {
  for (const [side, corner, key] of [["Left", "LCB", "X"], ["Right", "RCB", "Z"]]) {
    const play = createPlay("verts", "cloud" + side);
    const film = simulate(play, { seed: 12 });
    assert.equal(player(play, "defense", "SS").zone, "third" + side);
    assert.equal(player(play, "defense", corner).zoneTechnique, "cloud");
    assert.ok(film.events.some(event => event.technique === "press" && hasLink(event.links, corner, key)));
    const frame = frameAt(film, 1.2);
    assert.ok(position(play, frame, "defense", "SS")[1] > position(play, frame, "offense", key)[1]);
    assert.ok(position(play, frame, "defense", corner)[1] <= 8.2);
  }
});

test("a counted snap stores its coverage version and replays the same result", () => {
  const { play } = crowdedPost(1);
  const rep = simulate(play, { seed: 18, recordFrames: false });
  const { drive } = applyDriveSnap(newDrive(play), play, rep.result, rep.seed);
  const entry = drive.entries[0];
  assert.equal(entry.coverageVersion, COVERAGE_VERSION);
  assert.deepEqual(simulate(entry.setup, { seed: entry.seed, coverageVersion: entry.coverageVersion }).result, rep.result);
});
