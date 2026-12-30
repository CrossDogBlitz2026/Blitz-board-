import { greenDogShadow } from "../scripts/green-dog-shadow.mjs";
import { gameSituation } from "../dist/situation.js";
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { importPractice, setupPracticeRep } from "../dist/practice.js";
import { simulate, STEP } from "../dist/simulation.js";

// The normal check closes permanently on a pickup. In a private module copy,
// expire that same block in both branches and give one back a late release.
// Keep the actual defender read, goal, movement, contact and QB clock intact.
const url = new URL("../dist/simulation.js?peel-drill", import.meta.url).href;
const hooks = registerHooks({
  load(id, context, next) {
    const result = next(id, context);
    if (id !== url) return result;
    let source = result.source.toString();
    function before(line, code) {
      assert.equal(source.split(line).length, 2);
      source = source.replace(line, code + "\n" + line);
    }
    before("releaseBlocks(defense, blockers, time, context);", `
      if (tick === drill.at) {
        if (!checkComplete || carrier.opponent?.player.id !== "MIKE" ||
            carrier.opponent.blocked?.blocker !== carrier || !dogs[0]?.greenDog ||
            pass || scramble || !blockers.includes(carrier)) throw Error("Expected committed pickup");
        carrier.opponent.blocked.until = time;
      }
    `);
    before("if (dogs.length && !pass && !scramble) readBackProtection(context, dogs, time);", `
      if (tick === drill.at && drill.release) {
        if (carrier.opponent || movers.includes(carrier)) throw Error("Back not free");
        carrier.isBlocking = false;
        blockers.splice(blockers.indexOf(carrier), 1);
        movers.push(carrier);
        snapped.set("RB", makeSampler({ x: carrier.pos[0], y: carrier.pos[1] },
          carrier.player.path, carrier.speed, time));
      }
      if (tick >= 100 && tick <= 126) {
        const actors = [...offense, ...defense].map(a =>
          [a.player.id, ...a.pos, ...(a.velocity || []), a.blocked?.blocker.player.id]);
        drill.reads.push({ tick, actors, ball: [...ball], rushing: dogs[0].greenDog,
          protecting: carrier.isBlocking, contact: defense.some(d => d.blocked?.blocker === carrier) });
      }
    `);
    before("const profile = experiment?.actors.get(defender);", `
      if (tick >= 100 && tick <= 126 && defender === dogs[0]) {
        Object.assign(drill.reads.at(-1), { goal: [...goal], rushingAfter: !!defender.greenDog,
          from: [...defender.pos], budget: defender.speed * STEP * burst });
      }
    `);
    return { ...result, source: source + "\nexport const drill = {};" };
  }
});
const engine = await import(url).finally(() => hooks.deregister());
const file = new URL("../docs/examples/green-dog-coach-review.json", import.meta.url);
const script = importPractice(JSON.parse(readFileSync(file, "utf8")));
function scenario(hash, mode, at = 109) {
  const rep = script.reps.find(r => r.hash === hash);
  const play = setupPracticeRep(script, rep);
  const options = { seed: rep.replay.seed };
  const reads = [];
  Object.assign(engine.drill, { at: mode === "stock" ? null : at, release: mode === "release", reads });
  const film = engine.simulate(play, options);
  return { play, options, film, read: tick => reads.find(d => d.tick === tick),
    edge: play.defense.findIndex(p => p.id === "DT"), back: play.offense.findIndex(p => p.id === "RB") };
}
const tickOf = event => Math.round(event.time / STEP);
const dogEvents = film => film.events.filter(e => e.technique === "green-dog");
const ownsBack = frame => frame.matches.some(([id, target]) => id === "DT" && target === "RB");
const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

for (const hash of ["left", "right"]) {
  const stock = scenario(hash, "stock");
  const { play, edge, back } = stock;
  const mike = play.defense.findIndex(p => p.id === "MIKE");
  const engaged = frame => frame.blocks.some(([i, j]) => i === back && j === mike);

  test(`stock check · ${hash} committed pickup ends the release option`, () => {
    assert.deepEqual(stock.film, simulate(play, stock.options));
    const pickup = stock.film.frames.findIndex(engaged);
    const [rush] = dogEvents(stock.film);
    assert.equal(dogEvents(stock.film).length, 1);
    assert.equal(tickOf(rush), hash === "left" ? 107 : 96);
    assert.ok(tickOf(rush) - pickup >= 6);
    assert.ok(stock.film.frames.slice(pickup, tickOf(rush) + 1).every(engaged));
    assert.equal(stock.film.events.some(e => e.lineAction === "release"), false);
  });

  for (const at of [108, 109]) {
    const stay = scenario(hash, "stay", at);
    const peel = scenario(hash, "release", at);
    const frames = peel.film.frames;
    test(`post-pickup · ${hash} tick ${at} · lost contact alone does not release the dog`, () => {
      assert.deepEqual(frames.slice(0, at), stock.film.frames.slice(0, at));
      assert.deepEqual(frames.slice(0, at), stay.film.frames.slice(0, at));
      assert.ok(engaged(frames[at - 1]));
      const a = stay.read(at), b = peel.read(at);
      assert.deepEqual(a.actors, b.actors);
      assert.deepEqual(a.ball, b.ball);
      assert.equal(b.actors.find(([id]) => id === "MIKE").at(-1), undefined);
      assert.ok(a.rushing && b.rushing);
      assert.ok(a.protecting && !b.protecting);
      assert.ok(a.rushingAfter && !b.rushingAfter);
      assert.deepEqual(dogEvents(stay.film), dogEvents(stock.film));
      const events = dogEvents(peel.film);
      assert.deepEqual(events.map(tickOf), [tickOf(dogEvents(stock.film)[0]), at]);
      assert.deepEqual(events[1].links, [["DT", "RB"]]);
      assert.match(events[1].text, /peeled back/);
      assert.equal(ownsBack(frames[at - 1]), false);
      assert.equal(ownsBack(stay.film.frames[at]), false);
      assert.ok(ownsBack(frames[at]));
      assert.notDeepEqual(a.goal, b.goal);
      assert.notDeepEqual(stay.film.frames[at].defense[edge], frames[at].defense[edge]);
      assert.notDeepEqual(stay.read(at + 1).actors, peel.read(at + 1).actors);
    });

    test(`post-pickup · ${hash} tick ${at} · peel intent, physical step and separation`, () => {
      const before = frames[at - 1].defense[edge], after = frames[at].defense[edge];
      assert.deepEqual(frames[at].offense[back], frames[at - 1].offense[back]);
      assert.notDeepEqual(frames[at + 1].offense[back], frames[at].offense[back]);
      assert.deepEqual(peel.read(at).from, before);
      assert.ok(before[1] < frames[at - 2].defense[edge][1]);
      // Characterization of the current travel() reversal, not a physical ideal.
      assert.ok(after[1] > before[1]);
      assert.ok(distance(after, frames[at].offense[back]) > 1);
      assert.ok(distance(after, frames[at].offense[back]) > distance(before, frames[at - 1].offense[back]));
      for (let t = at; t <= 112; t++) {
        assert.ok(ownsBack(frames[t]));
        assert.ok(distance(frames[t - 1].defense[edge], frames[t].defense[edge]) <= peel.read(t).budget + 1e-9);
      }
    });
  }
}

// Start after commitment, from actual position and velocity before tick 109.
// Stop before the original throw. This is not a resimulation of pass outcomes.
function compare(rep, end, lag) {
  const { read, play, film, edge } = rep;
  const { ownGoal, goal } = gameSituation(play);
  const pos = film.frames[108].defense[edge];
  const velocity = pos.map((x, i) => (x - film.frames[107].defense[edge][i]) / STEP);
  const center = play.offense.find(p => p.id === "C").x;
  const observe = greenDogShadow({ pos, velocity, center, ownGoal, goal, lag,
    speed: read(108).budget / STEP, rushTarget: read(108).goal });
  const rows = [];
  for (let t = 109; t <= end; t++) {
    const { actors, contact } = read(t);
    const position = id => actors.find(a => a[0] === id).slice(1, 3);
    const rb = position("RB");
    const teammates = play.defense.filter((_, i) => i !== edge).map(p => position(p.id));
    const row = observe(t, { rb, qb: position("QB"), contact, teammates });
    rows.push({ ...row, gap: distance(row.pos, rb) });
  }
  return rows;
}

for (const hash of ["left", "right"]) {
  const release = scenario(hash, "release");
  const stay = scenario(hash, "stay");
  const end = hash === "left" ? 112 : 126;
  for (const lag of [0, 6]) {
    test(`shadow peel · ${hash} lag ${lag} · possession of the assignment precedes recovery`, () => {
      const free = compare(release, end, lag);
      const held = compare(stay, end, lag);
      assert.equal(tickOf(release.film.events.find(e => e.text.startsWith("QB released"))), end + 1);
      assert.ok(held.every(row => row.job === "rush"));
      assert.equal(release.read(109).protecting, false);
      assert.equal(stay.read(109).protecting, true);
      assert.deepEqual(free[0], held[0]);
      const first = free.find(row => row.job === "peel");
      if (hash === "left") {
        assert.equal(first, undefined);
        return;
      }
      assert.equal(held.find(r => r.reason === "pickup").tick, 111 + lag);
      assert.equal(first.tick, 115 + lag);
      assert.equal(first.observed, 115);
      assert.equal(free.filter(r => r.reason === "flat release").length, 1);
      for (const [i, row] of free.entries()) {
        if (row.tick < first.tick) assert.deepEqual(row.pos, held[i].pos);
        else assert.equal(row.job, "peel");
      }
      assert.ok(first.velocity[1] < 0);
      assert.ok(free.at(-1).velocity[1] < 0);
      assert.ok(free.at(-1).gap > first.gap);
    });
  }
}

function drill(lag = 0, side = 1) {
  return greenDogShadow({ center: 0, pos: [side, 0], velocity: [0, -8],
    speed: 8, ownGoal: -30, goal: 70, lag, rushTarget: [side, -7] });
}
const cue = (x, contact = false) => ({ rb: [x, -2], qb: [1, -7], contact, teammates: [] });

test("shadow peel · renewed contact, unknown and slow shuffles cannot establish release", () => {
  for (const disruption of [null, cue(1.4, true), cue(1.4, null), { rb: [NaN, 0], contact: false }]) {
    const observe = drill();
    observe(1, cue(1));
    observe(2, cue(1.2));
    assert.equal(observe(3, disruption).job, "rush");
    assert.equal(observe(4, cue(1.6)).job, "rush");
    assert.equal(observe(5, cue(1.8)).job, "rush");
    assert.equal(observe(6, cue(2)).reason, "flat release");
    assert.equal(observe(7, null).job, "peel");
  }
  const observe = drill();
  for (let i = 1; i <= 120; i++) assert.equal(observe(i, cue(1 + i * .02)).job, "rush");
  assert.throws(() => observe(120, null), RangeError);
});

test("shadow peel · matched prefix, delivery, detached diagnostics and mirrored bounded turn", () => {
  for (const lag of [0, 6]) {
    const left = drill(lag, -1), right = drill(lag), control = drill(lag), stay = drill(lag);
    let previous = [0, -8], turned = false;
    for (let t = 1; t <= 65; t++) {
      const x = 1 + Math.min(20, Math.max(0, t - 19)) * .125;
      const a = left(t, { ...cue(-x), qb: [-1, -7] });
      const sample = { ...cue(x), isBlocking: true };
      const b = right(t, sample);
      sample.rb[0] = 100;
      assert.deepEqual(b, control(t, cue(x)));
      const staticBack = stay(t, cue(1));
      if (t < 21 + lag) assert.deepEqual(b, staticBack);
      else assert.equal(b.job, "peel");
      if (t === 21 + lag) {
        assert.equal(b.observed, 21);
        assert.equal(b.reason, "flat release");
        assert.ok(b.velocity[1] < 0);
      }
      assert.equal(a.job, b.job);
      assert.equal(a.pos[0], -b.pos[0]);
      assert.equal(a.pos[1], b.pos[1]);
      assert.ok(distance(previous, b.velocity) <= 8 / .20 * STEP + 1e-9);
      if (b.velocity[1] > 0) turned = true;
      previous = [...b.velocity];
      b.velocity[1] = b.pos[0] = b.target[0] = NaN;
    }
    assert.ok(turned);
  }
});

// Synthetic pair. Neither the call nor a hidden assignment is a decision
// input. Both tracks meet the old widening rule before the pickup.
for (const side of [-1, 1]) for (const lag of [0, 6]) {
  test(`pickup lane · side ${side} lag ${lag} · identical steps until a block or clearance`, () => {
    const slide = drill(lag, side), flat = drill(lag, side), open = drill(lag, side);
    const mirrored = x => [side * x, -2];
    const decision = 24 + lag;
    for (let tick = 19; tick <= decision + 3; tick++) {
      const x = 1 + .125 * (tick - 19);
      const markers = [[side * 1.6, -.875], [side * .5, -2]];
      const common = { qb: [side, -7], contact: false, rb: mirrored(x), teammates: markers };
      const protection = tick < 24 ? common : { ...common, rb: mirrored(1.5), contact: true };
      const a = slide(tick, { ...protection, isBlocking: true });
      const b = flat(tick, { ...common, teammates: [...markers].reverse(), isBlocking: false });
      const c = open(tick, { ...common, teammates: [] });
      markers[0][0] = NaN;
      assert.equal(a.job, "rush");
      if (tick < decision) assert.deepEqual(a, b);
      if (tick === 21 + lag) {
        assert.equal(a.reason, "possible pickup");
        assert.equal(c.reason, "flat release");
      }
      if (tick === decision) {
        assert.equal(a.reason, "pickup");
        assert.equal(b.observed, 24);
        assert.equal(b.reason, "flat release");
        assert.notDeepEqual(a.target, b.target);
        assert.notDeepEqual(a.pos, b.pos);
        assert.ok(b.velocity[1] < 0);
      }
      if (tick > decision) assert.equal(b.reason, "carry");
    }
  });
}

test("pickup lane · uncertain view needs new evidence and contact clears pending motion", () => {
  for (const teammates of [undefined, null, [[NaN, 0]], Array(1), Array(11).fill([0, 0])]) {
    const read = drill();
    read(1, cue(1));
    read(2, cue(1.125));
    assert.equal(read(3, { ...cue(1.25), teammates }).reason, "unknown");
    assert.equal(read(4, cue(1.375)).job, "rush");
    assert.equal(read(5, cue(1.5)).job, "rush");
    assert.equal(read(6, cue(1.625)).reason, "flat release");
  }
  const read = drill();
  const lane = [[2, -2]];
  for (let t = 1; t <= 4; t++) {
    assert.equal(read(t, { ...cue(1 + .125 * t), teammates: lane }).job, "rush");
  }
  assert.equal(read(5, cue(1.5, true)).reason, "pickup");
  assert.equal(read(6, cue(1.625)).job, "rush");
  assert.equal(read(7, cue(1.75)).job, "rush");
  assert.equal(read(8, cue(1.875)).reason, "flat release");
});

test("pickup lane · a teammate behind or outside contact reach does not veto a release", () => {
  for (const [x, expected] of [[1.24, "flat release"], [1.25, "possible pickup"],
    [2.60, "possible pickup"], [2.61, "flat release"]]) {
    const read = drill();
    read(1, cue(1));
    read(2, cue(1.125));
    assert.equal(read(3, { ...cue(1.25), teammates: [[x, -2]] }).reason, expected);
  }
});
