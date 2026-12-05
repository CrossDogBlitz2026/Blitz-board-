import assert from "node:assert/strict";
import test from "node:test";
import { STEP, createPlay, changePersonnel, simulate } from "../dist/simulation.js";
import { setDefensePackage } from "../dist/defense-personnel.js";
import { runFitPlan } from "../dist/run-fits.js";
import { RUN_FIT_VERSION, applyDriveSnap, newDrive } from "../dist/situation.js";

function front(offense, defense, personnel, edge) {
  const play = createPlay(offense, defense);
  setDefensePackage(play, personnel);
  play.runEdge = edge;
  return play;
}

test("counter defenders read the pulling guard early and use the called leverage on the kick-out", () => {
  for (const [edge, technique] of [["spill", "wrong-arms"], ["box", "boxes"]]) {
    const play = front("counterRight", "cover2", "even43", edge);
    const film = simulate(play, { seed: 33 });
    const pull = film.runFit.notes.find(note => note.text === "LG pulls right.");
    const hold = film.runFit.notes.find(note => note.fit?.id === "WILL" && note.text.includes("cutback"));
    const kick = film.runFit.notes.find(note => note.text.includes(technique + " the kick-out by LG"));
    assert.ok(pull && hold && kick);
    assert.ok(pull.time < .60 && hold.time <= kick.time);
    assert.ok(!film.runFit.notes.some(note => /wrong-arms|boxes/.test(note.text) && note.text.endsWith("LT.")));
    const will = play.defense.findIndex(player => player.id === "WILL");
    const [x, y] = film.frames[Math.round(.4 / STEP)].defense[will];
    assert.ok(x < 0 && y > 2.8 && y < film.frames[0].defense[will][1]);
  }
});

test("an attached tight end changes the fit map and intentional overloads can leave the opposite edge open", () => {
  const play = front("inside", "cover3", "even43", "box");
  changePersonnel(play, "11", "wingRight");
  let plan = runFitPlan(play);
  assert.ok(Object.hasOwn(plan.gaps, "dRight"));
  assert.equal(plan.jobs.get("RE").gap, "dRight");
  assert.equal(plan.jobs.get("SS").gap, "cRight");
  for (const defender of play.defense) Object.assign(defender, { runRole: "gap", runGap: "aRight" });
  plan = runFitPlan(play);
  assert.ok(plan.uncovered.includes("aLeft") && plan.uncovered.includes("cLeft"));
  assert.ok(plan.missingForce.includes(-1));
  assert.equal(plan.jobs.get("WILL").gap, "aRight");
});

test("the end plays the QB in box and exchanges dive and QB in both the 4–3 and 3–4", () => {
  for (const [personnel, edgeID] of [["even43", "RE"], ["odd34", "DT"]]) {
    const play = front("read", "cover3", personnel, "box");
    const box = runFitPlan(play, { readID: "RE" });
    assert.equal(box.jobs.get(edgeID).option, "quarterback");
    assert.ok(simulate(play, { seed: 27 }).runFit.notes.some(note => note.text.includes("held width")));
    play.runEdge = "scrape";
    const exchange = runFitPlan(play, { readID: "RE" });
    assert.equal(exchange.jobs.get(edgeID).role, "dive");
    const scraper = [...exchange.jobs.values()].find(job => job.role === "keeper");
    assert.equal(scraper.exchange, edgeID);
    assert.notEqual(scraper.gap, exchange.jobs.get(edgeID).gap);
    const film = simulate(play, { seed: 27 });
    assert.ok(film.runFit.notes.some(note => note.fit?.id === scraper.id && note.text.includes("QB kept it")));
  }
});

test("a counted snap records its run fit rules for deterministic replay", () => {
  const play = front("counterRight", "cover2", "even43", "spill");
  const film = simulate(play, { seed: 33 });
  const entry = applyDriveSnap(newDrive(play), play, film.result, film.seed).drive.entries[0];
  assert.equal(entry.runFitVersion, RUN_FIT_VERSION);
  const replay = simulate(entry.setup, { seed: entry.seed, runFitVersion: entry.runFitVersion });
  assert.deepEqual(replay.frames, film.frames);
  assert.deepEqual(replay.runFit, film.runFit);
  const prior = simulate(entry.setup, { seed: entry.seed, runFitVersion: 1 });
  assert.ok(prior.runFit.notes.every(note => !note.text.includes("holds the backside")));
});
