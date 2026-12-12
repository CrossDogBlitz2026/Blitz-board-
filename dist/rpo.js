import { finishRead, rpoBubbleWindow, rpoGlanceWindow, rpoWindowOpen } from "./quarterback.js?rev=83";
import { GLANCE_RPO_PLAY_VERSION, PLAY_VERSION, RPO_KEEP_PLAY_VERSION, RPO_PLAY_VERSION } from "./situation.js?rev=83";

export const RPO_PULL_TIME = .12;

export function rpoEnabled(call, version = PLAY_VERSION) {
  if (call.rpo?.route === "glance") return version >= GLANCE_RPO_PLAY_VERSION;
  return Boolean(call.rpo && version >= (call.run?.read ? RPO_KEEP_PLAY_VERSION : RPO_PLAY_VERSION));
}

export function rpoRead(play, call, readID) {
  if (call.rpo.route !== "glance") return rpoApex(play, call, readID);
  const side = -Math.sign(call.run.shift);
  const center = play.offense.find(player => player.id === "C").x;
  const tackleX = play.offense.find(player => player.id === (side < 0 ? "LT" : "RT")).x;
  const candidates = play.defense.filter(player => player.role === "linebacker" && player.y >= 2.5 && player.y <= 8
    && (player.x - center) * side > 0 && (player.x - tackleX) * side <= 3);
  const score = player => Math.abs(player.x - tackleX) + Math.abs(player.y - 4.5);
  const key = candidates.reduce((best, player) => !best || score(player) < score(best) ? player : best, null);
  return { key, side, tackleX };
}

export function rpoApex(play, call, readID) {
  const receiver = play.offense.find(player => player.id === call.rpo.target);
  const center = play.offense.find(player => player.id === "C").x;
  const side = call.run?.read ? (call.run.read === "LE" ? -1 : 1) : receiver.x < center ? -1 : 1;
  const tackle = play.offense.find(player => player.id === (side < 0 ? "LT" : "RT"));
  if (readID && (receiver.x - tackle.x) * side <= 0) return { key: null, side, tackleX: tackle.x };
  const apex = tackle.x + (receiver.x - tackle.x) * .46;
  const candidates = play.defense.filter(player => player.id !== readID && player.role !== "front"
    && player.y >= .6 && player.y <= 9.4
    && (player.x - tackle.x) * side >= -1.25 && (player.x - receiver.x) * side <= 1.75);
  const score = player => Math.abs(player.x - apex) + Math.abs(player.y - 4) * .48;
  const key = candidates.reduce((best, player) => !best || score(player) < score(best) ? player : best, null);
  return { key, side, tackleX: tackle.x };
}

export function startRpo(play, defense, call, readID) {
  const { key, side, tackleX } = rpoRead(play, call, readID);
  const defender = defense.find(athlete => athlete.player.id === key?.id);
  return { key: defender, start: defender && [...defender.pos], side, tackleX,
    target: call.rpo.target, route: call.rpo.route || "bubble", review: null };
}

export function fitsDuringMesh(athlete, context) {
  const { player } = athlete;
  if (player.runRole && player.runRole !== "auto") return true;
  if (player.kind === "blitz" || player.role === "front") return true;
  if (player.kind === "man") return player.target === "RB";
  if (context.rpo.route === "glance" && player.kind === "zone"
      && (player.path.length || player.zoneTechnique === "drop" || athlete.matched)) return false;
  const role = context.runFits?.jobs.get(player.id)?.role;
  return player.role === "linebacker" && (role === "gap" || role === "cutback");
}

function glanceRead(context, defense, time, downhill) {
  const { key, side, tackleX, target, downfield } = context.rpo;
  if (!key) return { pull: false, cue: "No backside linebacker to read" };
  const name = context.label(key.player);
  const inBox = (key.pos[0] - tackleX) * side <= 1.1;
  if (!inBox || downhill < 1) {
    return { pull: false, cue: name + (downhill < -.5 ? " gained depth in coverage" : " stayed out of the fit") };
  }
  const fit = name + " fit downhill. ";
  if (downfield) return { pull: false, cue: fit + downfield + " was already downfield" };
  const window = rpoGlanceWindow(context, defense, time);
  if (!window) return { pull: false, cue: fit + "No inside break was available downfield" };
  if (window.closedBy) {
    const help = window.closedBy;
    return { pull: false, cue: fit + context.label(help) + " closed the glance to " + target, links: [[help.id, target]] };
  }
  if (!rpoWindowOpen(window)) return { pull: false, cue: fit + "The glance was too tight" };
  if (context.play.down === 4 && !window.canConvert) return { pull: false, cue: fit + "The glance projected short of the sticks" };
  return { pull: true, cue: fit + "The glance opened behind him" };
}

export function observeRpo(context, defense, time) {
  const { rpo, read, exchange, events, label } = context;
  if (!rpo || rpo.review || time < exchange.end) return;
  const { key, start, side, tackleX, target } = rpo;
  const edge = read?.defender;
  const squeezed = edge && (edge.player.x - edge.pos[0]) * side >= .55
    && edge.player.y - edge.pos[1] >= .40 && (edge.pos[0] - tackleX) * side <= .65;
  const edgeCue = edge && label(edge.player) + (squeezed ? " closed on the back" : " stayed off the dive");
  if (edge) {
    read.decided = true;
    if (squeezed) events.push({ time, text: "RPO edge read · " + edgeCue + ".",
      fit: { id: edge.player.id, point: [...edge.pos] } });
  }
  const inside = key ? (start[0] - key.pos[0]) * side : 0;
  const downhill = key ? start[1] - key.pos[1] : 0;
  const { pull, cue, links } = rpo.route === "glance" ? glanceRead(context, defense, time, downhill)
    : bubbleRead(context, defense, time, inside, downhill, edgeCue, squeezed);
  const decision = pull ? "pull" : squeezed ? "keep" : "give";
  rpo.review = { decision, key: key?.player.id, target, time, cue, inside, downhill,
    ...(edge ? { edge: edge.player.id } : {}) };
  if (pull) context.isRun = false;
  else finishRead(context, defense, time, cue);
  const focus = edge && !squeezed ? edge : key || edge;
  const action = pull ? "pull to throw" : squeezed ? "keep by QB" : "give to RB";
  events.push({ time, text: "RPO " + action + " · " + cue + ".", ...(links ? { links } : {}),
    ...(focus ? { fit: { id: focus.player.id, point: [...focus.pos] } } : {}) });
  return decision;
}

function bubbleRead(context, defense, time, inside, downhill, edgeCue, squeezed) {
  const { rpo: { key, side, tackleX }, play, label } = context;
  const edge = context.read?.defender;
  const atEdge = key && (key.pos[0] - tackleX) * side <= 1.1;
  const filled = key && (inside >= .65 && downhill >= .55 || atEdge && downhill >= 1.35);
  const window = filled && (!edge || squeezed) ? rpoBubbleWindow(context, defense, time) : null;
  const open = rpoWindowOpen(window);
  const pull = open && (play.down !== 4 || window.canConvert);
  const name = key ? label(key.player) : "Apex";
  const answer = pull ? "the bubble opened" : open ? "the bubble projected short of the sticks"
    : window ? "coverage closed the bubble" : "the bubble was unavailable behind the line";
  const cue = edge && !squeezed ? edgeCue
    : !key ? "No trips-side apex to read" : !filled ? name + " stayed out of the fit"
    : name + " stepped into the fit. " + answer[0].toUpperCase() + answer.slice(1);
  return { pull, cue };
}
