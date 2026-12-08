import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { importPractice, setupPracticeRep } from "../dist/practice.js";
import { runFitPlan } from "../dist/run-fits.js";
import { simulate, STEP } from "../dist/simulation.js";
import { SPILL_SUPPORT_RUN_FIT_VERSION } from "../dist/situation.js";

const file = new URL("../docs/examples/counter-spill-coach-review.json", import.meta.url);
const script = importPractice(JSON.parse(readFileSync(file, "utf8")));
const tick = time => Math.round(time / STEP);
const at = (film, time) => film.frames[tick(time)];
const note = (film, cue) => film.runFit.notes.find(event => event.text.includes(cue));
const forceHelp = film => note(film, "replaces on force outside the wrong-arm");

function rep(index) {
  const item = script.reps[index];
  return { play: setupPracticeRep(script, item), replay: item.replay };
}

function pos(play, frame, team, id) {
  return frame[team][play[team].findIndex(player => player.id === id)];
}

function blockerOf(play, frame, id) {
  const block = frame.blocks.find(([, index]) => play.defense[index].id === id);
  return block && play.offense[block[0]].id;
}

function assertCutback(play, film, time) {
  const cutback = note(film, "Will holds the backside Left B cutback");
  assert.equal(film.runFit.cutback, "WILL");
  const [x, y] = pos(play, at(film, time), "defense", "WILL");
  assert.ok(Math.abs(x - cutback.fit.point[0]) < .05);
  assert.ok(Math.abs(y - 1.32) < .05);
}

for (const [index, hash] of [[0, "left"], [2, "right"]]) {
  test(`Counter box keeps the end outside and Will on the cutback on the ${hash} high school hash`, () => {
    const { play, replay } = rep(index);
    assert.equal(play.hash, hash);
    assert.equal(play.hashProfile, "hs");
    assert.equal(runFitPlan(play).jobs.get("RE").role, "force");
    const film = simulate(play, replay);
    const kick = note(film, "Right end boxes the kick-out by LG");
    assert.equal(kick.fit.id, "RE");
    const frame = at(film, kick.time + .17);
    assert.equal(blockerOf(play, frame, "RE"), "LG");
    assert.ok(pos(play, frame, "defense", "RE")[0] - pos(play, frame, "offense", "LG")[0] > .60);
    assertCutback(play, film, kick.time + .17);
    assert.ok(note(film, "RB read the blocks and cut inside the flow"));
    assert.equal(forceHelp(film), undefined);
  });

  test(`the safety replaces unavailable force after the Counter wrong-arm on the ${hash} hash`, () => {
    const box = rep(index);
    const { play, replay } = rep(index + 1);
    assert.deepEqual(play, { ...box.play, runEdge: "spill" });
    assert.deepEqual(replay, box.replay);
    assert.equal(replay.runFitVersion, SPILL_SUPPORT_RUN_FIT_VERSION);
    const { jobs } = runFitPlan(play);
    assert.equal(jobs.get("RE").role, "spill");
    assert.equal(jobs.get("RCB").role, "force");
    assert.equal(jobs.get("SS").role, "alley");
    const film = simulate(play, replay);
    const old = simulate(play, { ...replay, runFitVersion: 4 });
    const wrongArm = note(film, "Right end wrong-arms the kick-out by LG");
    const help = forceHelp(film);
    assert.equal(help.fit.id, "SS");
    assert.ok(help.time > wrongArm.time && help.time < film.runFit.action.crossedAt);
    assert.deepEqual(film.frames.slice(0, tick(help.time)), old.frames.slice(0, tick(help.time)));
    const reaction = at(film, help.time);
    assert.equal(blockerOf(play, reaction, "RE"), "LG");
    assert.ok(pos(play, reaction, "offense", "LG")[0] - pos(play, reaction, "defense", "RE")[0] > .35);
    if (hash === "left") {
      assert.equal(blockerOf(play, reaction, "RCB"), undefined);
      assert.ok(pos(play, reaction, "defense", "RCB")[0] > help.fit.point[0] + 10);
      assert.match(help.text, /Right CB is too far/);
    } else {
      assert.equal(blockerOf(play, reaction, "RCB"), "Y");
      assert.match(help.text, /Right CB is blocked/);
    }
    const crossing = film.runFit.action.crossedAt;
    const current = at(film, crossing);
    const safetyX = pos(play, current, "defense", "SS")[0];
    assert.ok(safetyX > pos(play, current, "offense", "RB")[0] + .85);
    assert.ok(safetyX > pos(play, at(old, crossing), "defense", "SS")[0] + .45);
    assertCutback(play, film, wrongArm.time);
    assertCutback(play, film, crossing);
  });

  test(`the safety stays in the alley when the corner controls the outside shoulder on the ${hash} hash`, () => {
    const { play, replay } = rep(index + 1);
    const center = play.offense.find(player => player.id === "C").x;
    play.customOffense = true;
    play.runTempo = "direct";
    play.offense.find(player => player.id === "RB").path = [
      [-3.95, -5.15], [-.1, -4.9], [4.85, -3.68], [6.25, .2], [6.35, 9], [7.35, 29]
    ].map(([x, y]) => [center + x, y]);
    assert.ok(forceHelp(simulate(play, replay)));

    Object.assign(play.defense.find(player => player.id === "RCB"), { x: center + 8.2, y: 3.6, fixedAlignment: true });
    const film = simulate(play, replay);
    assert.ok(note(film, "Right end wrong-arms the kick-out by LG"));
    assert.equal(forceHelp(film), undefined);
    const frame = at(film, 1.84);
    assert.equal(blockerOf(play, frame, "RCB"), "LT");
    assert.ok(pos(play, frame, "defense", "RCB")[0] - pos(play, frame, "offense", "LT")[0] > .45);
    assertCutback(play, film, 1.84);
  });
}

test("the spill keeps explicit alley jobs and waits for reachable help", () => {
  const { play, replay } = rep(3);
  for (const edit of [{ runRole: "alley", runGap: "cRight" }, { speed: 4.2 }]) {
    const setup = structuredClone(play);
    Object.assign(setup.defense.find(player => player.id === "SS"), edit);
    const film = simulate(setup, replay);
    assert.ok(note(film, "RB read the blocks and bounced outside"));
    assert.equal(forceHelp(film), undefined);
    assertCutback(setup, film, film.runFit.action.crossedAt);
  }
});
