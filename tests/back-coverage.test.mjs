import assert from "node:assert/strict";
import test from "node:test";
import { createPlay, defensePath, simulate, STEP } from "../dist/simulation.js";
import { runFitPlan } from "../dist/run-fits.js";
import { setDefensePackage } from "../dist/defense-personnel.js";

function keyTheBack(play, id = "RE", path = []) {
  const defender = play.defense.find(player => player.id === id);
  Object.assign(defender, { kind: "man", target: "RB", path });
  return defender;
}

const frameAt = (rep, time) => rep.frames[Math.round(time / STEP)];
const keyed = (frame, id) => frame.matches.some(([defender, receiver]) => defender === id && receiver === "RB");

test("an end assigned to the back gains leverage from the first step despite an inherited rush path", () => {
  const play = createPlay("flood", "cover3");
  const end = keyTheBack(play, "RE", [[7, 0], [4, -4], [0, -7]]);
  const index = play.defense.indexOf(end);
  const original = simulate(play, { coverageVersion: 2 });
  const rep = simulate(play);
  assert.deepEqual(defensePath(end, play.offense), []);
  assert.ok(keyed(rep.frames[0], "RE"));
  assert.ok(rep.frames[1].defense[index][0] < rep.frames[0].defense[index][0]);
  assert.ok(frameAt(rep, .4).defense[index][1] > 1.1);
  assert.ok(frameAt(original, .4).defense[index][1] < 0);
  assert.ok(frameAt(rep, 1.5).defense[index][0] > frameAt(rep, .6).defense[index][0] + 2);
  assert.ok(rep.events.some(event => event.time === 0 && event.text === "Right end keyed RB at the snap."));
  assert.notEqual(rep.pressure?.player.id, "RE");
});

test("a man-assigned front defender holds the back in protection and a 3–4 rush OLB can key the same assignment", () => {
  const play = createPlay("flood", "cover3");
  setDefensePackage(play, "odd34");
  const edge = keyTheBack(play, "DT");
  play.protection = "back";
  const index = play.defense.indexOf(edge);
  const rep = simulate(play);
  assert.ok(keyed(rep.frames[0], "DT"));
  const untilPass = rep.frames.slice(0, Math.ceil((rep.pass?.start ?? rep.duration) / STEP));
  assert.ok(untilPass.every(frame => frame.defense[index][1] >= .6));
  assert.notEqual(rep.pressure?.player.id, "DT");
});

test("a 3–4 field-side outside linebacker sheds his old rush path as soon as he is assigned the back", () => {
  const play = createPlay("flood", "cover3");
  setDefensePackage(play, "odd34");
  const edge = keyTheBack(play, "NCB", [[-10.7, .1], [-5.7, -4], [0, -6]]);
  const index = play.defense.indexOf(edge);
  const old = simulate(play, { coverageVersion: 3 });
  const rep = simulate(play);
  assert.deepEqual(defensePath(edge, play.offense), []);
  assert.ok(keyed(rep.frames[0], edge.id) && !keyed(old.frames[0], edge.id));
  assert.ok(rep.frames[1].defense[index][0] > rep.frames[0].defense[index][0]);
  assert.ok(frameAt(rep, .5).defense[index][1] > frameAt(old, .5).defense[index][1] + 1.3);
  assert.notEqual(rep.pressure?.player.id, edge.id);
});

test("automatic run fits key the back at the snap and still honor an explicit fit", () => {
  const play = createPlay("stretch", "cover3");
  const end = keyTheBack(play);
  const index = play.defense.indexOf(end);
  const plan = runFitPlan(play);
  assert.equal(plan.jobs.get("RE").role, "back");
  assert.equal(plan.jobs.get("RE").target, "RB");
  const rep = simulate(play);
  assert.ok(keyed(frameAt(rep, .4), "RE"));
  assert.ok(!keyed(frameAt(rep, .75), "RE"));
  assert.ok(frameAt(rep, .4).defense[index][1] > 1.1);
  assert.ok(rep.runFit.notes.some(note => note.text.includes("keyed RB")));
  end.runRole = "force";
  const override = simulate(play);
  assert.equal(runFitPlan(play).jobs.get("RE").role, "force");
  assert.ok(!keyed(override.frames[0], "RE"));
});
