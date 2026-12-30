import { hookShadow } from "../scripts/hook-shadow.mjs";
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

function reader(play, lag) {
  const mike = play.defense.find(p => p.id === "MIKE");
  const job = runFitPlan(play).jobs.get(mike.id);
  const snap = Object.fromEntries(play.offense.map(p => [p.id.toLowerCase(), [p.x, p.y]]));
  return hookShadow(mike, { role: job.role, fit: fitLandmark(job), hook: engine.zonePoint(mike) }, snap, lag);
}

function comparePrefix(play, decisions, lag) {
  const observe = reader(play, lag);
  return decisions.map(({ visible }) => {
    const keys = Object.fromEntries(visible.offense.map(([id, x, y]) => [id.toLowerCase(), [x, y]]));
    // Ball is one phase behind here. Only synchronized film can establish possession.
    return observe(visible.tick, keys, visible.blocked);
  });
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
    for (const lag of [0, 6]) {
      const prefix = 1 + lag;
      assert.deepEqual(comparePrefix(play, run.decisions, lag).slice(0, prefix),
        comparePrefix(play, action.decisions, lag).slice(0, prefix));
    }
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
    for (const lag of [0, 6]) {
      assert.deepEqual(comparePrefix(play, fake.decisions, lag), comparePrefix(play, plain.decisions, lag));
    }
  });
}

for (const hash of ["left", "right"]) for (const seed of [0, 27]) {
  test(`shadow contract · visible handoff versus retention · ${hash} seed ${seed}`, () => {
    const play = engine.createPlay("inside", "cover3");
    applyHash(play, hash, "hs");
    const film = baseline(play, { seed });
    const keys = tick => {
      const frame = film.frames[tick];
      return Object.fromEntries(play.offense.map((p, i) => [p.id.toLowerCase(), frame.offense[i]]));
    };
    const mesh = keys(36);
    assert.deepEqual(film.frames[36].ball, mesh.rb);
    assert.notDeepEqual(mesh.rb, mesh.qb);
    for (const lag of [0, 6]) {
      const delivery = 36 + lag;
      const sequence = cue => {
        const observe = reader(play, lag);
        return Array.from({ length: delivery }, (_, index) => {
          const tick = index + 1;
          return observe(tick, tick === 36 ? { ...mesh, ...cue } : keys(tick));
        });
      };
      const give = sequence({ ball: mesh.rb }), keep = sequence({ ball: mesh.qb });
      assert.deepEqual(give.slice(0, -1), keep.slice(0, -1));
      assert.ok(give.slice(0, -1).every(d => ["read", "shuffle"].includes(d.job)));
      assert.equal(give.at(-1).observed, 36);
      assert.equal(give.at(-1).available, delivery);
      assert.equal(give.at(-1).job, "fit");
      assert.equal(keep.at(-1).job, "retain hook");
      assert.notDeepEqual(give.at(-1).goal, keep.at(-1).goal);
      assert.equal(sequence({}).at(-1).job, "read");
      assert.equal(sequence({ ball: mesh.rb, qb: mesh.rb }).at(-1).job, "read");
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
    assert.equal(reader(play, 6), null);
    assert.equal(fit.role, "force");
    assert.equal(fit.gap, "cRight");
    const boot = engine.createPlay("boot", "cover3");
    applyHash(boot, hash, "hs");
    const rush = boot.defense.find(p => p.id === "MIKE");
    const point = [rush.x, rush.y - 2];
    Object.assign(rush, { kind: "blitz", delay: 0, path: [point] });
    assert.equal(reader(boot, 6), null);
    const preset = engine.OFFENSIVE_CALLS.boot;
    const fake = sample(boot, 27, preset);
    const plain = sample(boot, 27, { ...preset, fake: 0 });
    assert.deepEqual(fake.decisions[0].goal, point);
    assert.deepEqual(fake.decisions, plain.decisions);
    assert.deepEqual(fake.steps, plain.steps);
  });
}

for (const direction of [-1, 1]) {
  test(`shadow · paired guard step and back flow ${direction} remain tentative`, () => {
    const play = engine.createPlay("inside", "cover3");
    const mike = play.defense.find(p => p.id === "MIKE");
    const move = (id, dx) => {
      const p = play.offense.find(p => p.id === id);
      return [p.x + direction * dx, p.y];
    };
    const keys = { lg: move("LG", .65), rg: move("RG", .65), rb: move("RB", .55), qb: move("QB", 0) };
    const observe = reader(play, 6);
    for (let tick = 1; tick < 20; tick++) observe(tick, null);
    observe(20, keys);
    keys.rb[0] = move("RB", -.55)[0];
    for (let tick = 21; tick < 26; tick++) assert.equal(observe(tick, keys).job, "read");
    const first = observe(26, keys);
    assert.equal(first.job, "shuffle");
    assert.equal(first.observed, 20);
    assert.deepEqual(first.goal, [mike.x + direction * .22, mike.y]);
    first.goal[0] = NaN;
    const next = observe(27, keys);
    assert.equal(next.previous, "shuffle");
    assert.equal(next.reason, "conflicting flow");
    assert.deepEqual(next.goal, [mike.x, mike.y]);
    assert.equal(observe(28, keys, true).goal, null);
    assert.equal(observe(101, keys).observed, null);
    assert.throws(() => observe(101, keys), RangeError);
  });
}

test("shadow · weak, incomplete or misleading keys do not confirm possession", () => {
  const play = engine.createPlay("inside", "cover3");
  const observe = reader(play, 0);
  const keys = { lg: [-1, -1], rg: [2.45, -.35], rb: [-2, -5], qb: [0, -5], ball: [0, -5] };
  assert.equal(observe(1, keys).job, "read");
  assert.equal(observe(2, { ...keys, ball: null, rg: [NaN, 0] }).reason, "missing key");
  assert.equal(observe(3, { ...keys, qb: null }).reason, "missing backfield");
  assert.throws(() => reader(play, 1), RangeError);
  play.defense.find(p => p.id === "MIKE").path = [[2, 4]];
  assert.equal(reader(play, 6), null);
});

for (const hash of ["left", "right"]) for (const seed of [0, 27]) {
  test(`synchronized film · contact wins over delivered handoff · ${hash} seed ${seed}`, () => {
    function review(call, end = 48) {
      const play = engine.createPlay(call, "cover3");
      applyHash(play, hash, "hs");
      const { frames } = baseline(play, { seed });
      const index = play.defense.findIndex(p => p.id === "MIKE");
      const observe = reader(play, 6);
      return frames.slice(0, end + 1).map((frame, tick) => {
        if (!tick) return null;
        const keys = Object.fromEntries(play.offense.map((p, i) => [p.id.toLowerCase(), frame.offense[i]]));
        return observe(tick, { ...keys, ball: frame.ball }, frame.blocks.some(pair => pair[1] === index));
      });
    }
    const run = review("inside");
    assert.equal(run.findIndex(d => d?.job === "shuffle"), 25);
    assert.equal(run[25].observed, 19);
    assert.ok(run.slice(1, 42).every(d => d.job !== "fit"));
    assert.equal(run[42].observed, 36);
    assert.equal(run[42].job, seed ? "fit" : "contact");
    assert.equal(run[43].goal, null);
    for (const [call, first] of [["boot", seed ? 46 : 44], ["mesh", seed ? 65 : 52]]) {
      const film = review(call, 90);
      assert.ok(film.slice(1, first).every(d => d.job === "read"));
      assert.equal(film[first - 1].reason, "unconfirmed guard set");
      assert.equal(film[first].observed, first - 6);
      assert.ok(film.slice(first).every(d => d.job === "drop"));
    }
    const draw = review("rbDraw", 66);
    assert.ok(draw.slice(1, 54).every(d => d.job === "read"));
    assert.equal(draw[54].observed, 48);
    assert.equal(draw[54].job, "fit");
    const keeper = review("qbDraw", 90);
    assert.ok(keeper.slice(1, 66).every(d => d.job === "read"));
    assert.equal(keeper[66].observed, 60);
    assert.equal(keeper[66].reason, "QB carrying uphill toward line");
    const contact = hash === "right" && seed === 0 ? 89 : 91;
    assert.ok(keeper.slice(66, contact).every(d => d.job === "fit"));
    assert.ok(keeper.slice(contact).every(d => d.job === "contact" && !d.goal));
  });
}

// Deliberately make a draw look like a dropback. Stock tracks differ.
function setKeys(play, retreat = 1, depth = .25) {
  const at = (id, dx, dy) => {
    const p = play.offense.find(p => p.id === id);
    return [p.x + dx, p.y + dy];
  };
  return { qb: at("QB", 0, -retreat), rb: at("RB", -.75, 0),
    lg: at("LG", .75, -depth), rg: at("RG", .75, -depth) };
}

for (const hash of ["left", "right"]) for (const lag of [0, 6]) {
  test(`delivered dropback and deceptive draw · ${hash} lag ${lag}`, () => {
    const play = engine.createPlay("mesh", "cover3");
    applyHash(play, hash, "hs");
    const pass = reader(play, lag), draw = reader(play, lag);
    const keys = setKeys(play);
    const hook = engine.zonePoint(play.defense.find(p => p.id === "MIKE"));
    for (let tick = 1; tick <= 30 + lag; tick++) {
      const sample = tick < 20 ? setKeys(play, 0, 0) : keys;
      const a = pass(tick, { ...sample, ball: sample.qb });
      const b = draw(tick, { ...sample, ball: tick >= 30 ? sample.rb : sample.qb });
      if (tick < 30 + lag) assert.deepEqual(a, b);
      if (tick < 21 + lag) assert.equal(a.job, "read");
      else {
        assert.equal(a.job, "drop");
        assert.deepEqual(a.goal, hook);
      }
      if (tick === 30 + lag) {
        assert.equal(b.observed, 30);
        assert.equal(b.previous, "drop");
        assert.equal(b.job, "fit");
        assert.notDeepEqual(b.goal, hook);
      }
    }
  });
}

test("drop requires consecutive delivered sets, fresh evidence and no contact", () => {
  const play = engine.createPlay("mesh", "cover3");
  const read = reader(play, 0);
  const set = setKeys(play);
  for (const weak of [setKeys(play, .99), setKeys(play, 1, .12),
    { ...set, rg: [3, 0], lg: [-2, -1.5] }, { ...set, lg: null }]) {
    const next = reader(play, 0);
    assert.equal(next(1, weak).job, "read");
    assert.equal(next(2, weak).job, "read");
  }
  assert.equal(read(1, set).job, "read");
  assert.equal(read(3, set).job, "read");
  assert.equal(read(4, set, true).job, "contact");
  assert.equal(read(5, set).job, "read");
  assert.equal(read(6, set).job, "drop");
  assert.equal(read(7, { ...set, qb: null }).job, "read");
  assert.equal(read(8, set).job, "read");
  assert.equal(read(9, set).job, "drop");
  assert.equal(read(10, setKeys(play, 0, 0)).job, "read");
});

test("a level pocket sustains a confirmed drop only while fresh", () => {
  const play = engine.createPlay("mesh", "cover3");
  const read = reader(play, 0);
  const set = setKeys(play), level = setKeys(play, 1, 0);
  assert.equal(read(1, level).job, "read");
  assert.equal(read(2, set).job, "read");
  assert.equal(read(3, set).job, "drop");
  assert.equal(read(4, level).job, "drop");
  assert.equal(read(6, level).job, "read");
  assert.equal(read(7, set).job, "read");
  assert.equal(read(8, set).job, "drop");
  assert.equal(read(9, setKeys(play, 1, -.1)).job, "read");
});

for (const hash of ["left", "right"]) {
  test(`Boot seed 17 · guard depth dip at 49 does not abandon hook at 55 · ${hash}`, () => {
    const play = engine.createPlay("boot", "cover3");
    applyHash(play, hash, "hs");
    const observe = reader(play, 6);
    const { frames } = baseline(play, { seed: 17 });
    const mike = play.defense.findIndex(p => p.id === "MIKE");
    for (let tick = 1; tick <= 66; tick++) {
      const frame = frames[tick];
      const keys = Object.fromEntries(play.offense.map((p, i) => [p.id.toLowerCase(), frame.offense[i]]));
      const intent = observe(tick, { ...keys, ball: frame.ball }, frame.blocks.some(pair => pair[1] === mike));
      assert.equal(intent.job, tick < 44 ? "read" : "drop");
    }
  });
}

// Same approach and ownership until tick 20. No call identifiers enter the read.
for (const hash of ["left", "right"]) for (const lag of [0, 6]) {
  test(`QB carries uphill vs lateral rollout and drift · ${hash} lag ${lag}`, () => {
    const play = engine.createPlay("qbDraw", "cover3");
    applyHash(play, hash, "hs");
    const x = play.offense.find(p => p.id === "QB").x;
    const keys = setKeys(play, 0, 0);
    function track(dx, dy, depth = -2.75) {
      const read = reader(play, lag);
      return Array.from({ length: 28 + lag }, (_, i) => {
        const tick = i + 1, steps = Math.max(0, tick - 19);
        const qb = [x + steps * dx, depth + steps * dy];
        return read(tick, { ...keys, qb, ball: qb });
      });
    }
    const carry = track(.02, .10);
    for (const other of [track(.11, .10), track(-.11, .10), track(0, .04), track(0, -.10)]) {
      assert.deepEqual(carry.slice(0, 21 + lag), other.slice(0, 21 + lag));
      assert.ok(other.every(d => d.job !== "fit"));
    }
    assert.ok(track(0, .1, -5).every(d => d.job !== "fit"));
    const first = carry.find(d => d.job === "fit");
    assert.equal(first.observed, 22);
    assert.equal(first.tick, 22 + lag);
    assert.deepEqual(first.goal, fitLandmark(runFitPlan(play).jobs.get("MIKE")));
    assert.ok(carry.slice(21 + lag).every(d => d.job === "fit"));
  });
}

test("QB possession chain resets on interrupted evidence, reversal and contact", () => {
  const play = engine.createPlay("qbDraw", "cover3");
  const keys = setKeys(play, 0, 0);
  for (const interruption of ["missing", "obscured", "contact", "skip", "give"]) {
    const read = reader(play, 0);
    const step = (tick, y, cue) => {
      const qb = [0, y];
      const rb = cue === "obscured" ? qb : keys.rb;
      const ball = cue === "missing" ? null : cue === "give" ? rb : qb;
      return read(tick, { ...keys, qb, rb, ball }, cue === "contact");
    };
    step(1, -2.7);
    step(2, -2.6);
    step(3, -2.5);
    if (interruption !== "skip") {
      const at = step(4, -2.4, interruption);
      if (interruption === "give") assert.equal(at.reason, "visible give");
      else assert.notEqual(at.job, "fit");
    }
    for (let t = 5; t <= 7; t++) assert.notEqual(step(t, -2.8 + .1 * t).job, "fit");
    assert.equal(step(8, -2).job, "fit");
    assert.notEqual(step(9, -2.1).job, "fit");
  }
});

for (const hash of ["left", "right"]) for (const seed of [0, 27]) {
  for (const [call, side] of [["counter", -1], ["counterRight", 1]]) {
    test(`guard-first · ${call} vs matched fake · ${hash} seed ${seed}`, () => {
      const play = engine.createPlay(call, "cover3");
      applyHash(play, hash, "hs");
      const { frames } = baseline(play, { seed });
      const index = play.defense.findIndex(p => p.id === "MIKE");
      const mike = play.defense[index];
      const keyAt = tick => Object.fromEntries(play.offense.map((p, i) =>
        [p.id.toLowerCase(), frames[tick].offense[i]]));
      const first = keyAt(0);
      const puller = side === 1 ? "lg" : "rg";
      const at = keyAt(24);
      assert.ok((at[puller][0] - first[puller][0]) * side >= .95);
      assert.ok((at.rb[0] - first.rb[0]) * side <= -.5);
      assert.deepEqual(frames[36].ball, keyAt(36).rb);
      for (const lag of [0, 6]) {
        const give = reader(play, lag), fake = reader(play, lag);
        for (let tick = 1; tick <= 37 + lag; tick++) {
          const frame = frames[tick], keys = keyAt(tick);
          const blocked = frame.blocks.some(pair => pair[1] === index);
          const a = give(tick, { ...keys, ball: frame.ball }, blocked);
          // Only possession changes at 36. Stop before divergent movement
          // would require a new world simulation.
          const b = fake(tick, { ...keys, ball: tick < 36 ? frame.ball : keys.qb }, blocked);
          if (tick < 36 + lag) {
            assert.deepEqual(a, b);
            if (tick < 16 + lag) assert.equal(a.job, "read");
            else {
              assert.equal(a.job, "shuffle");
              assert.deepEqual(a.goal, [mike.x + side * .22, mike.y]);
              if (tick === 24 + lag) assert.equal(a.reason, "pull against back flow");
            }
          } else {
            assert.equal(a.job, "fit");
            assert.equal(a.reason, "visible give");
            assert.notEqual(b.job, "fit");
            if (tick === 37 + lag) assert.equal(b.job, "retain hook");
          }
        }
      }
    });
  }
}

test("guard-first · opposing and agreeing backs change the explanation, not the shade", () => {
  const play = engine.createPlay("counter", "cover3");
  const positions = Object.fromEntries(play.offense.map(p => [p.id.toLowerCase(), [p.x, p.y]]));
  const [x, y] = positions.rg;
  const [bx, by] = positions.rb;
  const shade = dx => {
    const read = reader(play, 0);
    const keys = { ...positions, rg: [x - 1, y - .6], rb: [bx + dx, by] };
    read(1, keys);
    return read(2, keys);
  };
  const against = shade(.75), withFlow = shade(-.75);
  assert.equal(against.reason, "pull against back flow");
  assert.equal(withFlow.reason, "pull with back flow");
  assert.deepEqual(against.goal, withFlow.goal);
  assert.equal(against.job, "shuffle");
});

test("guard-first · weak, alternating and interrupted pulls require fresh confirmation", () => {
  const play = engine.createPlay("counter", "cover3");
  const read = reader(play, 0);
  const keys = Object.fromEntries(play.offense.map(p => [p.id.toLowerCase(), [p.x, p.y]]));
  const [x, y] = keys.lg, [u, v] = keys.rg;
  const left = { ...keys, rg: [u - 1, v - .6] };
  const right = { ...keys, lg: [x + 1, y - .6] };
  const shallow = { ...keys, lg: [x + 1, y - .50] };
  const narrow = { ...keys, rg: [u - .94, v - .6] };
  const ambiguous = { ...left, lg: right.lg };
  const sequence = [shallow, shallow, narrow, narrow, left, right, left, right, ambiguous,
    right, { ...right, rg: null }, right];
  sequence.forEach((sample, i) => assert.equal(read(i + 1, sample).job, "read"));
  assert.equal(read(13, right, true).job, "contact");
  assert.equal(read(14, right).job, "read");
  assert.equal(read(16, right).job, "read");
  assert.equal(read(17, right).job, "shuffle");
  assert.equal(read(18, left).job, "read");
  assert.equal(read(19, left).job, "shuffle");
  assert.equal(read(20, { ...left, ball: left.rb }).job, "fit");
});
