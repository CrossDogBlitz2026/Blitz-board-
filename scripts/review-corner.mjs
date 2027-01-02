// Generate a standalone staff exercise without shipping any private setup.
import { readFileSync } from "node:fs";
import { fixture } from "./corner-comparison.mjs";
import { angledOut, longOut } from "./corner-breaks.mjs";
import { cornerWindow, scheduledWindow } from "./corner-window.mjs";
import { techniques } from "./corner-scans.mjs";

const plan = [
  // seed, break, blend, restart delay, lateral speed, isolated scan, left panel
  [0,24,0,30,null,45,"width"],
  [0,24,0,30,-2,72,"cushion"],
  [0,42,0,36,null,70,"cushion"],
  [0,42,0,36,-2,96,"width"],
  [27,30,6,36,0,84,"width"],
  [27,30,6,36,2,84,"cushion"],
  [0,40,0,30,null,68,"width"]
];

export function reviewCases() {
  const drills = new Map();
  return plan.map(([seed,cut,turn,delay,lateral,scan,left]) => {
    if (!drills.has(seed)) drills.set(seed,fixture(2,seed));
    const d = drills.get(seed);
    const restart = lateral===null ? null : cut+delay;
    const samples = restart===null ? longOut(d,cut,turn,Infinity,210)
      : angledOut(d,cut,turn,restart,lateral,210);
    const order = [left,left==="width" ? "cushion" : "width"];
    const tracks = order.map(name => {
      const rows = d.track(samples,techniques[name]);
      const read = cornerWindow(d,samples,rows,scan);
      if (read?.id!=="Z" || !["release","advance"].includes(read.action)) throw new Error("Missing Z read");
      const cadence = ["quick","balanced"].map(response=>{
        const normal = scheduledWindow(d,samples,rows,seed,response);
        if (normal?.id!=="Z" || !["release","advance"].includes(normal.action)) throw new Error("Missing scheduled Z read");
        return { response, tick:normal.tick, action:normal.action };
      });
      return { name, cadence, action:read.action, cue:read.evidence.cueTick,
        corner:rows.slice(0,181).map(r=>r.pos) };
    });
    return { seed,cut,turn,restart,lateral,scan,tracks,z:samples.slice(0,181).map(s=>s.z) };
  });
}

export function reviewPage() {
  const page = readFileSync(new URL("./corner-review.html",import.meta.url),"utf8");
  const data = JSON.stringify(reviewCases(),(_,v)=> typeof v==="number" ? +v.toFixed(4) : v);
  return page.replace("/*REPS*/",()=>data);
}

if (import.meta.main) process.stdout.write(reviewPage());
