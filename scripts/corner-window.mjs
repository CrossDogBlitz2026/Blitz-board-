import { qbObservations } from "../dist/qb-observations.js";
import { choosePass } from "../dist/quarterback.js";
import { strictPlan } from "../dist/strict-progression.js";
import { STEP } from "../dist/simulation.js";

const ids = ["LE","NT","DT","RE","WILL","MIKE","NCB","LCB","RCB","FS","SS"];
const call = { type: "pass", group: "quick" };
const play = { offenseCall: "stick", protection: "five", down: 1, toGo: 10, goal: 70, ownGoal: -30, qbResponse: "balanced" };

// Isolate one permitted read on either hash. Other defenders are
// stationary away from the lane. Each probe is a fresh first scan.
export function cornerWindow(drill, samples, rows, tick) {
  const origin = [drill.play.offense.find(p => p.id === "C").x, -5];
  const order = ["Z"];
  const strict = strictPlan(play, call, { order, ready:tick*STEP }, STEP);
  const ring = qbObservations(ids, 6, order);
  const z = { player:{ id:"Z", label:"Z" } };
  const off = new Map([["Z",z]]);
  const snapped = new Map([["Z", time => samples[Math.min(samples.length-1,Math.round(time/STEP))].z]]);
  const defense = ids.map((id,i) => ({ player:{id}, pos:[-22,i] }));
  const corner = defense.find(d => d.player.id === "RCB");
  for (let t = 0; t <= tick; t++) {
    corner.pos = rows[t].pos;
    z.pos = samples[t].z;
    ring.capture(t,defense,off,snapped);
  }
  const pocket = ring.pocket(tick,origin,"balanced");
  strict.evidence = { ...pocket,tick };
  let decision;
  choosePass({ qbPlan:{strict}, off, snapped, variation:()=>0, roll:()=>0, events:[],
    quarterback:{pos:origin}, play:{...play}, qbView:()=>ring.delivered(tick),
    onQBDecision:d => { decision = d; } }, null, tick*STEP, pocket);
  return decision;
}
