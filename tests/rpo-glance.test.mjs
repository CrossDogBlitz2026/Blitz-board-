import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { executeAnalysis } from "../dist/analysis-jobs.js";
import { closeMatchupTag } from "../dist/board-coverage.js";
import { fieldToScreen, fieldViewport, playerMarkerRadius } from "../dist/board-viewport.js";
import { importPractice, setupPracticeRep } from "../dist/practice.js";
import { practiceImportChoices, reviewPracticeRep } from "../dist/practice-import.js";
import { scoutAssignments } from "../dist/scout-card.js";
import { createPlay, simulate, STEP } from "../dist/simulation.js";
import { applyDriveSnap, applyHash, driveReplayOptions, gameSituation, GLANCE_RPO_PLAY_VERSION, newDrive, RPO_KEEP_PLAY_VERSION } from "../dist/situation.js";

const file = new URL("../docs/examples/glance-rpo-coach-review.json", import.meta.url);
const script = importPractice(JSON.parse(readFileSync(file, "utf8")));
assert.equal(script.reps.length, 6);
const player = (team, id) => team.find(item => item.id === id);
const tick = time => Math.round(time / STEP);
const at = (film, time) => film.frames[tick(time)];
const position = (play, frame, team, id) => frame[team][play[team].findIndex(p => p.id === id)];
const mesh = .60;

for (const [offset, hash, call, key, name, target, corner] of [
  [0, "left", "tripsRGlanceRPO", "WILL", "Will", "X", "LCB"],
  [3, "right", "tripsLGlanceRPO", "MIKE", "Mike", "Z", "RCB"]
]) {
  const reps = script.reps.slice(offset, offset + 3);
  const [fit, drop, covered] = reps.map(rep => setupPracticeRep(script, rep));
  const { replay } = reps[0];

  test(`the QB reads the unblocked backside linebacker and the glance window on the ${hash} HS hash`, () => {
    const stock = createPlay(call, "cover3");
    applyHash(stock, hash, "hs");
    stock.ballOn = 35;
    assert.deepEqual(fit, stock);
    assert.equal(replay.playVersion, GLANCE_RPO_PLAY_VERSION);
    assert.ok(reps.every(rep => rep.replay.seed === replay.seed));
    const [pull, give, help] = [fit, drop, covered].map(play => simulate(play, replay));
    assert.deepEqual([pull, give, help].map(film => film.rpo.decision), ["pull", "give", "give"]);
    assert.ok(player(drop.defense, key).path.length);
    assert.deepEqual(drop.defense.map(p => p.id === key ? { ...p, path: [] } : p), fit.defense);
    assert.equal(player(covered.defense, corner).target, target);
    assert.deepEqual(covered.defense.filter(p => p.id !== corner), fit.defense.filter(p => p.id !== corner));
    for (const [play, film] of [[fit, pull], [drop, give], [covered, help]]) {
      assert.deepEqual(play.offense, fit.offense);
      assert.equal(film.rpo.time, mesh);
      assert.equal(film.rpo.key, key);
      assert.equal(film.rpo.target, target);
      const assignment = film.events.find(event => event.text.startsWith("RPO assignment"));
      assert.deepEqual(assignment.fit, { id: key, point: position(play, at(film, 0), "defense", key) });
      const decision = film.events.find(event => event.time === mesh && event.text.startsWith("RPO "));
      assert.deepEqual(decision.fit, { id: key, point: position(play, at(film, mesh), "defense", key) });
      const throughRead = film.frames.slice(0, tick(film.pass?.start ?? mesh) + 1);
      const blocks = throughRead.flatMap(frame => frame.blocks);
      assert.ok(blocks.length > 0 && blocks.every(([, index]) => play.defense[index].id !== key));
      assert.ok(film.runLine.combos.every(pair => pair.down !== key && pair.backer !== key));
      const card = scoutAssignments(play, replay);
      assert.ok(card.blocks.some(([job, cue]) => job === "QB" && cue === "Read " + name + " at the mesh · give or throw the glance to " + target));
      assert.ok(card.pairs.every(pair => pair.down.id !== key && pair.backer?.id !== key));
      for (const frame of throughRead) {
        assert.ok(frame.offense.every((point, index) => play.offense[index].role !== "line" || point[1] <= 2));
      }
      for (const time of [.16, .32, .48, .58]) {
        const backfield = source => ["QB", "RB"].map(id => position(play, at(source, time), "offense", id));
        assert.deepEqual(backfield(film), backfield(pull));
        assert.deepEqual(at(film, time).ball, at(pull, time).ball);
      }
    }
    assert.ok(pull.rpo.downhill >= 1 && give.rpo.downhill < -.5);
    assert.equal(help.rpo.downhill, pull.rpo.downhill);
    assert.match(give.rpo.cue, /gained depth/);
    assert.ok(!give.events.some(event => event.time < mesh && event.text.includes("holds the backside")));
    const closure = help.events.find(event => event.text.includes("closed the glance"));
    assert.deepEqual(closure.links, [[corner, target]]);
    for (const film of [give, help]) {
      assert.equal(film.pass, null);
      assert.deepEqual(at(film, mesh).ball, position(fit, at(film, mesh), "offense", "RB"));
    }
    const { pass } = pull;
    assert.ok(pass.start >= mesh + .12 && pass.start < mesh + .12 + STEP);
    assert.equal(pass.receiver.player.id, target);
    assert.ok(pass.origin[1] < 0 && pass.targetPoint[1] > 4);
    const side = hash === "left" ? -1 : 1;
    assert.ok((player(fit.offense, target).x - pass.targetPoint[0]) * side > 1);
    const flightTime = pass.start + 5 * STEP;
    const fraction = (flightTime - pass.start) / (pass.end - pass.start);
    const projected = pass.origin.map((value, axis) => value + (pass.targetPoint[axis] - value) * fraction);
    assert.ok(at(pull, flightTime).ball.every((value, axis) => Math.abs(value - projected[axis]) < 1e-6));
  });

  test(`Film labels the tight corner and receiver outside their overlapping markers on the ${hash} hash`, () => {
    const frame = at(simulate(covered, replay), mesh);
    for (const [width, height] of [[366, 300], [350, 420], [980, 400], [1320, 620]]) {
      const view = fieldViewport(width, height, gameSituation(covered), 1);
      const radius = playerMarkerRadius(width);
      const from = fieldToScreen(view, position(covered, frame, "defense", corner));
      const to = fieldToScreen(view, position(covered, frame, "offense", target));
      const markers = [...frame.offense, ...frame.defense].map(point => fieldToScreen(view, point));
      const tag = closeMatchupTag(view, from, to, radius, player(covered.defense, corner).label, target, markers);
      assert.equal(tag.label, "CB → " + target);
      assert.ok(tag.y >= 9 && tag.y <= height - 9);
      assert.ok(tag.x >= 27 && tag.x <= width - 27);
      assert.ok(markers.every(([x, y]) => Math.abs(x - tag.x) > radius + 27 || Math.abs(y - tag.y) > radius + 7));
    }
  });

  test(`a called backside B gap takes priority through the mesh on the ${hash} hash`, () => {
    const bGap = structuredClone(drop);
    const linebacker = player(bGap.defense, key);
    Object.assign(linebacker, { runRole: "gap", runGap: offset ? "bRight" : "bLeft" });
    const film = simulate(bGap, replay);
    assert.equal(film.rpo.key, key);
    assert.ok(film.rpo.downhill >= 1);
    // Mike widens slightly as he attacks the right B gap. He still commits to the run.
    if (key === "MIKE") assert.ok(film.rpo.inside < 0);
    assert.equal(film.rpo.decision, "pull");
    // The pass read activates the drawn drop. Compare the same run job without it.
    assert.equal(film.pass, null);
    assert.match(film.result.note, /window closed after the pull/);
    linebacker.path = [];
    const stockDrop = simulate(bGap, replay);
    assert.equal(stockDrop.rpo.downhill, film.rpo.downhill);
    assert.equal(stockDrop.pass.receiver.player.id, target);
  });

  test(`the ${hash}-hash glance respects a drawn route, a missing key and the sticks`, () => {
    const edited = structuredClone(fit);
    const wide = player(edited.offense, target);
    for (const path of [[], [[wide.x, 18]], [[wide.x, -2]]]) {
      wide.path = path;
      const film = simulate(edited, replay);
      assert.equal(film.rpo.decision, "give");
      assert.match(film.rpo.cue, /No inside break/);
    }
    const noKey = structuredClone(fit);
    player(noKey.defense, key).y = 11;
    const missing = simulate(noKey, replay);
    assert.equal(missing.rpo.key, undefined);
    assert.equal(missing.rpo.decision, "give");
    assert.match(missing.rpo.cue, /No backside linebacker/);
    assert.ok(scoutAssignments(noKey).blocks.some(([job, cue]) => job === "QB" && cue.includes("no backside linebacker")));
    const fourth = simulate({ ...fit, down: 4, toGo: 17 }, replay);
    assert.equal(fourth.rpo.decision, "give");
    assert.match(fourth.rpo.cue, /short of the sticks/);
    const legacy = simulate(fit, { ...replay, playVersion: RPO_KEEP_PLAY_VERSION });
    assert.equal(legacy.rpo, undefined);
    assert.equal(legacy.isRun, true);
  });

  test(`the ${hash}-hash glance checks drawn climbs and coverage again before release`, () => {
    const drawn = structuredClone(fit);
    const center = player(drawn.offense, "C");
    center.path = [[center.x, 8]];
    center.speed = 6;
    const early = simulate(drawn, replay);
    assert.equal(early.rpo.decision, "give");
    assert.match(early.rpo.cue, /C was already downfield/);
    center.speed = 3.4;
    const late = simulate(drawn, replay);
    assert.equal(late.rpo.decision, "pull");
    assert.equal(late.pass, null);
    assert.match(late.result.note, /C was downfield before the glance release/);
    const trap = createPlay(call, "cover2");
    applyHash(trap, hash, "hs");
    const closing = simulate(trap, replay);
    assert.equal(closing.rpo.decision, "pull");
    assert.equal(closing.pass, null);
    assert.equal(closing.result.code, "throwaway");
    assert.match(closing.result.note, /window closed after the pull/);
  });

  test(`the ${hash}-hash glance preserves the read through import, batch review and a drive replay`, async () => {
    const choices = practiceImportChoices(createPlay(), []);
    const { rep } = reviewPracticeRep({ title: "Inside Zone Glance RPO", opponent: "stock:cover3",
      formation: offset ? "Gun Trips Left" : "Gun Trips Right" }, {}, choices);
    assert.equal(rep.play.offenseCall, call);
    const decisions = [];
    await executeAnalysis({ kind: "matchups", setups: [fit, drop, covered], seeds: [replay.seed] }, {
      running: () => true, onProgress: () => {}, onGroup: (_, [row]) => decisions.push(row.rpoDecision)
    });
    assert.deepEqual(decisions, ["pull", "give", "give"]);
    const film = simulate(fit, replay);
    const { drive } = applyDriveSnap(newDrive(fit), fit, film.result, film.replay);
    const [entry] = drive.entries;
    const reopened = simulate(entry.setup, driveReplayOptions(entry));
    assert.deepEqual(reopened.rpo, film.rpo);
    assert.deepEqual(reopened.frames, film.frames);
  });
}

test("the glance key follows the isolated side when trips is set into the boundary", () => {
  for (const [call, hash, key, target] of [["tripsRGlanceRPO", "right", "WILL", "X"], ["tripsLGlanceRPO", "left", "MIKE", "Z"]]) {
    const setup = createPlay(call, "cover3");
    applyHash(setup, hash, "hs");
    const film = simulate(setup, { seed: 27 });
    assert.equal(film.rpo.key, key);
    assert.equal(film.pass.receiver.player.id, target);
    assert.ok(film.pass.targetPoint[1] > 4);
  }
});
