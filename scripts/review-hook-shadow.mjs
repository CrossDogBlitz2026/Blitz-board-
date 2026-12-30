// Reproduce the bounded, post-film comparison without changing simulation.
import { hookShadow } from "./hook-shadow.mjs";
import { createPlay, simulate, zonePoint } from "../dist/simulation.js";
import { fitLandmark, runFitPlan } from "../dist/run-fits.js";
import { applyHash } from "../dist/situation.js";

function review(hash, seed, call) {
  const play = createPlay(call, "cover3");
  applyHash(play, hash, "hs");
  const { frames } = simulate(play, { seed });
  const index = play.defense.findIndex(p => p.id === "MIKE");
  const mike = play.defense[index];
  const job = runFitPlan(play).jobs.get(mike.id);
  const keys = frame => Object.fromEntries(play.offense.map((p, i) => [p.id.toLowerCase(), frame.offense[i]]));
  const read = hookShadow(mike, { role: job.role, fit: fitLandmark(job), hook: zonePoint(mike) }, keys(frames[0]), 6);
  const changes = [];
  for (let tick = 1; tick <= 90; tick++) {
    const frame = frames[tick];
    const blocked = frame.blocks.some(pair => pair[1] === index);
    const intent = read(tick, { ...keys(frame), ball: frame.ball }, blocked);
    if (changes.at(-1)?.job !== intent.job) changes.push(intent);
  }
  const first = job => changes.find(d => d.job === job)?.tick ?? "";
  return [hash, seed, call, first("drop"), first("fit"), changes.map(d => d.tick + " " + d.job).join(" / ")];
}

console.log("HS hash,Seed,Offense,First drop intent (tick),First fit intent (tick),Intent changes through tick 90 (shadow only)");
for (const hash of ["left", "right"]) {
  for (let seed = 0; seed < 32; seed++) {
    for (const call of ["mesh", "boot", "rbDraw", "qbDraw", "counter", "counterRight"]) console.log(review(hash, seed, call).join(","));
  }
}
