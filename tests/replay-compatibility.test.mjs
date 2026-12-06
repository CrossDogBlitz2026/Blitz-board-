import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import test from "node:test";
import { simulate } from "../dist/simulation.js";

const fixture = JSON.parse(readFileSync(new URL("fixtures/v26-replays.json", import.meta.url), "utf8"));
for (const { name, setup, replay, digest } of fixture.cases) {
  test("saved v26 film keeps frames, decisions and result — " + name, () => {
    const { frames, events, result, duration } = simulate(setup, replay);
    const actual = createHash("sha256").update(JSON.stringify({ frames, events, result, duration })).digest("hex");
    assert.equal(actual, digest);
  });
}
