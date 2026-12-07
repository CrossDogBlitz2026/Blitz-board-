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
