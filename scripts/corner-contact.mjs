// Post-film comparison only. Recorded blocks describe actual execution in
// the stock film. They cannot tell us who would block a different trajectory.
import { readFileSync } from "node:fs";
import { importPractice, setupPracticeRep } from "../dist/practice.js";
import { FIELD, gameSituation } from "../dist/situation.js";
import { simulate, STEP } from "../dist/simulation.js";
import { cornerRelease } from "./bubble-release.mjs";

export function contactReview(play,film,{ hold=false }={}) {
  const frames = film.frames;
  if (!frames?.length || frames.length>1321) throw new RangeError("Expected full film");
  const [center,z,qb,rb] = ["C","Z","QB","RB"].map(id=>play.offense.findIndex(p=>p.id===id));
  const index = play.defense.findIndex(p=>p.id==="RCB");
  if ([center,z,qb,rb,index].includes(-1)) return null;
  const player = play.defense[index];
  const { goal,ownGoal } = gameSituation(play);
  const bounds = { ...FIELD, front:goal+9.9, back:ownGoal-9.9 };
  const read = cornerRelease(player,play.offense[center].x,bounds,{patient:true,hold,traceAttention:true});
  if (!read) return null;
  const changes = [], attention = [];
  let watch=null, release=null, free=null;
  for (const [tick,frame] of frames.entries()) {
    const pos = frame.defense[index];
    const from = frames[Math.max(0,tick-1)].defense[index];
    const markers = { z:frame.offense[z], qb:frame.offense[qb], rb:frame.offense[rb], ball:frame.ball };
    const intent = read(tick,markers,{pos:from,speed:player.speed});
    if (intent.attention==="watch" || intent.job==="pursue") watch ??= tick;
    // Log transitions separately so they cannot split or extend a block.
    if (intent.attention!==attention.at(-1)?.state) {
      attention.push({tick, observed:intent.observed, state:intent.attention});
    }
    // Join contact after the decision. Missing contact evidence is unknown.
    const links = frame.blocks?.filter(([,d])=>d===index);
    const blockers = links?.map(([o])=>play.offense[o]?.id);
    const contact = !blockers || blockers.includes(undefined) ? "unknown"
      : blockers.length ? blockers.sort().join("+") : "clear";
    const previous = changes.at(-1);
    if (intent.job===previous?.job && contact===previous.contact) continue;
    const event = { tick, observed:intent.observed, job:intent.job, contact,
      pos:[...pos], speed:Math.hypot(pos[0]-from[0],pos[1]-from[1])/STEP };
    changes.push(event);
    if (intent.job==="pursue") {
      release ??= tick;
      if (contact==="clear") free ??= tick;
    }
  }
  return { attention, watch, release, free, changes, lastTick:frames.length-1 };
}

if (import.meta.main) {
  const name = process.argv.includes("--reset") ? "corner-reset-review" : "corner-contact-review";
  const file = new URL(`../docs/examples/${name}.json`,import.meta.url);
  const script = importPractice(JSON.parse(readFileSync(file)));
  console.table(script.reps.map(rep=>{
    const play = setupPracticeRep(script,rep);
    const {attention,watch,release,free,changes,lastTick} = contactReview(play,simulate(play,rep.replay));
    return {rep:rep.title,watch,release,free,lastTick,
      attention:attention.map(e=>e.tick+" "+e.state).join(" → "),
      transitions:changes.map(e=>e.tick+" "+e.contact+" / "+e.job).join(" → ")};
  }));
}
