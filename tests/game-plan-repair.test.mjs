import assert from "node:assert/strict";
import test from "node:test";
import {
  filmCounts, gamePlan, planChoices, prepareGamePlan, replaceScoutCall, scoutLook, unavailableScoutCalls
} from "../dist/game-plan.js";
import { createPlay } from "../dist/simulation.js";

const draft = createPlay();
const choices = planChoices(draft, []);
const mesh = choices.offenses.find(choice => choice.key === "stock:mesh");
const power = choices.offenses.find(choice => choice.key === "stock:power");
const archived = { key: "book:archived-mesh", name: "Archive Mesh", type: "pass" };
const situation = { ballOn: 35, down: 1, toGo: 10, hash: "left", snaps: 6 };

test("one replacement repairs every saved scout situation and preserves charted snaps", () => {
  const left = scoutLook(archived, situation, "archive-left");
  const right = scoutLook(archived, { ...situation, hash: "right", snaps: 4 }, "archive-right");
  const late = scoutLook(archived, { ballOn: 65, down: 3, toGo: 6, hash: "right", snaps: 2 }, "archive-late");
  const existing = scoutLook(mesh, { ...situation, snaps: 3 }, "existing-mesh");
  const unrelated = scoutLook(power, { ...situation, snaps: 5 }, "existing-power");
  const original = [left, right, late, existing, unrelated];
  const frozen = structuredClone(original);
  const [source] = unavailableScoutCalls(original, choices.offenses);
  assert.deepEqual(source, {
    id: '["book:archived-mesh","pass"]', offense: archived.key, name: archived.name, type: "pass", count: 3, snaps: 12
  });

  const repaired = replaceScoutCall(original, source, mesh);
  assert.equal(repaired.combined, 1);
  assert.deepEqual(repaired.looks, [
    { ...right, offense: mesh.key, name: mesh.name },
    { ...late, offense: mesh.key, name: mesh.name },
    { ...existing, snaps: 9 },
    unrelated
  ]);
  assert.deepEqual(filmCounts(repaired.looks), { run: 5, pass: 15, snaps: 20 });
  assert.deepEqual(original, frozen);
  assert.deepEqual(unavailableScoutCalls(repaired.looks, choices.offenses), []);

  const prepared = prepareGamePlan(draft, gamePlan(), choices, repaired.looks);
  assert.deepEqual(prepared.rows.map(row => row.setup.a.hash), ["right", "right", "left", "left"]);
});

test("reclassified saved calls need a replacement that matches the charted run or pass", () => {
  const look = scoutLook(archived, situation, "saved-pass");
  const updatedOffenses = [...choices.offenses, { ...archived, type: "run" }];
  const [source] = unavailableScoutCalls([look], updatedOffenses);
  assert.equal(source.type, "pass");
  assert.throws(() => replaceScoutCall([look], source, power), /different pass call/);
  assert.throws(() => prepareGamePlan(draft, gamePlan(), { ...choices, offenses: updatedOffenses }, [look]),
    /Replace the unavailable scout call Archive Mesh/);
});

test("replacement leaves the full chart intact if a combined count would exceed its limit", () => {
  const looks = [
    scoutLook(archived, { ...situation, hash: "right" }, "nonmatching"),
    scoutLook(archived, { ...situation, snaps: 6000 }, "archive"),
    scoutLook(mesh, { ...situation, snaps: 5000 }, "existing")
  ];
  const before = structuredClone(looks);
  const [source] = unavailableScoutCalls(looks, choices.offenses);
  assert.throws(() => replaceScoutCall(looks, source, mesh), /exceed 10,000 snaps/);
  assert.deepEqual(looks, before);
});
