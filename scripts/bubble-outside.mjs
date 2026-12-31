// Matched give controls only. Branch off recorded tick 84 into an unobstructed
// lane. Later film blocks are evidence for the original play only.
import { pursuitPoint, runFitPlan } from "../dist/run-fits.js";
import { stepPursuit, pursuitLimits } from "../dist/pursuit-motion.js";
import { FIELD, gameSituation } from "../dist/situation.js";
import { repRoll } from "../dist/rep-stats.js";
import { STEP } from "../dist/simulation.js";

const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const velocity = (a, b) => b.map((x, j) => (x - a[j]) / STEP);
const fork = 84;

export function outsideReview(play, film, pace) {
  if (play.offenseCall !== "tripsRInside" || play.defenseCall !== "overload"
      || ![6, 8, 9].includes(pace) || !film.isRun) throw new RangeError("Expected Overload give drill");
  const { frames, seed, runFitVersion, coverageVersion } = film;
  const { jobs } = runFitPlan(play, { version: runFitVersion, coverageVersion });
  const rb = play.offense.findIndex(p => p.id === "RB");
  const start = frames[fork].offense[rb];
  if (start[1] < 1.12 || distance(start, frames[fork].ball) > .01)
    throw new RangeError("Runner has not visibly cleared the deep release gate");
  const depth = play.defense.find(p => p.id === "FS").y;
  const ticks = Math.ceil((depth - start[1]) / (pace * STEP));
  const { goal, ownGoal } = gameSituation(play);
  const bounds = { ...FIELD, back: ownGoal - 9.9, front: goal + 9.9 };
  const candidates = [...jobs.values()].filter(job => job.side === 1 && job.id !== "FS"
    && ["force", "alley", "deep"].includes(job.role));
  return candidates.map(({ id, role, gap }) => {
    const j = play.defense.findIndex(p => p.id === id);
    const player = play.defense[j];
    const mark = frames[fork].defense[j];
    const blocked = frame => frame.blocks.find(([, defender]) => defender === j);
    const first = frames.findIndex((frame, t) => t >= fork && blocked(frame));
    const recorded = { id, role, gap, blockTick: first,
      blocker: first < 0 ? null : play.offense[blocked(frames[first])[0]].id,
      closest: Math.min(...frames.slice(fork).map(r => distance(r.defense[j], r.offense[rb]))) };
    const released = role === "deep" || film.runFit.notes.some(note => note.fit?.id === id
      && note.time <= fork * STEP && note.text.includes("leaves force to pursue"));
    if (!released || blocked(frames[fork]) || frames[fork].matches.some(([key]) => key === id)
        || player.path.length || (player.runRole && player.runRole !== "auto"))
      return { ...recorded, excluded: true };
    const roll = seed ? repRoll(seed, player.role + ":" + id + ":speed") : .5;
    const speed = player.speed * (1 + (roll - .5) * .104);
    const limits = pursuitLimits(speed, player.pursuitProfile);
    let state = { pos: mark, velocity: velocity(frames[fork - 1].defense[j], mark) };
    let runner = start, minimum = distance(mark, start), bestPossible = minimum;
    let firstNear = null;
    for (let t = 1; t <= ticks; t++) {
      const next = [start[0], start[1] + pace * STEP * t];
      const target = pursuitPoint({ pos: state.pos, speed }, { pos: next, velocity: velocity(runner, next) });
      state = stepPursuit({ ...state, goal: target, limits, bounds, dt: STEP });
      runner = next;
      const range = distance(state.pos, runner);
      minimum = Math.min(minimum, range);
      if (range <= 1.34) firstNear ??= fork + t;
      // Optimistic lower bound on separation. Even an immediate full-speed
      // turn cannot cover more distance. Never fed to the movement rule.
      bestPossible = Math.min(bestPossible, Math.max(0, distance(mark, runner) - speed * STEP * t));
    }
    return { ...recorded, minimum, bestPossible, firstNear };
  });
}
