import assert from "node:assert/strict";
import test from "node:test";
import { alignCoverage, coveragePlan } from "../dist/coverage.js";
import { scoutAssignments } from "../dist/scout-card.js";
import { createPlay, makeOffense, simulate } from "../dist/simulation.js";
import { applyHash } from "../dist/situation.js";

const adjustment = film => film.events.find(event => event.text.startsWith("Underneath defenders adjusted after the set"));
const position = (play, id, frame) => frame.defense[play.defense.findIndex(defender => defender.id === id)];
const defender = (play, id) => play.defense.find(player => player.id === id);
const atSnap = (play, film) => ({ ...play, offense: film.motion.offense, defense: film.motion.defense });

for (const [hash, short, wide, outside, name] of [
  ["left", "L", "R", "X", "Left"], ["right", "R", "L", "Z", "Right"]
]) {
  test(`stock Empty keeps spread and bunch distinct on either side (${hash} HS hash)`, () => {
    for (const side of [short, wide]) {
      for (const [call, bunch] of [[`empty${side}FourVerticals`, false], [`emptyBunch${side}Switch`, true]]) {
        const play = createPlay(call, "box");
        const before = coveragePlan(play).read;
        applyHash(play, hash, "hs");
        const after = coveragePlan(play).read;
        assert.equal(after.checks, bunch);
        assert.equal(after.left.length + after.right.length, 5);
        assert.ok(after[after.strong].some(receiver => receiver.id === "RB" && receiver.path.length));
        if (bunch) {
          for (const [i, receiver] of after[after.strong].entries()) {
            const split = before[before.strong][i].x - before.center;
            assert.ok(Math.abs(receiver.x - after.center - split) < .0001);
          }
        }
        assert.deepEqual(play.offense, makeOffense(call, play.personnel, play.formation, hash, "hs"));
      }
    }
  });

  test(`Empty motion swaps the Box check and lets the nickel close at his speed (${hash} HS hash)`, () => {
    const play = createPlay(`emptyBunch${wide}Switch`, "box");
    applyHash(play, hash, "hs");
    const initial = coveragePlan(play).read;
    assert.ok(initial.checks && initial.strong !== hash);
    play.motion = { player: "RB", spot: hash + "Numbers", style: "set", response: "adjust" };
    const film = simulate(play, { seed: 27 });
    const snap = atSnap(play, film);
    const read = coveragePlan(snap).read;
    assert.equal(film.coverage.check, `${name} bunch · Box check`);
    assert.deepEqual(read[hash].map(player => player.id), [outside, "H", "RB"]);
    assert.equal(read.left.length + read.right.length, 5);
    assert.equal(adjustment(film)?.time, -1);

    const old = simulate(play, { ...film.replay, coverageVersion: 7 });
    const [start] = position(play, "NCB", film.motion.frame(-1));
    assert.deepEqual(film.motion.frame(-1), old.motion.frame(-1));
    const [nickel] = position(play, "NCB", film.frames[0]);
    const [midway] = position(play, "NCB", film.motion.frame(-.5));
    const target = alignCoverage(snap).find(player => player.id === "NCB").x;
    assert.equal(position(play, "NCB", old.frames[0])[0], start);
    assert.ok(Math.abs(nickel - target) < Math.abs(start - target));
    assert.ok(Math.abs(nickel - target) > 8, "one second should leave this long shift short of the landmark");
    assert.ok(Math.abs(nickel - start) <= defender(play, "NCB").speed + .0001);
    assert.ok(Math.abs(midway - (start + nickel) / 2) < .0001);
    assert.deepEqual(film.motion.frame(0).defense, film.frames[0].defense);
    assert.deepEqual(scoutAssignments(play, film.replay).snap.defense, snap.defense);
    assert.deepEqual(scoutAssignments(play, old.replay).snap.defense, old.motion.defense);
  });

  test(`hold and live motion skip the full Box reset (${hash} HS hash)`, () => {
    const play = createPlay(`emptyBunch${wide}Switch`, "box");
    applyHash(play, hash, "hs");
    for (const [style, response] of [["set", "hold"], ["jet", "adjust"]]) {
      play.motion = { player: "RB", spot: hash + "Numbers", style, response };
      const film = simulate(play);
      const old = simulate(play, { ...film.replay, coverageVersion: 7 });
      assert.equal(film.coverage.check, `${name} bunch · Box check`);
      assert.equal(adjustment(film), undefined);
      assert.deepEqual(film.frames[0].defense, old.frames[0].defense);
      if (response === "hold") {
        assert.deepEqual(film.motion.frame(-film.motion.duration).defense, film.frames[0].defense);
      }
    }
  });

  test(`set motion honors fixed and drawn zone alignments (${hash} HS hash)`, () => {
    const play = createPlay(`empty${wide}FourVerticals`, "box");
    applyHash(play, hash, "hs");
    const mike = defender(play, "MIKE");
    const nickel = defender(play, "NCB");
    mike.fixedAlignment = true;
    nickel.path = [[nickel.x + (hash === "left" ? -2 : 2), 7]];
    play.motion = { player: "RB", spot: hash + "Numbers", style: "set", response: "adjust" };
    const film = simulate(play);
    assert.equal(adjustment(film)?.time, -1);
    assert.deepEqual(position(play, "MIKE", film.frames[0]), [mike.x, mike.y]);
    assert.deepEqual(defender(atSnap(play, film), "NCB"), nickel);
    const old = simulate(play, { ...film.replay, coverageVersion: 7 });
    assert.notEqual(position(play, "MIKE", old.frames[0])[0], mike.x);
  });

  test(`Trips Special resets toward Quarters when set motion removes 3×1 (${hash} HS hash)`, () => {
    const play = createPlay(`trips${short}Sail`, "stubbie");
    applyHash(play, hash, "hs");
    assert.ok(coveragePlan(play).read.checks);
    play.motion = { player: "Y", spot: (hash === "left" ? "right" : "left") + "Numbers", style: "set", response: "adjust" };
    const film = simulate(play);
    assert.equal(film.coverage.check, "3×1 absent · Quarters rules");
    assert.equal(adjustment(film)?.time, -1);
    assert.deepEqual(film.motion.frame(0).defense, film.frames[0].defense);
  });
}
