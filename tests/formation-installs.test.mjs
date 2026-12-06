import test from "node:test";
import assert from "node:assert/strict";
import { DEFENSIVE_CALLS, FORMATIONS, OFFENSIVE_CALLS, createPlay, simulate, stockDefense, stockOffense } from "../dist/simulation.js";
import { DEFENSE_INSTALLS, defenseInstallKey } from "../dist/formation-library.js";
import { alignRunFront, runFitPlan } from "../dist/run-fits.js";
import { applyHash, formationIssue } from "../dist/situation.js";
import { prepareGamePlan, planChoices, scoutLook } from "../dist/game-plan.js";
import { randomOffensiveCall } from "../dist/series.js";
import { validPracticePlay } from "../dist/practice.js";
import { runBlockJob } from "../dist/run-action.js";

const offenseInstalls = Object.entries(OFFENSIVE_CALLS).filter(([, call]) => call.formation);
const defenseInstalls = Object.entries(DEFENSIVE_CALLS).filter(([, call]) => call.install);
const player = (roster, id) => roster.find(item => item.id === id);

test("every formation has its own legal runs and passes and every defensive front has its own calls", () => {
  for (const id of Object.keys(FORMATIONS)) {
    const calls = offenseInstalls.filter(([, call]) => call.formation === id);
    assert.ok(calls.length >= 4, id);
    assert.deepEqual(new Set(calls.map(([, call]) => call.type)), new Set(["pass", "run"]), id);
    for (const [call] of calls) {
      const setup = createPlay(call, "under34Sky");
      assert.equal(setup.formation, id);
      assert.equal(formationIssue(setup.offense), "", call);
      assert.ok(validPracticePlay(setup), call);
    }
  }
  for (const id of Object.keys(DEFENSE_INSTALLS)) {
    const calls = defenseInstalls.filter(([, call]) => call.install === id);
    assert.ok(calls.length >= 4, id);
    for (const [call] of calls) {
      const setup = createPlay("doublesMeshRail", call);
      assert.equal(defenseInstallKey(setup), id, call);
      assert.ok(validPracticePlay(setup), call);
    }
  }
});

test("3–4 Under mirrors its shade, weak 3-technique, strong 5-technique and off-ball fits", () => {
  for (const wing of ["R", "L"]) {
    const sign = wing === "R" ? 1 : -1;
    const strong = sign > 0 ? "Right" : "Left";
    const weak = sign > 0 ? "Left" : "Right";
    const setup = createPlay("wing" + wing + "SplitZone", "under34Sky");
    applyHash(setup, wing === "R" ? "left" : "right", "hs");
    const fit = runFitPlan(setup);
    const aligned = alignRunFront(setup);
    const nose = player(aligned, "NT");
    assert.equal(fit.strength, sign);
    assert.equal(nose.frontFitGap, "a" + strong);
    assert.ok((nose.x - fit.center) * sign > 0);
    assert.equal(fit.jobs.get(weak === "Left" ? "LE" : "RE").gap, "b" + weak);
    assert.equal(fit.jobs.get(strong === "Right" ? "RE" : "LE").gap, "c" + strong);
    assert.equal(fit.jobs.get("NCB").gap, "d" + strong);
    assert.equal(fit.jobs.get("WILL").gap, "a" + weak);
    assert.equal(fit.jobs.get("MIKE").gap, "b" + strong);
    assert.deepEqual(fit.uncovered, []);
    assert.deepEqual(fit.missingForce, []);
  }
  const twoTightEnds = runFitPlan(createPlay("aceWide", "under34SamFire"));
  assert.equal(twoTightEnds.jobs.get("SS").gap, "cLeft");
  assert.deepEqual(twoTightEnds.uncovered, []);
});

test("3–4 Under hits a four-, five-, and six-man count with different coverage assignments", () => {
  const setup = createPlay("wingLSplitZone", "under34Sky");
  const calls = [
    ["under34WillCreeper", 4, "aRight", "curlRight", "thirdLeft"],
    ["under34SamFire", 5, undefined, undefined, "thirdLeft"],
    ["under34Zero", 6, undefined, undefined, undefined]
  ];
  for (const [id, count, rushGap, jackZone, cornerZone] of calls) {
    const board = stockDefense(setup, id);
    const defense = alignRunFront(board);
    assert.equal(defense.filter(item => item.kind === "blitz").length, count);
    assert.equal(player(defense, "LCB").zone, cornerZone);
    if (rushGap) assert.equal(player(defense, "WILL").frontFitGap, rushGap);
    if (jackZone) assert.equal(player(defense, "DT").zone, jackZone);
    if (count > 4) assert.equal(player(defense, "NCB").frontFitGap, "dLeft");
  }
});

test("the mirrored GT calls pull the correct guard to kick and tackle to wrap, and Empty uses its fifth receiver", () => {
  for (const [side, guard, tackle] of [["R", "LG", "LT"], ["L", "RG", "RT"]]) {
    const call = "trips" + side + "GT";
    const setup = createPlay(call, "under34Sky");
    assert.equal(runBlockJob(call, player(setup.offense, guard)), "kick");
    assert.equal(runBlockJob(call, player(setup.offense, tackle)), "wrap");
    assert.ok(Number.isFinite(simulate(setup, { seed: 31 }).result.yards));
  }
  const setup = stockOffense(createPlay(), "emptyBunchLSwitch");
  assert.equal(setup.personnel, "00");
  assert.equal(player(setup.offense, "RB").label, "W");
  assert.ok(player(setup.offense, "RB").path.at(-1)[0] < -20);
});

test("a Game Plan loads the actual installed formation, personnel and defense, and series keeps its formation", () => {
  const board = createPlay();
  const choices = planChoices(board, []);
  const offense = choices.offenses.find(call => call.key === "stock:iRightLeadWide");
  assert.equal(offense.group, "I Formation Right");
  assert.equal(choices.defenses.find(call => call.key === "stock:under34SamFire").group, "3–4 Under");
  const row = scoutLook(offense, { down: 1, toGo: 10, ballOn: 37, hash: "right", snaps: 7 });
  const { rows } = prepareGamePlan(board, { baseline: "stock:under34SamFire", alternate: "stock:bearCoverOne", hashProfile: "nfl" }, choices, [row]);
  const a = rows[0].setup.a;
  const b = rows[0].setup.b;
  assert.equal(a.formation, "iRight");
  assert.equal(a.personnel, "21");
  assert.equal(a.hash, "right");
  assert.equal(defenseInstallKey(a), "odd34:oddUnder");
  assert.equal(defenseInstallKey(b), "nickel:bear");
  assert.deepEqual(a.offense, b.offense);
  assert.ok(validPracticePlay(a));

  const installed = new Set(Array.from({ length: 200 }, (_, seed) => randomOffensiveCall(a, "balanced", [], seed))
    .filter(call => OFFENSIVE_CALLS[call].formation));
  assert.ok(installed.size >= 3);
  assert.ok([...installed].every(call => OFFENSIVE_CALLS[call].formation === "iRight"));
});
