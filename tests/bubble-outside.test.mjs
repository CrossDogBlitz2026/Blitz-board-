import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { simulate } from "../dist/simulation.js";
import { importPractice, setupPracticeRep } from "../dist/practice.js";
import { outsideReview } from "../scripts/bubble-outside.mjs";

const script = importPractice(JSON.parse(readFileSync(new URL("../docs/examples/bubble-first-step.json", import.meta.url))));
for (const i of [2, 6]) for (const seed of [0, 27]) {
  const rep = script.reps[i], play = setupPracticeRep(script, rep);
  const film = simulate(play, { ...rep.replay, seed });
  const label = `rep ${i + 1}, seed ${seed}`;
  test(label + " · two right force jobs, no right alley, FS makes recorded contact", () => {
    const rows = outsideReview(play, film, 8);
    assert.deepEqual(rows.map(r => [r.id, r.role, r.gap, r.blocker, r.blockTick]), [
      ["RE", "force", "cRight", seed ? "RT" : "RG", seed ? 109 : 111],
      ["SS", "force", "cRight", seed ? "RG" : "RT", seed ? 109 : 107],
      ["RCB", "deep", undefined, null, -1]
    ]);
    assert.equal(play.defense.find(p => p.id === "RCB").target, "Z");
    assert.equal(film.runFit.contact.id, "FS");
    assert.ok(rows.every(r => r.closest > 1.34));
  });
  for (const pace of [6, 8, 9]) test(label + " · unobstructed pursuit at " + pace + " yd/s", () => {
    const [end, safety, corner] = outsideReview(play, film, pace);
    for (const r of [end, safety, corner]) {
      assert.ok(r.minimum >= r.bestPossible - 1e-8);
      assert.equal(r.minimum <= 1.34, r.firstNear !== null);
    }
    assert.equal(end.firstNear !== null, pace === 6);
    assert.equal(safety.firstNear !== null, pace === 6);
    assert.equal(corner.firstNear, i === 2 || pace === 9 ? null :
      pace === 6 ? (seed ? 132 : 136) : (seed ? 141 : 150));
    if (i === 2) assert.ok(corner.bestPossible > 1.34);
    if (i === 6 && pace === 9) assert.ok(corner.bestPossible < 1.34);
  });
}

test("no outside help credited through a block, retained lock or absent force release", () => {
  const rep = script.reps[6], play = setupPracticeRep(script, rep);
  const film = simulate(play, rep.replay);
  film.frames[84].blocks.push([6, play.defense.findIndex(p => p.id === "RE")]);
  film.frames[84].matches.push(["RCB", "Z"]);
  film.runFit.notes = film.runFit.notes.filter(n => n.fit?.id !== "SS");
  assert.ok(outsideReview(play, film, 8).every(r => r.excluded && r.firstNear === undefined));
});
