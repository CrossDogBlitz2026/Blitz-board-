// Offline only. Compare the same safety from rest under two possession rules.
// Only delivered coordinates can steer him. Current RB position grades the step.
import { bubblePostShadow } from "./bubble-post-shadow.mjs";
import { pursuitLimits, stepPursuit } from "../dist/pursuit-motion.js";
import { FIELD, gameSituation } from "../dist/situation.js";
import { repRoll } from "../dist/rep-stats.js";
import { STEP } from "../dist/simulation.js";

const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const lane = FIELD.right / 3;
const nearBack = r => r && distance(r.rb, r.qb) >= 1.5 && distance(r.rb, r.ball) <= .25;

export function supportTrack(play, seed, samples, early = false) {
  const fs = play.defense.find(p => p.id === "FS");
  const read = bubblePostShadow(fs);
  if (!read) return null;
  const roll = seed ? repRoll(seed, fs.role + ":" + fs.id + ":speed") : .5;
  const limits = pursuitLimits(fs.speed * (1 + (roll - .5) * .104), fs.pursuitProfile);
  const { goal, ownGoal } = gameSituation(play);
  const bounds = { ...FIELD, back: ownGoal - 9.9, front: goal + 9.9 };
  let state = { pos: [fs.x, fs.y], velocity: [0, 0], speed: 0 };
  return samples.map((sample, tick) => {
    const intent = read(tick, sample);
    const now = samples[tick - 6], prior = samples[tick - 7];
    // Change only the release test, keeping the same cap and movement rules.
    const shortcut = early && nearBack(now) && nearBack(prior) && now.rb[1] > prior.rb[1];
    const support = shortcut || intent.reason === "deep support behind back";
    const target = shortcut ? [Math.max(-lane, Math.min(lane, now.rb[0])), fs.y] : intent.goal;
    if (tick) state = stepPursuit({ ...state, limits, goal: target, dt: STEP, bounds });
    const [x, y] = state.pos;
    return { tick, support, target, pos: state.pos, velocity: state.velocity, speed: state.speed,
      limit: limits.speed, miss: distance(state.pos, target), width: Math.abs(x - sample.rb[0]),
      cushion: y - sample.rb[1] };
  });
}
