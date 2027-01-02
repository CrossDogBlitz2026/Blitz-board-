import test from "node:test";
import assert from "node:assert/strict";
import { fixture } from "../scripts/corner-comparison.mjs";
import { breakSamples, separation } from "../scripts/corner-breaks.mjs";
import { FIELD } from "../dist/situation.js";

for (const i of [2, 6]) for (const seed of [0, 27]) {
  const drill = fixture(i, seed);
  const label = `rep ${i+1} seed ${seed}`;
  const go = breakSamples(drill, "go");
  const vertical = drill.track(go, { patient: true });
  for (const route of ["stop", "slant", "out"]) {
    test(`${label} · ${route} after matched vertical stem`, () => {
      const samples = breakSamples(drill, route);
      const original = drill.track(samples);
      const patient = drill.track(samples, { patient: true });
      assert.deepEqual(samples.slice(0, 31), go.slice(0, 31));
      assert.notDeepEqual(samples[31], go[31]);
      assert.deepEqual(patient.slice(0, 38), vertical.slice(0, 38));
      assert.equal(patient[38].observed, 31);
      assert.notDeepEqual(patient[38].target, vertical[38].target);
      assert.ok(patient.every(r => r.job === "Z"));
      assert.ok(samples.every(s => s.z[0] <= FIELD.right - .5));
      for (const t of [48, 60, 66]) {
        const gap = separation(patient[t], samples[t]);
        const baseline = separation(original[t], samples[t]);
        assert.ok(route === "slant" ? gap < baseline : gap > baseline);
      }
      if (route === "out") assert.ok(separation(patient[48], samples[48]) > 3.4);
      if (route === "stop") assert.ok(separation(patient[60], samples[60]) > 2.2);
    });
  }
}

const patient = { patient: true };
const trial = { ...patient, closeBreaks: true };
for (const i of [2, 6]) for (const seed of [0, 27]) {
  const drill = fixture(i, seed);
  const label = `rep ${i+1} seed ${seed}`;
  for (const route of ["stop", "out"]) {
    test(`${label} · close ${route} after delivery and recover on a restart`, () => {
      const samples = breakSamples(drill, route);
      const base = drill.track(samples, patient), next = drill.track(samples, trial);
      assert.deepEqual(next.slice(0, 38), base.slice(0, 38));
      assert.notDeepEqual(next[38].target, base[38].target);
      for (const t of [48, 60, 84])
        assert.ok(separation(next[t], samples[t]) < separation(base[t], samples[t]));
      // Characterize the temporary cost when the sideline ends the out early.
      const delta = separation(next[66], samples[66]) - separation(base[66], samples[66]);
      assert.equal(delta > 0, route === "out" && i === 6);
      assert.ok(next.every(r => r.job === "Z" && r.target[0] <= FIELD.right));
      for (const restart of [40, 50, 60]) {
        const up = breakSamples(drill, route, 30, restart);
        const recovery = drill.track(up, trial);
        const change = restart + 8;
        assert.deepEqual(recovery.slice(0, change), next.slice(0, change));
        assert.notDeepEqual(recovery[change].target, next[change].target);
        const cushion = rows => Math.min(...rows.map((r,t) => r.pos[1] - up[t].z[1]));
        if (route === "stop") assert.ok(cushion(recovery) > 0);
        else assert.ok(cushion(recovery) > cushion(drill.track(up, patient)));
      }
    });
  }
  test(`${label} · no change to slant, vertical, give, hold or pull`, () => {
    for (const keys of [breakSamples(drill, "go"), breakSamples(drill, "slant"),
      drill.samples, fixture(i + 1, seed).samples]) {
      for (const hold of [false, true])
        assert.deepEqual(drill.track(keys, { ...trial, hold }), drill.track(keys, { ...patient, hold }));
    }
  });
}
