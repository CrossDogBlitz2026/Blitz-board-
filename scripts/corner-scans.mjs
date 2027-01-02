// Offline one-read probes. Each tick starts a fresh strict decision.
// Do not count these as consecutive throws or independent game samples.
import { fixture } from "./corner-comparison.mjs";
import { angledOut, longOut, separation } from "./corner-breaks.mjs";
import { cornerWindow } from "./corner-window.mjs";

const base = { patient:true, closeBreaks:true, boundary:true, recover:true, angle:true };
const cushion = { ...base, brake:true, cushion:true };
export const techniques = { base, cushion, width:{ ...base, brake:true, trackWidth:true } };
export const grids = {
  original:{ seeds:[0,27], breaks:[24,30,36,42], turns:[0,6], delays:[30,36,48] },
  additional:{ seeds:[3,9,17,42,73,99], breaks:[27,33,39], turns:[3,9], delays:[27,39,45] }
};

export function* outTrials(grid, rep=2) {
  for (const seed of grid.seeds) {
    const drill = fixture(rep,seed);
    for (const cut of grid.breaks) for (const turn of grid.turns) {
      const out = longOut(drill,cut,turn,Infinity,210);
      const bends = grid.delays.map(delay => angledOut(drill,cut,turn,cut+delay,-2));
      const trials = {};
      for (const [name,options] of Object.entries(techniques)) {
        const rows = drill.track(out,options);
        const scans = [];
        // Start after the strict no-pressure floor, even for the earliest cut.
        for (let tick=cut+6; tick<=cut+60; tick++) {
          const read = cornerWindow(drill,out,rows,tick);
          if (!["release","advance"].includes(read?.action) || read.id!=="Z"
              || read.evidence?.cueTick!==tick-6) throw new Error("Missing delivered Z scan");
          scans.push(read.action);
        }
        const metrics = bends.map((samples,index) => {
          const restart = cut+grid.delays[index];
          const track = drill.track(samples,options);
          let low = Infinity, outside = 0;
          for (let t=restart; t<track.length; t++) {
            low = Math.min(low,track[t].pos[1]-samples[t].z[1]);
            if (track[t].pos[0]>samples[t].z[0]) outside++;
          }
          return { gap:separation(rows[restart],out[restart]), low, outside,
            behind:track.at(-1).pos[1]<samples.at(-1).z[1] };
        });
        trials[name] = { scans,metrics };
      }
      yield { seed,cut,turn,trials };
    }
  }
}

export function summarize(cases,name) {
  let added=0, removed=0, releases=0;
  const metrics = [];
  for (const {trials} of cases) {
    const current = trials[name];
    metrics.push(...current.metrics);
    current.scans.forEach((action,j) => {
      if (action==="release") releases++;
      if (action!==trials.base.scans[j]) {
        if (action==="release") added++;
        else removed++;
      }
    });
  }
  return { releases, added, removed, behind:metrics.filter(m=>m.behind).length,
    meanGap:metrics.reduce((n,m)=>n+m.gap,0)/metrics.length,
    worstDepth:Math.min(...metrics.map(m=>m.low)),
    longestOutside:Math.max(...metrics.map(m=>m.outside)) };
}

if (import.meta.main) {
  for (const [label,grid] of Object.entries(grids)) {
    const cases = [...outTrials(grid)];
    console.log(label, cases.length, "outs,", cases.length*55, "first scans per technique");
    console.table(Object.keys(techniques).map(name=>({ name,...summarize(cases,name) })));
  }
}
