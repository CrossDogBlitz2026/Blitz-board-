import assert from "node:assert/strict";
import test from "node:test";
import { scoutAssignments } from "../dist/scout-card.js";
import { createPlay, simulate, STEP } from "../dist/simulation.js";
import { applyHash } from "../dist/situation.js";

const player = (play, team, id) => play[team].find(athlete => athlete.id === id);
const at = (play, frame, team, id) => frame[team][play[team].findIndex(athlete => athlete.id === id)];
const match = (frame, defender, receiver) => frame.matches.some(([d, r]) => d === defender && r === receiver);

for (const [hash, side] of [["left", "R"], ["right", "L"]]) {
  function setup(call, concept = "empty" + side + "FourVerticals") {
    const play = createPlay(concept, call);
    applyHash(play, hash, "hs");
    return play;
  }

  test(`Cover 0 aligns stock man defenders to the five Empty releases (${hash} HS hash)`, () => {
    for (const call of ["zero", "nickelZeroInstall", "under34Zero", "bearZero"]) {
      const play = setup(call);
      const film = simulate(play, { seed: 27 });
      const old = simulate(play, { ...film.replay, coverageVersion: 10 });
      const snap = film.frames[0];
      const center = at(play, snap, "offense", "C")[0];
      const gaps = old.frames[0].matches.map(([id, key]) =>
        Math.abs(at(play, old.frames[0], "defense", id)[0] - at(play, old.frames[0], "offense", key)[0]));
      assert.ok(Math.max(...gaps) > 10, call);
      assert.deepEqual(snap.matches, old.frames[0].matches);
      assert.equal(snap.matches.length, 5);
      assert.equal(new Set(snap.matches.map(([, id]) => id)).size, 5);
      assert.equal(film.rushers, 6);
      for (const [id, key] of snap.matches) {
        const [dx, dy] = at(play, snap, "defense", id);
        const [rx] = at(play, snap, "offense", key);
        assert.ok(Math.abs(dx - rx) <= .651 && (dx - rx) * (center - rx) >= 0, call + " " + id);
        assert.equal(dy, at(play, old.frames[0], "defense", id)[1]);
      }
      const beforeThrow = film.frames.slice(0, Math.ceil((film.pass?.start ?? film.duration) / STEP));
      assert.ok(beforeThrow.length >= 35);
      assert.ok(beforeThrow.every(frame => !frame.zones?.length && snap.matches.every(([d, r]) => match(frame, d, r))));
      assert.deepEqual(scoutAssignments(play, film.replay).snap.defense.map(athlete => [athlete.x, athlete.y]), snap.defense);
      assert.deepEqual(scoutAssignments(play, old.replay).snap.defense.map(athlete => [athlete.x, athlete.y]), old.frames[0].defense);
    }
  });

  test(`Cover 0 preserves a fixed spot, a drawn path and an explicit press call (${hash} HS hash)`, () => {
    const play = setup("zero");
    const fixed = player(play, "defense", "NCB");
    const drawn = player(play, "defense", "SS");
    Object.assign(fixed, { fixedAlignment: true, y: 6.4 });
    drawn.path = [[drawn.x, drawn.y + 2.2]];
    player(play, "defense", "FS").pressTechnique = "jam";
    const film = simulate(play, { seed: 27 });
    const snap = film.frames[0];
    assert.deepEqual(at(play, snap, "defense", fixed.id), [fixed.x, fixed.y]);
    assert.deepEqual(at(play, snap, "defense", drawn.id), [drawn.x, drawn.y]);
    const [rx] = at(play, snap, "offense", "RB");
    const [dx, dy] = at(play, snap, "defense", "FS");
    assert.ok(Math.abs(dx - rx) <= .34 && dy <= 1.72);
    assert.ok(match(snap, "FS", "RB"));

    const trips = setup("zero", "trips" + side + "Verts");
    const current = simulate(trips, { seed: 27 });
    const old = simulate(trips, { ...current.replay, coverageVersion: 10 });
    assert.ok(match(current.frames[0], "FS", "RB"));
    assert.deepEqual(at(trips, current.frames[0], "defense", "FS"), at(trips, old.frames[0], "defense", "FS"));
  });

  test(`Cover 1 still has a post safety over the seam (${hash} HS hash)`, () => {
    const play = setup("cover1");
    const film = simulate(play, { seed: 27 });
    const old = simulate(play, { ...film.replay, coverageVersion: 10 });
    const cap = film.frames.find(frame => frame.zones?.some(([id, key, technique]) => id === "FS" && key === "Y" && technique === "cap"));
    assert.ok(cap);
    assert.ok(at(play, cap, "defense", "FS")[1] > at(play, cap, "offense", "Y")[1]);
    assert.ok(!film.frames.some(frame => frame.matches.some(([id]) => id === "FS")));
    assert.deepEqual(film.frames, old.frames);
    assert.deepEqual(film.events, old.events);
  });

  test(`3–4 Cover 0 keeps man leverage through the front reset after motion (${hash} HS hash)`, () => {
    const play = setup("under34Zero");
    play.motion = { player: "RB", spot: hash + "Numbers", style: "set", response: "adjust" };
    const film = simulate(play, { seed: 27 });
    const old = simulate(play, { ...film.replay, coverageVersion: 10 });
    const snap = film.frames[0];
    const [rx] = at(play, snap, "offense", "RB");
    assert.ok(film.motion.calls.some(event => event.text.includes("front reset")));
    assert.ok(match(snap, "WILL", "RB"));
    assert.deepEqual(at(play, snap, "defense", "WILL"), at(play, film.motion.frame(-1), "defense", "WILL"));
    assert.ok(Math.abs(at(play, snap, "defense", "WILL")[0] - rx) < 2.1);
    assert.ok(Math.abs(at(play, old.frames[0], "defense", "WILL")[0] - rx) > 10);
    const lastMotion = film.motion.frame(0).defense;
    for (const [index, [x, y]] of snap.defense.entries()) {
      assert.ok(Math.hypot(x - lastMotion[index][0], y - lastMotion[index][1]) < 1e-8);
    }
    assert.deepEqual(scoutAssignments(play, film.replay).snap.defense.map(athlete => [athlete.x, athlete.y]), snap.defense);

    play.motion.response = "hold";
    const held = simulate(play, { seed: 27 });
    assert.ok(match(held.frames[0], "WILL", "RB"));
    assert.deepEqual(at(play, held.frames[0], "defense", "WILL"),
      at(play, held.motion.frame(-held.motion.duration), "defense", "WILL"));
  });
}
