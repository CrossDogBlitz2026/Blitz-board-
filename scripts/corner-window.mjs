import { qbObservations } from "../dist/qb-observations.js";
import { buildReadPlan, choosePass } from "../dist/quarterback.js";
import { strictPlan } from "../dist/strict-progression.js";
import { repRoll } from "../dist/rep-stats.js";
import { OFFENSIVE_CALLS, STEP } from "../dist/simulation.js";

const ids = ["LE","NT","DT","RE","WILL","MIKE","NCB","LCB","RCB","FS","SS"];
const call = { type: "pass", group: "quick" };
const play = { offenseCall: "stick", protection: "five", down: 1, toGo: 10, goal: 70, ownGoal: -30, qbResponse: "balanced" };

// Isolate one permitted read on either hash. Other defenders are
// stationary away from the lane. Each probe is a fresh first scan.
export function cornerWindow(drill, samples, rows, tick) {
  return firstRead(drill,samples,rows,tick);
}

// Retain the isolated launch and Z-only ordering. Borrow only the stock
// Stick readiness, response and seeded scan mechanics, never a stock result.
export function scheduledWindow(drill, samples, rows, seed, response) {
  if (!["quick","balanced"].includes(response) || samples.length<211 || rows.length<109)
    throw new RangeError("Scheduled scans need a supported response and full drill horizon");
  return firstRead(drill,samples,rows,108,{seed,response});
}

function firstRead(drill,samples,rows,tick,schedule) {
  const origin = [drill.play.offense.find(p => p.id === "C").x, -5];
  const order = ["Z"];

  const ring = qbObservations(ids, 6, order);
  const z = { player:{ id:"Z", label:"Z" } };
  const off = new Map([["Z",z]]);
  const snapped = new Map([["Z", time => samples[Math.min(samples.length-1,Math.round(time/STEP))].z]]);
  const defense = ids.map((id,i) => ({ player:{id}, pos:[-22,i] }));
  const corner = defense.find(d => d.player.id === "RCB");
  const setup = { ...play, qbResponse:schedule?.response ?? play.qbResponse };
  const roll = key => schedule?.seed ? repRoll(schedule.seed,key) : .5;
  const variation = key => roll(key)-.5;
  const concept = schedule ? OFFENSIVE_CALLS.stick : call;
  if (schedule) Object.assign(z.player,{ kind:"route",path:[samples.at(-1).z] });
  const plan = schedule ? buildReadPlan(setup,concept,off,order,variation) : { order,ready:tick*STEP };
  const strict = strictPlan(setup,concept,plan,STEP);
  let decision;
  const context = { qbPlan:{strict}, off, snapped, variation, roll:schedule ? roll : ()=>0, events:[],
    quarterback:{pos:origin}, play:setup, onQBDecision:d => { decision = d; } };
  for (let t = 0; t <= tick; t++) {
    corner.pos = rows[t].pos;
    z.pos = samples[t].z;
    ring.capture(t,defense,off,snapped);
    if (schedule ? t===0 : t!==tick) continue;
    const pocket = ring.pocket(t,origin,setup.qbResponse);
    strict.evidence = { ...pocket,tick:t };
    context.qbView = () => ring.delivered(t);
    choosePass(context,null,t*STEP,pocket);
    if (decision) return decision;
  }
}
