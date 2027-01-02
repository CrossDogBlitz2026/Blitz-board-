import { readFileSync } from "node:fs";
import { importPractice, setupPracticeRep } from "../dist/practice.js";
import { simulate, STEP } from "../dist/simulation.js";
import { FIELD, gameSituation } from "../dist/situation.js";
import { repRoll } from "../dist/rep-stats.js";
import { pursuitLimits, stepPursuit } from "../dist/pursuit-motion.js";
import { outsideReview, leadPoint } from "./bubble-outside.mjs";
import { cornerRelease } from "./bubble-release.mjs";

const script = importPractice(JSON.parse(readFileSync(new URL("../docs/examples/bubble-first-step.json", import.meta.url))));
export function fixture(i, seed) {
  const rep = script.reps[i], play = setupPracticeRep(script, rep);
  const film = simulate(play, { ...rep.replay, seed });
  const samples = film.frames.slice(0, 85).map(frame => {
    const get = id => frame.offense[play.offense.findIndex(p => p.id === id)];
    return { z: get("Z"), qb: get("QB"), rb: get("RB"), ball: frame.ball };
  });
  const player = play.defense.find(p => p.id === "RCB");
  const center = play.offense.find(p => p.id === "C").x;
  const { goal, ownGoal } = gameSituation(play);
  const bounds = { ...FIELD, front: goal + 9.9, back: ownGoal - 9.9 };
  const speed = player.speed * (1 + (seed ? repRoll(seed, "corner:RCB:speed") - .5 : 0) * .104);
  const limits = pursuitLimits(speed);
  function track(keys, options) {
    const read = cornerRelease(player, center, bounds, options);
    let state = { pos: [player.x, player.y], velocity: [0, 0] };
    return keys.map((sample, tick) => {
      const row = read(tick, sample, { pos: state.pos, speed });
      if (tick) state = stepPursuit({ ...state, limits, dt: STEP, bounds, goal: row.target });
      return { ...row, pos: state.pos, velocity: state.velocity };
    });
  }
  return { track, samples, play, film, bounds, speed, limits };
}


// Start independent trials at tick 84. Historical film factors are controls
// only. A valid from-snap trial always inherits both components of its state.
export function compareCorner(drill, pace, cut = false, options = {}) {
  const { samples, play, film, track, speed, limits, bounds } = drill;
  const { steps } = outsideReview(play, film, pace, { trace: true, cut }).find(r => r.id === "RCB");
  const j = play.defense.findIndex(p => p.id === "RCB");
  const pos = film.frames[84].defense[j];
  const velocity = pos.map((v, k) => (v - film.frames[83].defense[j][k]) / STEP);
  const prefix = track(samples, { ...options, lead: true });
  const snap = prefix.at(-1);
  if (snap.job !== "pursue") throw new Error("Corner still responsible for Z");
  const runners = samples.map(s => s.rb).concat(steps.map(s => s.runner));
  const results = [];
  for (const fromSnap of [true, false]) for (const momentum of [true, false]) for (const lag of [7, 0]) {
    let state = { pos: fromSnap ? snap.pos : pos, velocity: momentum ? snap.velocity : velocity };
    let closest = Infinity;
    for (const { tick, runner } of steps) {
      const seen = tick - lag;
      const velocity = runners[seen].map((v, k) => (v - runners[seen - 1][k]) * 60);
      const estimate = runners[seen].map((v, k) => v + velocity[k] * lag / 60);
      const goal = leadPoint({ pos: state.pos, speed }, { pos: estimate, velocity }, bounds);
      state = stepPursuit({ ...state, limits, bounds, dt: STEP, goal });
      closest = Math.min(closest, Math.hypot(...runner.map((v, k) => v - state.pos[k])));
    }
    results.push({ fromSnap, momentum, lag, closest });
  }
  return results;
}
