// Team totals summed from NFL.com regular-season passing and rushing tables, 2022–2025.
export const NFL = {
  seasons: [2022, 2023, 2024, 2025],
  passAttempts: 71634, completions: 46259, passYards: 505039, sacks: 5308,
  interceptions: 1615, rushAttempts: 58664, rushYards: 255973
};

export const NFL_RATES = {
  completion: NFL.completions / NFL.passAttempts,
  sack: NFL.sacks / (NFL.passAttempts + NFL.sacks),
  interception: NFL.interceptions / NFL.passAttempts,
  passYards: NFL.passYards / NFL.passAttempts,
  rushYards: NFL.rushYards / NFL.rushAttempts
};

export const QUICK_PRESSURE_TIME = 2.5;

export function dropbackPressure(rep) {
  return !rep.isRun && rep.pressure && (!rep.scramble || rep.pressure.time <= rep.scramble.start) ? rep.pressure : null;
}

export function repRoll(seed, key) {
  let mixed = (seed | 0) ^ 2166136261;
  for (let index = 0; index < key.length; index++) mixed = Math.imul(mixed ^ key.charCodeAt(index), 16777619);
  mixed ^= mixed >>> 16;
  mixed = Math.imul(mixed, 0x7feb352d);
  mixed ^= mixed >>> 15;
  mixed = Math.imul(mixed, 0x846ca68b);
  return ((mixed ^ (mixed >>> 16)) >>> 0) / 4294967296;
}

const clamp = (n, low, high) => Math.max(low, Math.min(high, n));
const logit = p => Math.log(p / (1 - p));

export function expectedCompletion(airDistance, separation, pressure, marginToBoundary) {
  const excessDepth = Math.max(0, airDistance - 11);
  const window = clamp(separation - 1.65, -1.65, 4.25);
  const score = logit(NFL_RATES.completion) + window * .68 - excessDepth * .056
    - (pressure ? .67 : 0) - (marginToBoundary < 1.1 ? .33 : 0);
  return clamp(1 / (1 + Math.exp(-score)), .07, .97);
}

export function summarizeReps(reps) {
  const totals = { reps: reps.length, attempts: 0, complete: 0, sacks: 0, interceptions: 0,
    dropbacks: 0, pressures: 0, free: 0, quickPressures: 0, pressureTime: 0,
    fourDropbacks: 0, fourPressures: 0, blitzDropbacks: 0, blitzPressures: 0, shown: 0, sent: 0, greenDogSnaps: 0,
    hot: 0, releaseTime: 0, expected: 0, targets: 0, targetedCatches: 0,
    passYards: 0, afterCatch: 0, carries: 0, rushYards: 0, stuffed: 0, explosive: 0 };
  for (const rep of reps) {
    const { result, pass, rush } = rep;
    const pressure = dropbackPressure(rep);
    if (!rep.isRun) totals.dropbacks++;
    if (pressure) {
      totals.pressures++;
      totals.pressureTime += pressure.time;
      if (pressure.time <= QUICK_PRESSURE_TIME) totals.quickPressures++;
    }
    if (pressure?.free) totals.free++;
    if (!rep.isRun && rush) {
      totals.shown += rush.shown;
      totals.sent += rush.sent;
      if (rush.added) totals.greenDogSnaps++;
      if (rush.sent <= 4) {
        totals.fourDropbacks++;
        if (pressure) totals.fourPressures++;
      } else {
        totals.blitzDropbacks++;
        if (pressure) totals.blitzPressures++;
      }
    }
    if (result.code === "sack") totals.sacks++;
    if (["complete", "incomplete", "interception", "throwaway"].includes(result.code)) totals.attempts++;
    if (result.code === "complete") {
      totals.complete++;
      totals.passYards += result.yards;
      totals.afterCatch += result.yac;
      if (result.yards >= 20) totals.explosive++;
    }
    if (result.code === "interception") totals.interceptions++;
    if (["run", "scramble"].includes(result.code)) {
      totals.carries++;
      totals.rushYards += result.yards;
      if (result.yards <= 0) totals.stuffed++;
      if (result.yards >= 10) totals.explosive++;
    }
    if (pass) {
      totals.releaseTime += pass.start;
      totals.expected += pass.expected;
      totals.targets++;
      if (pass.hot) totals.hot++;
      if (result.code === "complete") totals.targetedCatches++;
    }
  }
  return totals;
}
