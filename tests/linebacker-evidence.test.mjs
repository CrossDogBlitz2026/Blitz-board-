import assert from "node:assert/strict";
import test from "node:test";
import { registerHooks } from "node:module";
import { fitLandmark, runFitPlan } from "../dist/run-fits.js";
import { applyHash } from "../dist/situation.js";
import { simulate as baseline } from "../dist/simulation.js";

// Observe the real pre-block decision phase. End-of-frame guard positions are
// already different. Keep the probe out of the browser, replay and worker API.
const url = new URL("../dist/simulation.js?mike-probe", import.meta.url).href;
const hooks = registerHooks({
  load(id, context, next) {
    const result = next(id, context);
    if (id !== url) return result;
    const source = result.source.toString();
    const line = "for (const defender of defense) defender.intent = defensiveGoal(defender, context, time);";
    assert.equal(source.split(line).length, 3);
    return { ...result, source: source.replaceAll(line, `
      for (const defender of defense) {
        if (defender.player.id === "MIKE" && tick <= 10) {
          const positions = team => team.map(a => [a.player.id, ...a.pos]);
          const visible = { tick, offense: positions(offense), defense: positions(defense),
            ball: [...ball], speed: defender.speed, blocked: !!defender.blocked };
          defender.intent = defensiveGoal(defender, context, time);
          trace.push({ visible, goal: [...defender.intent] });
        } else defender.intent = defensiveGoal(defender, context, time);
      }`) + "\nexport const trace = [];" };
  }
});
const engine = await import(url).finally(() => hooks.deregister());

function sample(play, seed, preset) {
  const { OFFENSIVE_CALLS, trace, simulate } = engine;
  const original = OFFENSIVE_CALLS[play.offenseCall];
  trace.length = 0;
  try {
    OFFENSIVE_CALLS[play.offenseCall] = preset;
    const film = simulate(play, { seed });
    const index = play.defense.findIndex(p => p.id === "MIKE");
    return { film, decisions: trace.slice(), steps: film.frames.slice(0, 11).map(f => f.defense[index]) };
  } finally {
    OFFENSIVE_CALLS[play.offenseCall] = original;
  }
}

for (const hash of ["left", "right"]) for (const seed of [0, 27]) {
  test(`v11 characterization · MIKE sees identical first keys but steps differently · ${hash} seed ${seed}`, () => {
    const play = engine.createPlay("inside", "cover3");
    applyHash(play, hash, "hs");
    const { inside, boot } = engine.OFFENSIVE_CALLS;
    const run = sample(play, seed, inside);
    assert.deepEqual(run.film, baseline(play, { seed }));
    // Synthetic play action keeps Inside's authored tracks. No claim that
    // stock Boot and Inside have equal movements.
    const action = sample(play, seed, { ...inside, type: "pass", fake: boot.fake,
      ready: boot.ready, reads: boot.reads });
    const [a] = run.decisions, [b] = action.decisions;
    assert.equal(a.visible.tick, 1);
    assert.equal(a.visible.blocked, false);
    assert.deepEqual(a.visible, b.visible);
    assert.notDeepEqual(a.goal, b.goal);
    assert.deepEqual(run.steps[0], action.steps[0]);
    assert.ok(run.steps[1][1] < run.steps[0][1]);
    assert.ok(action.steps[1][1] > action.steps[0][1]);
    assert.notDeepEqual(run.decisions[1].visible.offense, action.decisions[1].visible.offense);
  });

  test(`v18 characterization · hidden Boot fake alone changes hook goal · ${hash} seed ${seed}`, () => {
    const play = engine.createPlay("boot", "cover3");
    applyHash(play, hash, "hs");
    const { boot } = engine.OFFENSIVE_CALLS;
    const fake = sample(play, seed, boot);
    const plain = sample(play, seed, { ...boot, fake: 0 });
    assert.deepEqual(fake.decisions.slice(0, 9), plain.decisions.slice(0, 9));
    assert.deepEqual(fake.decisions[9].visible, plain.decisions[9].visible);
    assert.notDeepEqual(fake.decisions[9].goal, plain.decisions[9].goal);
    assert.deepEqual(fake.steps.slice(0, 10), plain.steps.slice(0, 10));
    assert.notDeepEqual(fake.steps[10], plain.steps[10]);
  });
}

// Proposed policy contract only. A delivered ball marker coincident with
// exactly one player represents explicit, unobscured possession in this drill.
// Neither a QB keep nor a guard step alone confirms a pass.
function possessionRead(keys, installed) {
  const owns = point => keys?.ball?.every((x, i) => x === point[i]);
  if (!keys || !keys.ball || owns(keys.rb) === owns(keys.qb)) return { job: "read", goal: installed.start };
  return owns(keys.rb) ? { job: "fit", goal: installed.fit } : { job: "retain hook", goal: installed.hook };
}

for (const hash of ["left", "right"]) for (const seed of [0, 27]) {
  test(`shadow contract · visible handoff versus retention · ${hash} seed ${seed}`, () => {
    const play = engine.createPlay("inside", "cover3");
    applyHash(play, hash, "hs");
    const film = baseline(play, { seed });
    const mike = play.defense.find(p => p.id === "MIKE");
    const job = runFitPlan(play).jobs.get(mike.id);
    const installed = { start: [mike.x, mike.y], fit: fitLandmark(job), hook: engine.zonePoint(mike) };
    const frame = film.frames[36];
    const at = id => frame.offense[play.offense.findIndex(p => p.id === id)];
    const keys = { rb: at("RB"), qb: at("QB"), guards: [at("LG"), at("RG")] };
    assert.deepEqual(frame.ball, keys.rb);
    assert.notDeepEqual(keys.rb, keys.qb);
    for (const lag of [0, 6]) {
      const delivery = 36 + lag;
      const sequence = ball => Array.from({ length: delivery + 1 }, (_, tick) =>
        possessionRead(tick < delivery ? undefined : { ...keys, ball }, installed));
      const give = sequence(frame.ball), keep = sequence(keys.qb);
      assert.deepEqual(give.slice(0, delivery), keep.slice(0, delivery));
      assert.equal(give[delivery - 1].job, "read");
      assert.equal(give[delivery].job, "fit");
      assert.equal(keep[delivery].job, "retain hook");
      assert.notDeepEqual(give[delivery].goal, keep[delivery].goal);
      assert.equal(sequence(null)[delivery].job, "read");
      assert.equal(possessionRead({ ...keys, ball: keys.rb, qb: keys.rb }, installed).job, "read");
    }
  });
}

for (const hash of ["left", "right"]) {
  test(`coach controls · explicit force and called rush stay separate · ${hash}`, () => {
    const play = engine.createPlay("inside", "cover3");
    applyHash(play, hash, "hs");
    const mike = play.defense.find(p => p.id === "MIKE");
    Object.assign(mike, { runRole: "force", runGap: "cRight" });
    const fit = runFitPlan(play).jobs.get(mike.id);
    assert.equal(fit.role, "force");
    assert.equal(fit.gap, "cRight");
    const boot = engine.createPlay("boot", "cover3");
    applyHash(boot, hash, "hs");
    const rush = boot.defense.find(p => p.id === "MIKE");
    const point = [rush.x, rush.y - 2];
    Object.assign(rush, { kind: "blitz", delay: 0, path: [point] });
    const preset = engine.OFFENSIVE_CALLS.boot;
    const fake = sample(boot, 27, preset);
    const plain = sample(boot, 27, { ...preset, fake: 0 });
    assert.deepEqual(fake.decisions[0].goal, point);
    assert.deepEqual(fake.decisions, plain.decisions);
    assert.deepEqual(fake.steps, plain.steps);
  });
}
