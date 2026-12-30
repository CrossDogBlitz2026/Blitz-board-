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
      if (tick >= 100 && tick <= 113) {
        const actors = [...offense, ...defense].map(a =>
          [a.player.id, ...a.pos, ...(a.velocity || []), a.blocked?.blocker.player.id]);
        drill.reads.push({ tick, actors, ball: [...ball], rushing: dogs[0].greenDog,
          protecting: carrier.isBlocking });
      }
    `);
    before("const profile = experiment?.actors.get(defender);", `
      if (tick >= 100 && tick <= 113 && defender === dogs[0]) {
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
