import test from "node:test";
import assert from "node:assert/strict";
import { fixture } from "../scripts/corner-comparison.mjs";
import { outsideReview } from "../scripts/bubble-outside.mjs";
import { cornerRelease } from "../scripts/bubble-release.mjs";
import { FIELD } from "../dist/situation.js";

for (const i of [2, 6]) for (const seed of [0, 27]) {
  const { track, samples, play, film } = fixture(i, seed);
  const label = `rep ${i + 1}, seed ${seed}`;
  const release = seed ? 81 : 82;
  test(label + " · stay on Z through the mesh and through a pull", () => {
    const pull = fixture(i + 1, seed);
    const give = track(samples);
    const keep = pull.track(pull.samples);
    assert.deepEqual(samples.slice(0, 18), pull.samples.slice(0, 18));
    assert.ok(keep.every(r => r.job === "Z"));
    // Actual pull changes Z's track too. Hold it fixed for the matched fake.
    const zChange = samples.findIndex((r, t) => r.z.some((v, j) => v !== pull.samples[t].z[j]));
    assert.ok(zChange > 17 && zChange + 7 < release);
    assert.deepEqual(give.slice(0, zChange + 7), keep.slice(0, zChange + 7));
    const fake = samples.map((r, t) => t < 46 ? r : { ...r, ball: r.qb });
    assert.deepEqual(fake.slice(0, 46), samples.slice(0, 46));
    assert.notDeepEqual(fake[46].ball, samples[46].ball);
    const held = track(fake);
    assert.ok(held.every(r => r.job === "Z"));
    assert.deepEqual(give.slice(0, release), held.slice(0, release));
    assert.notDeepEqual(give[release].target, held[release].target);
    const interrupted = structuredClone(samples);
    interrupted[release - 8].ball = null;
    assert.equal(track(interrupted).find(r => r.job === "pursue").tick, release + 1);
    const j = play.defense.findIndex(p => p.id === "RCB");
    assert.ok(give[84].pos[0] - film.frames[84].defense[j][0] > 4.5);
    assert.ok(Math.hypot(...give[release].velocity.map((v, k) =>
      v - give[release - 1].velocity[k])) < .8);
    assert.equal(give[release].observed, release - 7);
    assert.ok(give.slice(release).every(r => r.releasedAt === release && r.job === "pursue"));
    assert.ok(track(samples, { hold: true }).every(r => r.job === "Z"));
  });
  for (const pace of [6, 8, 9]) test(label + " · from snap at " + pace, () => {
    for (const lead of [false, true]) {
      function compare(cut) {
        const { steps } = outsideReview(play, film, pace, { trace: true, cut }).find(r => r.id === "RCB");
        const keys = samples.concat(steps.map(({ runner }) => ({ ...samples[84], rb: runner, ball: runner })));
        const rows = track(keys, { lead });
        const minimum = Math.min(...steps.map(({ runner, tick }) =>
          Math.hypot(...runner.map((v, k) => v - rows[tick].pos[k]))));
        const reachable = i === 6 && pace === 6 && (!cut || (lead && seed === 27));
        assert.equal(minimum <= 1.34, reachable);
        if (i === 6 && !cut && pace >= 8) assert.ok(minimum > 3.9);
        return rows;
      }
      const straight = compare(false), cut = compare(true);
      assert.deepEqual(straight.slice(0, 116), cut.slice(0, 116));
      assert.notDeepEqual(straight[116].target, cut[116].target);
    }
  });
}

test("release drill rejects incompatible assignments and preserves missing evidence", () => {
  const { play } = fixture(6, 27);
  const player = play.defense.find(p => p.id === "RCB");
  for (const override of [{ target: "H" }, { kind: "zone" }, { runRole: "force" },
    { fixedAlignment: true }, { path: [[3, 4]] }, { pressTechnique: "bail" }])
    assert.equal(cornerRelease({ ...player, ...override }, 0, FIELD), null);
  const read = cornerRelease(player, 0, FIELD);
  const self = { pos: [15, 5], speed: 8 };
  for (let t = 0; t <= 12; t++) {
    const y = t / 10;
    const sample = { z: [12, 4], qb: [0, -5], rb: [1, y], ball: [1, y] };
    const row = read(t, t === 3 ? null : sample, self);
    sample.ball[1] = -4;
    if (t < 9) assert.equal(row.job, "Z");
    else assert.equal(row.releasedAt, 9);
    if (t === 10 || t === 11) assert.equal(row.job, "unknown");
    if (t === 12) assert.equal(row.job, "pursue");
  }
});
