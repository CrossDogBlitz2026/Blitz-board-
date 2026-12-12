import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import test from "node:test";
import { importPractice, setupPracticeRep } from "../dist/practice.js";
import { simulate } from "../dist/simulation.js";

function filmDigest({ frames, events, result, duration }) {
  return createHash("sha256").update(JSON.stringify({ frames, events, result, duration })).digest("hex");
}

for (const [version, file] of [[26, "v26-replays.json"], [27, "v27-match-replays.json"]]) {
  const fixture = JSON.parse(readFileSync(new URL("fixtures/" + file, import.meta.url), "utf8"));
  for (const { name, setup, replay, digest } of fixture.cases) {
    test(`saved v${version} film keeps frames, decisions and result — ${name}`, () => {
      assert.equal(filmDigest(simulate(setup, replay)), digest);
    });
  }
}

test("the original Trips Poach practice file keeps its pinned coverage v6 film", () => {
  const file = new URL("../docs/examples/trips-poach-practice.json", import.meta.url);
  const script = importPractice(JSON.parse(readFileSync(file, "utf8")));
  assert.ok(script);
  const [rep] = script.reps;
  assert.equal(rep.replay.coverageVersion, 6);
  assert.equal(rep.replay.playVersion, 1);
  const film = simulate(setupPracticeRep(script, rep), rep.replay);
  assert.equal(filmDigest(film), "c02c380e75851713dbfb74de8da640150d039ac4a6c5735afbcd1395c2b02366");
});

test("the original Bunch Box review pins keep their coverage v6 film on both hashes", () => {
  const file = new URL("../docs/examples/trips-bunch-coach-review.json", import.meta.url);
  const script = importPractice(JSON.parse(readFileSync(file, "utf8")));
  const cases = [
    [2, "475fd54e3ab58055cd30b2cbd2d0c167f6a48599ef399abc5901a88b9fec6be3"],
    [3, "1964e7a7be060985ca354762fe9f9e523cace519091a78c529b7f0fba6fa664c"],
    [6, "64b43cb60e8e047af868a21b2eff0437014feb766ca1066c3a2b44291c1d9d7d"],
    [7, "e6ebf9bcb278b4cf95e9eee89832e6a78e4d963c1fe9619c0fc40cbafdf1ad09"],
  ];
  for (const [index, digest] of cases) {
    const rep = script.reps[index];
    assert.equal(rep.replay.coverageVersion, 6);
    assert.equal(filmDigest(simulate(setupPracticeRep(script, rep), rep.replay)), digest);
  }
});

test("a saved coverage v7 Empty motion pin keeps its film", () => {
  const file = new URL("fixtures/v7-empty-motion-replay.json", import.meta.url);
  const { setup, replay, digest } = JSON.parse(readFileSync(file, "utf8"));
  assert.equal(replay.coverageVersion, 7);
  assert.equal(filmDigest(simulate(setup, replay)), digest);
});

const wheelReplays = JSON.parse(readFileSync(new URL("fixtures/v8-poach-wheel-replays.json", import.meta.url), "utf8"));
for (const { name, setup, replay, digest } of wheelReplays.cases) {
  test(`saved coverage v8 wheel film keeps its frames, decisions and result (${name})`, () => {
    assert.equal(replay.coverageVersion, 8);
    assert.equal(filmDigest(simulate(setup, replay)), digest);
  });
}

const crossingReplays = JSON.parse(readFileSync(new URL("fixtures/v9-rip-crossing-replays.json", import.meta.url), "utf8"));
for (const { name, setup, replay, digest } of crossingReplays.cases) {
  test(`saved coverage v9 crossing film keeps its frames, decisions and result (${name})`, () => {
    assert.equal(replay.coverageVersion, 9);
    assert.equal(filmDigest(simulate(setup, replay)), digest);
  });
}

const zeroReplays = JSON.parse(readFileSync(new URL("fixtures/v10-cover-zero-replays.json", import.meta.url), "utf8"));
for (const { name, setup, replay, digest } of zeroReplays.cases) {
  test(`saved coverage v10 Cover 0 film keeps its frames, decisions and result (${name})`, () => {
    assert.equal(replay.coverageVersion, 10);
    assert.equal(filmDigest(simulate(setup, replay)), digest);
  });
}

const hotReadReplays = JSON.parse(readFileSync(new URL("fixtures/v2-hot-read-replays.json", import.meta.url), "utf8"));
for (const { name, setup, replay, digest } of hotReadReplays.cases) {
  test(`saved play v2 hot-read film keeps its frames, decisions and result (${name})`, () => {
    assert.equal(replay.playVersion, 2);
    assert.equal(filmDigest(simulate(setup, replay)), digest);
  });
}

const thirdDownReplays = JSON.parse(readFileSync(new URL("fixtures/v3-third-down-replays.json", import.meta.url), "utf8"));
for (const { name, setup, replay, digest } of thirdDownReplays.cases) {
  test(`saved play v3 third-down film keeps its frames, decisions and result (${name})`, () => {
    assert.equal(replay.playVersion, 3);
    assert.equal(filmDigest(simulate(setup, replay)), digest);
  });
}

const bubbleReplays = JSON.parse(readFileSync(new URL("fixtures/v4-bubble-rpo-replays.json", import.meta.url), "utf8"));
for (const { name, setup, replay, digest } of bubbleReplays.cases) {
  test(`saved play v4 bubble RPO keeps its original ball track, decisions and result (${name})`, () => {
    assert.equal(replay.playVersion, 4);
    assert.equal(filmDigest(simulate(setup, replay)), digest);
  });
}

test("all six saved play v5 Zone Read Bubble pins retain their original film", () => {
  const file = new URL("../docs/examples/zone-read-bubble-coach-review.json", import.meta.url);
  const script = importPractice(JSON.parse(readFileSync(file, "utf8")));
  // Captured on 3b72ade before adding the glance tag.
  const digests = [
    "bc7428c38bdbb4dd20d68274851440ee25ca78a72194dcc3ae7dd509c3935abe",
    "5b534ce29396882c30ae759262aad43cf87ba42b44c3fde4e9f26a4aa9d93c3f",
    "f65a00fe43dcc869b4d4ed51abaf3fa53072a1dcd58de22b514d23810e2f3e08",
    "13326afa6549aa629e2b88bec7182deff3ca4d639f87b3ff626cae34f974d7c4",
    "d9db0b2176b8c8a7154541f1c0d59c4fc75566ad7e31c113ff834c0b958b5533",
    "68d570e9d8ed0c6702a617d5cfda680cbee1a150a573ecc0eb78bb137a83a3d6"
  ];
  assert.equal(script.reps.length, digests.length);
  for (const [index, rep] of script.reps.entries()) {
    assert.equal(rep.replay.playVersion, 5);
    assert.equal(filmDigest(simulate(setupPracticeRep(script, rep), rep.replay)), digests[index], rep.title);
  }
});

const protectionReplays = JSON.parse(readFileSync(new URL("fixtures/v1-late-pressure-replays.json", import.meta.url), "utf8"));
for (const { name, setup, replay, digest } of protectionReplays.cases) {
  test(`saved blocking v1 overload keeps its frames, decisions and result (${name})`, () => {
    assert.equal(replay.blockingVersion, 1);
    assert.equal(filmDigest(simulate(setup, replay)), digest);
  });
}

const fullSlideReplays = JSON.parse(readFileSync(new URL("fixtures/v2-full-slide-replays.json", import.meta.url), "utf8"));
for (const { name, setup, replay, digest } of fullSlideReplays.cases) {
  test(`saved blocking v2 full slide keeps its frames, decisions and result (${name})`, () => {
    assert.equal(replay.blockingVersion, 2);
    assert.equal(filmDigest(simulate(setup, replay)), digest);
  });
}

const duoReplays = JSON.parse(readFileSync(new URL("fixtures/v3-duo-replays.json", import.meta.url), "utf8"));
for (const { name, setup, replay, digest } of duoReplays.cases) {
  test(`saved blocking v3 Duo keeps its frames, decisions and result (${name})`, () => {
    assert.equal(replay.blockingVersion, 3);
    assert.equal(filmDigest(simulate(setup, replay)), digest);
  });
}

const counterReplays = JSON.parse(readFileSync(new URL("fixtures/v4-counter-replays.json", import.meta.url), "utf8"));
for (const { name, setup, replay, digest } of counterReplays.cases) {
  test(`saved blocking v4 Counter keeps its frames, decisions and result (${name})`, () => {
    assert.equal(replay.blockingVersion, 4);
    assert.equal(filmDigest(simulate(setup, replay)), digest);
  });
}

const spillReplays = JSON.parse(readFileSync(new URL("fixtures/v4-counter-spill-replays.json", import.meta.url), "utf8"));
for (const { name, setup, replay, digest } of spillReplays.cases) {
  test(`saved run-fit v4 Counter Spill keeps its frames, decisions and result (${name})`, () => {
    assert.equal(replay.runFitVersion, 4);
    assert.equal(filmDigest(simulate(setup, replay)), digest);
  });
}

const scrapeReplays = JSON.parse(readFileSync(new URL("fixtures/v5-scrape-replays.json", import.meta.url), "utf8"));
for (const { name, setup, replay, digest } of scrapeReplays.cases) {
  test(`saved run-fit v5 scrape exchange keeps its frames, decisions and result (${name})`, () => {
    assert.equal(replay.runFitVersion, 5);
    assert.equal(filmDigest(simulate(setup, replay)), digest);
  });
}

const jetRunReplays = JSON.parse(readFileSync(new URL("fixtures/v6-jet-run-replays.json", import.meta.url), "utf8"));
for (const { name, setup, replay, digest } of jetRunReplays.cases) {
  test(`saved run-fit v6 jet motion keeps its frames, decisions and result (${name})`, () => {
    assert.equal(replay.runFitVersion, 6);
    assert.equal(filmDigest(simulate(setup, replay)), digest);
  });
}

const delayedFitReplays = JSON.parse(readFileSync(new URL("fixtures/v5-delayed-run-fit-replays.json", import.meta.url), "utf8"));
for (const { name, setup, replay, digest } of delayedFitReplays.cases) {
  test(`saved blocking v5 lead timing keeps its frames, decisions and result (${name})`, () => {
    assert.equal(replay.blockingVersion, 5);
    assert.equal(filmDigest(simulate(setup, replay)), digest);
  });
}

const stuntReplays = JSON.parse(readFileSync(new URL("fixtures/v6-stunt-blocking-replays.json", import.meta.url), "utf8"));
for (const { name, setup, replay, digest } of stuntReplays.cases) {
  test(`saved blocking v6 stunt film keeps its frames, decisions and result (${name})`, () => {
    assert.equal(replay.blockingVersion, 6);
    assert.equal(filmDigest(simulate(setup, replay)), digest);
  });
}

const checkReleaseReplays = JSON.parse(readFileSync(new URL("fixtures/v7-check-release-replays.json", import.meta.url), "utf8"));
for (const { name, setup, replay, digest } of checkReleaseReplays.cases) {
  test(`saved blocking v7 check-release keeps its frames, decisions and result (${name})`, () => {
    assert.equal(replay.blockingVersion, 7);
    assert.equal(filmDigest(simulate(setup, replay)), digest);
  });
}

const twoTEReplays = JSON.parse(readFileSync(new URL("fixtures/v7-two-te-run-fit-replays.json", import.meta.url), "utf8"));
for (const { name, setup, replay, digest } of twoTEReplays.cases) {
  test(`saved run-fit v7 Under front keeps its frames, decisions and result (${name})`, () => {
    assert.equal(replay.runFitVersion, 7);
    assert.equal(filmDigest(simulate(setup, replay)), digest);
  });
}

const pursuitReplays = JSON.parse(readFileSync(new URL("fixtures/v8-run-pursuit-replays.json", import.meta.url), "utf8"));
for (const { name, setup, replay, digest } of pursuitReplays.cases) {
  test(`saved run-fit v8 keeps its original fit and pursuit film (${name})`, () => {
    assert.equal(replay.runFitVersion, 8);
    assert.equal(filmDigest(simulate(setup, replay)), digest);
  });
}

const forceReplays = JSON.parse(readFileSync(new URL("fixtures/v9-force-recovery-replays.json", import.meta.url), "utf8"));
for (const { name, setup, replay, digest } of forceReplays.cases) {
  test(`saved run-fit v9 keeps its original force film (${name})`, () => {
    assert.equal(replay.runFitVersion, 9);
    assert.equal(filmDigest(simulate(setup, replay)), digest);
  });
}

const perimeterReplays = JSON.parse(readFileSync(new URL("fixtures/v10-perimeter-force-replays.json", import.meta.url), "utf8"));
for (const { name, setup, replay, digest } of perimeterReplays.cases) {
  test(`saved run-fit v10 keeps its original perimeter film (${name})`, () => {
    assert.equal(replay.runFitVersion, 10);
    assert.equal(filmDigest(simulate(setup, replay)), digest);
  });
}

const palmsReplays = JSON.parse(readFileSync(new URL("fixtures/v11-palms-wheel-replays.json", import.meta.url), "utf8"));
for (const { name, setup, replay, digest } of palmsReplays.cases) {
  test(`saved coverage v11 keeps its original Palms film (${name})`, () => {
    assert.equal(replay.coverageVersion, 11);
    assert.equal(filmDigest(simulate(setup, replay)), digest);
  });
}

const splitFieldWheelReplays = JSON.parse(readFileSync(new URL("fixtures/v12-wheel-replays.json", import.meta.url), "utf8"));
for (const { name, setup, replay, digest } of splitFieldWheelReplays.cases) {
  test(`saved coverage v12 keeps its original wheel review film (${name})`, () => {
    assert.equal(replay.coverageVersion, 12);
    assert.equal(filmDigest(simulate(setup, replay)), digest);
  });
}

const ripWheelReplays = JSON.parse(readFileSync(new URL("fixtures/v13-wheel-replays.json", import.meta.url), "utf8"));
for (const { name, setup, replay, digest } of ripWheelReplays.cases) {
  test(`saved coverage v13 keeps its original wheel film (${name})`, () => {
    assert.equal(replay.coverageVersion, 13);
    assert.equal(filmDigest(simulate(setup, replay)), digest);
  });
}

const tightEndReplays = JSON.parse(readFileSync(new URL("fixtures/v14-edge-tight-end-replays.json", import.meta.url), "utf8"));
for (const { name, setup, replay, digest } of tightEndReplays.cases) {
  test(`saved coverage v14 keeps its original edge and tight end film (${name})`, () => {
    assert.equal(replay.coverageVersion, 14);
    assert.equal(filmDigest(simulate(setup, replay)), digest);
  });
}

const greenDogReplays = JSON.parse(readFileSync(new URL("fixtures/v15-green-dog-replays.json", import.meta.url), "utf8"));
for (const { name, setup, replay, digest } of greenDogReplays.cases) {
  test(`saved coverage v15 keeps its original green-dog film (${name})`, () => {
    assert.equal(replay.coverageVersion, 15);
    assert.equal(filmDigest(simulate(setup, replay)), digest);
  });
}
