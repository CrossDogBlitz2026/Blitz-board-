import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { simulate, STEP, protectionJob } from "../dist/simulation.js";
import { startManReads, observeManReleases, manLeverage } from "../dist/man-coverage.js";
import { importPractice, serializePractice, setupPracticeRep } from "../dist/practice.js";

const file = new URL("../docs/examples/te-pickup-review.json", import.meta.url);
const script = importPractice(JSON.parse(readFileSync(file, "utf8")));
const tick = time => Math.round(time / STEP);
assert.equal(script.reps.length, 12);
// Import assigns new library IDs. The pinned setups and instructions must survive.
const content = s => s.reps.map(({ id, ...rep }) => rep);
assert.deepEqual(content(importPractice(JSON.parse(serializePractice(script)))), content(script));

function run(index, edge, seed) {
  const rep = script.reps[index];
  const play = setupPracticeRep(script, rep);
  const reads = [];
  const film = simulate(play, { ...rep.replay, seed, onManRead(row) {
    if (row.id === edge) reads[tick(row.time)] = row;
  } });
  const y = play.offense.findIndex(p => p.id === "Y");
  const d = play.defense.findIndex(p => p.id === edge);
  const release = film.events.find(e => e.text === "Y released into the route.");
  return { play, reads, film, defender: play.defense[d], chip: film.events.find(e => e.technique === "chip"),
    release: release && tick(release.time), y: film.frames.map(f => f.offense[y]), edge: film.frames.map(f => f.defense[d]) };
}

// Feed the actual ring a controlled continuation of the contact pose. Both
// players start on their recorded tracks. No new blocking physics is inferred.
function controlled(rep, stay, hiddenBlock) {
  const defender = { player: rep.defender, pos: rep.edge[0] };
  const target = { pos: rep.y[0] };
  const reads = [];
  const unit = startManReads([defender], new Map([["Y", target]]), STEP,
    { onManRead: row => reads.push(row) });
  const center = rep.play.offense.find(p => p.id === "C").x;
  for (let t = 1; t <= 60; t++) {
    target.pos = rep.y[stay ? Math.min(t, rep.release) : t];
    target.isBlocking = hiddenBlock || t < rep.release;
    observeManReleases(unit);
    manLeverage(unit, defender, center);
  }
  return reads;
}

for (const [i, hash, edge, lag] of [[0, "left", "RE", 7], [3, "left", "DT", 11],
  [6, "right", "LE", 7], [9, "right", "NCB", 11]]) for (const seed of [0, 27]) {
  test(`Y ownership · ${hash} ${edge} seed ${seed} · chip duration, delivered movement and stay-in`, () => {
    const [quick, firm, block] = [0, 1, 2].map(offset => run(i + offset, edge, seed));
    const decision = 15 + lag;
    for (const rep of [quick, firm, block]) {
      assert.deepEqual([rep.play.hash, rep.play.hashProfile, rep.play.ballOn, rep.play.down, rep.play.toGo],
        [hash, "hs", 30, 1, 10]);
      assert.equal(rep.film.coverageVersion, 18);
      assert.equal(rep.defender.target, "Y");
      const pass = rep.film.events.find(e => e.text.startsWith("QB released"));
      assert.ok(pass.time > 1);
      for (let t = 1; t < tick(pass.time); t++) {
        assert.ok(rep.film.frames[t].matches.some(([id, receiver]) => id === edge && receiver === "Y"));
        assert.equal(rep.reads[t].target, "Y");
        assert.equal(rep.reads[t].assignment, "man");
        // Blockers step after the capture phase. Chippers and routes move before it.
        const capture = t - lag - (rep === block ? 1 : 0);
        assert.deepEqual(rep.reads[t].position, rep.y[Math.max(0, capture)]);
      }
    }
    assert.equal(protectionJob(block.play, "Y"), "block");
    assert.equal(block.chip, undefined);
    assert.equal(block.release, undefined);
    assert.notDeepEqual(block.y[1], quick.y[1]);
    assert.deepEqual(block.edge.slice(0, 1 + lag), quick.edge.slice(0, 1 + lag));
    assert.notDeepEqual(block.edge[1 + lag], quick.edge[1 + lag]);

    assert.deepEqual([tick(quick.chip.time), quick.release, firm.release], [4, 14, 28]);
    assert.deepEqual(quick.chip, firm.chip);
    assert.deepEqual(quick.film.frames.slice(0, 14), firm.film.frames.slice(0, 14));
    assert.deepEqual(quick.y.slice(0, 15), firm.y.slice(0, 15));
    assert.notDeepEqual(quick.y[15], firm.y[15]);
    assert.deepEqual(quick.reads.slice(1, decision), firm.reads.slice(1, decision));
    assert.deepEqual(quick.edge.slice(0, decision), firm.edge.slice(0, decision));
    assert.equal(tick(quick.reads[decision].observedAt), 15);
    assert.equal(tick(quick.reads[decision].availableAt), decision);
    assert.notDeepEqual(quick.reads[decision].intent, firm.reads[decision].intent);
    assert.notDeepEqual(quick.edge[decision], firm.edge[decision]);

    const moving = controlled(quick, false, false);
    const staying = controlled(quick, true, true);
    assert.deepEqual(staying, controlled(quick, true, false));
    assert.deepEqual(moving, controlled(quick, false, true));
    assert.deepEqual(moving.slice(0, decision - 1), staying.slice(0, decision - 1));
    assert.notDeepEqual(moving[decision - 1].intent, staying[decision - 1].intent);
    assert.deepEqual(moving.map(r => r.intent), quick.reads.slice(1, 61).map(r => r.intent));
    assert.ok(staying.every(r => r.target === "Y" && r.assignment === "man"));
  });
}
