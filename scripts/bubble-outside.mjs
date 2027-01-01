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

// Estimate the earliest projected contact radius at constant observed velocity.
// A speed-only estimate selects a direction. Only stepPursuit earns actual range.
export function leadPoint(defender, runner, bounds) {
  const [x, y] = runner.pos, [vx, vy] = runner.velocity;
  let point;
  for (let t = 1; t <= 63; t++) {
    const seconds = t * STEP;
    point = [Math.max(bounds.left, Math.min(bounds.right, x + vx * seconds)),
      Math.max(bounds.back, Math.min(bounds.front, y + vy * seconds))];
    if (distance(defender.pos, point) <= 1.34 + defender.speed * seconds) break;
  }
  // Hedge a possible change of direction halfway toward the usual hip.
  const hip = pursuitPoint(defender, runner);
  return point.map((v, i) => (v + hip[i]) / 2);
}

export function outsideReview(play, film, pace, { cut = false, lead = false, trace = false } = {}) {
  if (play.offenseCall !== "tripsRInside" || play.defenseCall !== "overload"
      || ![6, 8, 9].includes(pace) || !film.isRun) throw new RangeError("Expected Overload give drill");
  const { frames, seed, runFitVersion, coverageVersion } = film;
  const { jobs } = runFitPlan(play, { version: runFitVersion, coverageVersion });
  const rb = play.offense.findIndex(p => p.id === "RB");
  const start = frames[fork].offense[rb];
  if (start[1] < 1.12 || distance(start, frames[fork].ball) > .01)
    throw new RangeError("Runner has not visibly cleared the deep release gate");
  const depth = play.defense.find(p => p.id === "FS").y;
  const ticks = Math.ceil((depth - start[1]) / (pace * STEP * (cut ? Math.SQRT1_2 : 1)));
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
    const cornerReady = id !== "RCB" || (player.kind === "man" && player.target === "Z"
      && frames[fork - 1].ball && frames[fork - 1].offense[rb][1] > 0
      && distance(frames[fork - 1].offense[rb], frames[fork - 1].ball) <= .01);
    if (!cornerReady || !released || blocked(frames[fork]) || frames[fork].matches.some(([key]) => key === id)
        || player.path.length || (player.runRole && player.runRole !== "auto"))
      return { ...recorded, excluded: true };
    const roll = seed ? repRoll(seed, player.role + ":" + id + ":speed") : .5;
    const speed = player.speed * (1 + (roll - .5) * .104);
    const limits = pursuitLimits(speed, player.pursuitProfile);
    let state = { pos: mark, velocity: velocity(frames[fork - 1].defense[j], mark) };
    let runner = start, minimum = distance(mark, start), bestPossible = minimum;
    let firstNear = null;
    const steps = [];
    for (let t = 1; t <= ticks && runner[1] < depth; t++) {
      // Fixture only. Same visible prefix through tick 108, then a 45° turn.
      const angle = cut ? Math.min(12, Math.max(0, t - 24)) * Math.PI / 48 : 0;
      const next = angle ? [runner[0] - pace * STEP * Math.sin(angle), runner[1] + pace * STEP * Math.cos(angle)]
        : [start[0], start[1] + pace * STEP * t];
      const aim = lead && id === "RCB" ? leadPoint : pursuitPoint;
      const target = aim({ pos: state.pos, speed }, { pos: next, velocity: velocity(runner, next) }, bounds);
      state = stepPursuit({ ...state, goal: target, limits, bounds, dt: STEP });
      runner = next;
      const range = distance(state.pos, runner);
      if (trace && id === "RCB") steps.push({ tick: fork + t, runner, target, pos: state.pos,
        velocity: state.velocity, speed, range });
      minimum = Math.min(minimum, range);
      if (range <= 1.34) firstNear ??= fork + t;
      // Optimistic lower bound on separation. Even an immediate full-speed
      // turn cannot cover more distance. Never fed to the movement rule.
      bestPossible = Math.min(bestPossible, Math.max(0, distance(mark, runner) - speed * STEP * t));
    }
    return { ...recorded, minimum, bestPossible, firstNear, ...(trace && id === "RCB" ? { steps } : {}) };
  });
}
