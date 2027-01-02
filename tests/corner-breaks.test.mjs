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
