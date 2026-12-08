import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import test from "node:test";
import { importPractice, makePracticeRep, makeScript, serializePractice } from "../dist/practice.js";
import { scoutAssignments } from "../dist/scout-card.js";
import { createPlay, simulate, STEP } from "../dist/simulation.js";
import { applyDriveSnap, applyHash, driveReplayOptions, newDrive, PLAY_VERSION } from "../dist/situation.js";

const install = "tripsRBubbleRPO";
const hashes = ["left", "right"];
const label = (side, hash) => side + " on the " + hash + " HS hash";
const frame = (rep, time) => rep.frames[Math.round(time / STEP)];
const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const athlete = (setup, side, id) => setup[side].find(player => player.id === id);
const index = (setup, side, id) => setup[side].findIndex(player => player.id === id);

function practiceLook(defense, hash) {
  const play = createPlay(install, defense);
  applyHash(play, hash, "hs");
  return { ...play, ballOn: 35, down: 1, toGo: 10 };
}

function filmDigest({ frames, events, result, duration }) {
  return createHash("sha256").update(JSON.stringify({ frames, events, result, duration })).digest("hex");
}

test("inside zone and bubble share the mesh before a post-snap give or pull on both HS hashes", () => {
  for (const hash of hashes) {
    const cover = practiceLook("cover3", hash);
    const pressure = practiceLook("overload", hash);
    const give = simulate(cover);
    const pull = simulate(pressure);
    assert.match(give.rpo.cue, /stayed out of the fit/);
    assert.match(pull.rpo.cue, /stepped into the fit/);
    assert.equal(give.rpo.key, pull.rpo.key);
    assert.equal(give.rpo.decision, "give", label("Cover 3", hash));
    assert.equal(pull.rpo.decision, "pull", label("Overload", hash));
    assert.ok(pull.rpo.downhill > .55 && pull.rpo.inside > .65);
    assert.equal(give.rpo.time, .6);
    assert.equal(pull.rpo.time, .6);

    const qb = index(pressure, "offense", "QB");
    const rb = index(pressure, "offense", "RB");
    for (const time of [.16, .32, .48, .58]) {
      const a = frame(give, time);
      const b = frame(pull, time);
      assert.deepEqual([a.ball, a.offense[qb], a.offense[rb]], [b.ball, b.offense[qb], b.offense[rb]]);
    }
    const atMesh = frame(pull, pull.rpo.time);
    assert.ok(distance(atMesh.offense[qb], atMesh.offense[rb]) < 1);
    assert.ok(distance(atMesh.ball, atMesh.offense[qb]) < .55);
    assert.deepEqual(frame(give, give.rpo.time).ball, frame(give, give.rpo.time).offense[rb]);
    assert.equal(give.isRun, true);
    assert.equal(give.pass, null);
    assert.equal(give.result.code, "run");
    assert.equal(pull.isRun, false);
    assert.equal(pull.pass.receiver.player.id, "Y");
    assert.ok(pull.pass.start >= pull.rpo.time + .12 && pull.pass.start < .8);
    assert.ok(pull.pass.origin[1] < pull.pass.targetPoint[1] && pull.pass.targetPoint[1] < 0);
    const decision = pull.events.find(event => event.text.startsWith("RPO pull to throw"));
    assert.equal(decision.fit.id, pull.rpo.key);
    assert.ok(pull.events.some(event => event.time === pull.pass.start && event.text.startsWith("QB released")));
  }
});

test("a delayed rush and reachable coverage each take away the bubble without changing the called pressure", () => {
  for (const hash of hashes) {
    const play = practiceLook("overload", hash);
    const delayed = structuredClone(play);
    const key = athlete(delayed, "defense", "SS");
    key.delay = .95;
    const held = simulate(delayed);
    assert.equal(held.rpo.decision, "give");
    const defender = index(delayed, "defense", key.id);
    assert.deepEqual(frame(held, .6).defense[defender], frame(held, 0).defense[defender]);
    assert.equal(held.pass, null);

    const receiver = athlete(play, "offense", "Y");
    const support = athlete(play, "defense", "RCB");
    Object.assign(support, { x: receiver.path[1][0] - .36, y: 1.5, kind: "man", target: "Y", fixedAlignment: true, path: [] });
    const capped = simulate(play);
    assert.equal(capped.rpo.key, "SS");
    assert.ok(capped.rpo.downhill > .55);
    assert.equal(capped.rpo.decision, "give");
    assert.match(capped.rpo.cue, /coverage closed the bubble/i);
    assert.equal(capped.pass, null);
  }
});

test("the bubble read respects the drawn route and fourth-down conversion distance", () => {
  const base = practiceLook("overload", "left");
  const moved = structuredClone(base);
  const bubble = athlete(moved, "offense", "Y");
  bubble.path = [[bubble.x, 12]];
  moved.customOffense = true;
  const beyond = simulate(moved);
  assert.equal(beyond.rpo.decision, "give");
  assert.match(beyond.rpo.cue, /unavailable behind the line/);
  assert.equal(beyond.pass, null);

  const fourth = simulate({ ...base, down: 4, toGo: 8 });
  assert.equal(fourth.rpo.decision, "give");
  assert.match(fourth.rpo.cue, /short of the sticks/);
});

test("the line uses its run assignments on both answers and leaves the apex to the QB", () => {
  for (const [defense, hash] of [["cover3", "left"], ["overload", "right"]]) {
    const play = practiceLook(defense, hash);
    play.protection = "fullRight";
    const rep = simulate(play);
    const defenseIndex = index(play, "defense", rep.rpo.key);
    const until = Math.round((rep.pass?.start ?? rep.rpo.time) / STEP);
    const blocks = rep.frames.slice(0, until + 1).flatMap(item => item.blocks);
    assert.ok(blocks.length > 0);
    assert.ok(blocks.every(([offense, defender]) => defender !== defenseIndex && play.offense[offense].id !== "RB"));
    assert.ok(rep.runLine.combos.every(combo => combo.down !== rep.rpo.key && combo.backer !== rep.rpo.key));
    assert.ok(rep.runFit);
    const card = scoutAssignments(play);
    assert.ok(card.blocks.some(([label, note]) => label === "QB" && note.includes("at the mesh")));
  }
});

test("a pull can fall incomplete and matches the frameless analysis, practice pin and drive replay", () => {
  const play = practiceLook("overload", "left");
  const film = simulate(play, { seed: 2 });
  assert.equal(film.rpo.decision, "pull");
  assert.equal(film.result.code, "incomplete");
  const summary = simulate(play, { seed: 2, recordFrames: false });
  assert.deepEqual(summary.rpo, film.rpo);
  assert.deepEqual(summary.result, film.result);
  assert.deepEqual(summary.events, film.events);

  const script = makeScript("RPO read drill");
  script.reps.push(makePracticeRep(play, "Inside Zone Bubble", "", film.replay));
  const pinned = importPractice(JSON.parse(serializePractice(script))).reps[0];
  assert.equal(pinned.replay.playVersion, PLAY_VERSION);
  assert.equal(filmDigest(simulate(pinned.play, pinned.replay)), filmDigest(film));
  const { drive } = applyDriveSnap(newDrive(play), play, film.result, film.replay);
  const [entry] = drive.entries;
  assert.equal(filmDigest(simulate(entry.setup, driveReplayOptions(entry))), filmDigest(film));
});

test("the play version gate preserves v27 run and pass film", () => {
  const cases = [
    ["tripsRVerts", "poach", "left", 72, "a7c4ea3bec45f0407dddcf7bdf0d00df6926e5bf201e850fc866ea635b8b5246"],
    ["duo", "cover3", "right", 503, "771bae0e86300453df9dd3b6379f28352956404e5221a4fece06c1101abc977b"]
  ];
  for (const [offense, defense, hash, seed, digest] of cases) {
    const play = createPlay(offense, defense);
    applyHash(play, hash, "hs");
    const replay = { seed, coverageVersion: 5, runFitVersion: 4, blockingVersion: 1 };
    assert.equal(filmDigest(simulate(play, { ...replay, playVersion: 1 })), digest);
    assert.equal(filmDigest(simulate(play, replay)), digest);
  }
  const previous = simulate(practiceLook("overload", "left"), { playVersion: 1 });
  assert.equal(previous.rpo, undefined);
  assert.equal(previous.isRun, true);
  assert.equal(previous.pass, null);
});

test("saved bubble RPO film with coverage v5 keeps its original decision and frames", () => {
  const play = practiceLook("overload", "left");
  const film = simulate(play, { seed: 2, coverageVersion: 5, playVersion: 2 });
  assert.equal(filmDigest(film), "a29272726c1b5b3bd17a94bfd6bb0218ddf0469dae562591f7740e9ba97efdbd");
});
