import test from "node:test";
import assert from "node:assert/strict";
import { fixture, compareCorner } from "../scripts/corner-comparison.mjs";

for (const i of [2, 6]) for (const seed of [0, 27]) {
  const { samples, track, play } = fixture(i, seed);
  const label = `rep ${i+1} seed ${seed}`;
  const player = play.defense.find(p => p.id === "RCB");
  const cushion = (rows, keys) => Math.min(...rows.map((r,t) => r.pos[1] - keys[t].z[1]));
  test(label + " · keep cushion through delivered vertical release", () => {
    const go = samples.map(({ qb }, t) => ({ qb, ball: qb, z: [samples[0].z[0], -.35 + 8*t/60] }));
    const old = track(go), trial = track(go, { patient:true });
    assert.ok(cushion(old, go) < -2);
    assert.ok(cushion(trial, go) > 0);
    for (const row of trial.slice(0, 8)) assert.deepEqual(row.pos, [player.x, player.y]);
    assert.ok(trial.every(r => r.job === "Z"));
  });
  test(label + " · preserve inside leverage through a stop and late vertical", () => {
    const stop = samples.map(r => ({ ...r, ball:r.qb }));
    const up = stop.map((r,t) => ({ ...r, z:[r.z[0], r.z[1]+Math.max(0,t-40)*8/60] }));
    const hold = track(stop, { patient:true }), trial = track(up, { patient:true });
    assert.deepEqual(hold.slice(0,48), trial.slice(0,48));
    assert.notDeepEqual(hold[48].target, trial[48].target);
    assert.ok(trial.every((r,t) => r.pos[0] < up[t].z[0]));
    assert.ok(cushion(trial, up) > cushion(track(up), up));
    // Deliberate price of preserving cushion against the restart.
    assert.ok(Math.abs(hold[70].pos[1] - stop[70].z[1] - 2) < 1e-6);
  });
  test(label + " · do not buy run support by releasing Z on a fake", () => {
    const fake = samples.map((r,t) => t < 46 ? r : { ...r, ball:r.qb });
    const a = track(samples, { patient:true }), b = track(fake, { patient:true });
    const release = seed ? 81 : 82;
    assert.deepEqual(a.slice(0, release), b.slice(0, release));
    assert.equal(a[release].releasedAt, release);
    assert.ok(b.every(r => r.job === "Z"));
    assert.ok(track(samples, {patient:true, hold:true}).every(r => r.job === "Z"));
  });
  test(label + " · compare straight and cutback reach with the same delivery lag", () => {
    const drill = fixture(i, seed);
    for (const pace of [6,8,9]) for (const cut of [false,true]) {
      const old = compareCorner(drill, pace, cut)[0];
      const trial = compareCorner(drill, pace, cut, {patient:true})[0];
      assert.ok(trial.closest < old.closest);
      assert.equal(trial.closest <= 1.34, i === 6 && pace === 6);
    }
  });
}
