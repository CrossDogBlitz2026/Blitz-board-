import { COUNTER_BLOCKING_VERSION, DELAYED_RUN_FIT_BLOCKING_VERSION } from "./situation.js?rev=70";

const pullJobs = {
  power: { LG: "wrap" },
  counter: { RG: "kick", RT: "wrap" },
  trap: { LG: "kick" },
  pinPull: { LG: "kick", C: "wrap" },
  qbPower: { LG: "wrap", RB: "lead" },
  toss: { RT: "reach", Y: "lead" },
  splitZone: { Y: "sift" },
  buckSweep: { RG: "kick", LG: "wrap" },
  counterRight: { LG: "kick", LT: "wrap" },
  powerLeft: { RG: "wrap" },
  wham: { H: "sift" },
  qbCounter: { RG: "kick", RT: "wrap" },
  pistolLead: { H: "lead" }
};

const depthAtTurn = { kick: -.36, wrap: .08, lead: .08, reach: .08, sift: -.3 };
const turnNames = { kick: "kick-out landmark", wrap: "wrap turn", lead: "lead lane", reach: "edge", sift: "backside seal" };
export const RUN_BLOCK_TYPES = {
  auto: { name: "From call or path" },
  standard: { name: "Standard block" },
  kick: { name: "Kick-out" },
  wrap: { name: "Wrap pull" },
  lead: { name: "Lead insert" },
  reach: { name: "Reach" },
  sift: { name: "Sift across" }
};
const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

export function runBlockJob(call, player) {
  const { path, x, y } = player;
  if (player.kind !== "block" || path.length < 2) return null;
  if (player.runBlock === "standard") return null;
  if (Object.hasOwn(depthAtTurn, player.runBlock)) return player.runBlock;
  const end = path.at(-1);
  const width = Math.abs(end[0] - x);
  if (width < 2.7 || end[1] < -1.35) return null;
  const preset = pullJobs[call]?.[player.id];
  if (preset === "reach" || preset === "lead") return preset;
  if (player.role !== "line" && preset !== "sift") return null;
  const crossesBehind = path.some(([px, py]) => py < -.88 && y - py >= .45 &&
    (Math.abs(px - x) >= 1.05 || py <= -1.65));
  return crossesBehind ? preset || "wrap" : null;
}

function track(start, points) {
  let length = 0;
  const segments = points.map((end, index) => {
    const from = index ? points[index - 1] : start;
    const size = distance(end, from);
    const leg = { from, end, offset: length, size, index };
    length += size;
    return leg;
  });
  return { segments, length };
}

function along(leg, share) {
  return [leg.from[0] + (leg.end[0] - leg.from[0]) * share, leg.from[1] + (leg.end[1] - leg.from[1]) * share];
}

function crossing(plan, depth, minIndex = 0) {
  const leg = plan.segments.find(part => part.index >= minIndex && part.from[1] < depth && part.end[1] >= depth);
  if (!leg) return null;
  const share = (depth - leg.from[1]) / (leg.end[1] - leg.from[1]);
  return { part: leg.index, distance: leg.offset + leg.size * share, point: along(leg, share) };
}

export function leadBlockSpeed(blocker, time) {
  const type = blocker.runLead.type;
  const speed = blocker.speed * (type === "lead" || type === "sift" ? 1.01 : 1.73);
  return speed * (.67 + .33 * clamp(time / .21, 0, 1));
}

function createLead(blocker, type) {
  const route = track(blocker.pos, blocker.player.path);
  const last = route.segments.at(-1);
  const rise = Math.min(depthAtTurn[type], last.end[1] - .10);
  const lastBack = route.segments.findLastIndex(leg => leg.from[1] < -.80);
  const turn = crossing(route, rise, Math.max(0, lastBack)) ||
    { part: last.index, distance: last.offset + last.size * .85, point: along(last, .85) };
  return { blocker, route, type, turn, progress: 0, readyAt: null };
}

export function startRunAction(context, blockers, runnerRoute) {
  const { play, carrier, exchange, read } = context;
  const leads = blockers.flatMap(blocker => {
    const type = runBlockJob(play.offenseCall, blocker.player);
    if (!type) return [];
    const lead = createLead(blocker, type);
    blocker.runLead = lead;
    return [lead];
  });
  if (!leads.length) return null;
  const runnerTrack = track(carrier.pos, runnerRoute.points);
  const gate = crossing(runnerTrack, .04);
  const nearby = leads.filter(lead => lead.type !== "sift" && gate && Math.abs(lead.turn.point[0] - gate.point[0]) <= 4.25);
  const pace = Boolean(nearby.length && !read && play.runTempo !== "direct");
  const counter = context.blockingVersion >= COUNTER_BLOCKING_VERSION && context.run?.counter && carrier.player.id === "RB"
    && nearby.some(lead => lead.type === "kick") && nearby.some(lead => lead.type === "wrap");
  const deadline = Math.max(exchange.end + .74, ...nearby.map(lead => lead.turn.distance / leadBlockSpeed(lead.blocker, 1) + .65));
  return { leads, nearby, gate, runner: carrier, track: runnerTrack, pace, counter, deadline, wait: runnerRoute.wait,
    checkDelayedContact: context.blockingVersion >= DELAYED_RUN_FIT_BLOCKING_VERSION,
    topSpeed: runnerRoute.speed, progress: 0, speed: 0, slowedAt: null, releasedAt: null, gateTime: null, tookOff: false };
}

function leadEta(lead, time) {
  const remaining = Math.max(0, lead.turn.distance - lead.progress);
  const block = lead.blocker.opponent?.blocked;
  const delay = block ? Math.max(0, block.until - time) : 0;
  return (remaining / leadBlockSpeed(lead.blocker, time)) + delay;
}

export function runTrackPoint(action, runner, time, step) {
  if (!action?.pace || action.tookOff || action.runner !== runner) return null;
  if (time <= action.wait) return runner.pos;
  const remaining = action.gate.distance - action.progress;
  const unready = action.nearby.filter(lead => lead.readyAt === null);
  const holding = unready.length && time < action.deadline && !action.releasedAt;
  const top = action.topSpeed * clamp((time - action.wait) / .22, .18, 1);
  let speed = top;
  if (holding && remaining <= 8.0) {
    const wait = Math.max(.18, ...unready.map(lead => leadEta(lead, time))) + .17;
    speed = Math.min(top, Math.max(1.05, (remaining - .48) / wait));
    if (speed < top - 1.05) action.slowedAt ??= time;
  }
  action.speed = Math.min(speed, action.speed + step * 23);
  const limit = holding ? Math.max(0, action.gate.distance - .48) : action.track.length;
  action.progress = Math.min(limit, action.progress + action.speed * step);
  const leg = action.track.segments.find(part => part.offset + part.size > action.progress);
  return leg ? along(leg, (action.progress - leg.offset) / leg.size) : action.track.segments.at(-1).end;
}

export function updateLeadBlock(lead) {
  const { blocker, route } = lead;
  const leg = route.segments[blocker.next];
  const [x, y] = blocker.pos;
  if (!leg) lead.progress = route.length;
  else if (leg.size > .001) {
    const share = ((x - leg.from[0]) * (leg.end[0] - leg.from[0]) + (y - leg.from[1]) * (leg.end[1] - leg.from[1])) / (leg.size * leg.size);
    lead.progress = Math.max(lead.progress, leg.offset + leg.size * clamp(share, 0, 1));
  }
}

export function isAtTurn(lead, buffer = .24) {
  return lead.progress >= lead.turn.distance - buffer;
}

export function stepRunAction(action, time, note, exchange, situation) {
  const { runner, leads, nearby } = action;
  for (const lead of leads) {
    updateLeadBlock(lead);
    if (lead.readyAt !== null) continue;
    const { blocker, type } = lead;
    const counterPull = action.counter && (type === "kick" || type === "wrap");
    const opponent = blocker.opponent?.player;
    // Keep checking the turn if a delayed rush knocks the lead off his track and then sheds.
    if (action.checkDelayedContact && opponent?.kind === "blitz" && opponent.delay > 0) lead.delayedContact = true;
    const checkPosition = counterPull || lead.delayedContact;
    // Projected path progress can advance even when a puller gets pushed sideways.
    const gap = checkPosition ? distance(blocker.pos, lead.turn.point) : 0;
    const met = blocker.opponent && isAtTurn(lead, 2.55) && blocker.pos[1] >= -1.47 && gap <= 1.10;
    const arrived = isAtTurn(lead) && gap <= .65;
    if (!met && !arrived) {
      if (checkPosition && blocker.opponent && !lead.loggedStall) {
        lead.loggedStall = true;
        note(time, blocker.player.label + " was tied up short of the " + turnNames[type] + ".",
          blocker.player, blocker.pos);
      }
      continue;
    }
    lead.readyAt = time;
    const arrival = { kick: "arrived to kick out", wrap: "turned up to lead", lead: "reached the lead lane",
      reach: "reached the edge", sift: "crossed to seal the backside" }[type];
    const engagement = lead.loggedStall ? "reached the lane while engaged" : "engaged a defender at the lane";
    note(time, blocker.player.label + " " + (met ? engagement : arrival) + ".", blocker.player, blocker.pos);
  }
  if (time < exchange.end) return;
  const waiting = nearby.filter(lead => lead.readyAt === null);
  if (action.pace && !action.tookOff && action.releasedAt === null && (!waiting.length || time >= action.deadline)) {
    action.releasedAt = time;
    if (action.slowedAt !== null || waiting.length && (action.counter || waiting.some(lead => lead.delayedContact))) {
      const stalled = action.counter ? " moved on while a puller was still short of the lane." : " took the lane as the lead block stalled.";
      const acceleration = " accelerated behind the lead block" + (nearby.length === 1 ? "." : "s.");
      note(time, runner.player.label + (waiting.length ? stalled : acceleration), runner.player, runner.pos);
    }
  }
  if (!nearby.length || action.gateTime !== null || runner.pos[1] < Math.min(.04, situation.goal)) return;
  action.gateTime = time;
  const names = waiting.map(lead => lead.blocker.player.label).join(" and ");
  const text = action.counter ? " crossed after the pullers reached the lane." : " crossed behind the lead blocks.";
  note(time, runner.player.label + (waiting.length ? " crossed before " + names + " reached the lane." : text), runner.player, runner.pos);
}

export function runActionReview(action) {
  if (!action) return null;
  const { leads, nearby, gateTime, slowedAt } = action;
  const latest = nearby.length && nearby.every(lead => lead.readyAt !== null) ? Math.max(...nearby.map(lead => lead.readyAt)) : null;
  return { leads: leads.map(lead => ({ player: lead.blocker.player.label, type: lead.type, time: lead.readyAt })),
    tracked: nearby.length, readyAt: latest, crossedAt: gateTime, slowedAt, player: action.runner.player.label };
}
