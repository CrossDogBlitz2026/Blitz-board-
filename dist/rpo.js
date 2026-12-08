import { finishRead, rpoBubbleWindow } from "./quarterback.js?rev=62";
import { PLAY_VERSION, RPO_KEEP_PLAY_VERSION, RPO_PLAY_VERSION } from "./situation.js?rev=62";

export const RPO_PULL_TIME = .12;

export function rpoEnabled(call, version = PLAY_VERSION) {
  return Boolean(call.rpo && version >= (call.run?.read ? RPO_KEEP_PLAY_VERSION : RPO_PLAY_VERSION));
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
  const { key, side, tackleX } = rpoApex(play, call, readID);
  const defender = defense.find(athlete => athlete.player.id === key?.id);
  return { key: defender, start: defender && [...defender.pos], side, tackleX, target: call.rpo.target, review: null };
}

export function fitsDuringMesh(athlete, context) {
  const { player } = athlete;
  if (player.runRole && player.runRole !== "auto") return true;
  if (player.kind === "blitz" || player.role === "front") return true;
  if (player.kind === "man") return player.target === "RB";
  const role = context.runFits?.jobs.get(player.id)?.role;
  return player.role === "linebacker" && (role === "gap" || role === "cutback");
}

export function observeRpo(context, defense, time) {
  const { rpo, read, exchange, events, label, play } = context;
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
  const atEdge = key && (key.pos[0] - tackleX) * side <= 1.1;
  const filled = key && (inside >= .65 && downhill >= .55 || atEdge && downhill >= 1.35);
  const window = filled && (!edge || squeezed) ? rpoBubbleWindow(context, defense, time) : null;
  const open = window && window.separation >= 2.15 && window.lane <= .38 && window.expected >= .48;
  const pull = Boolean(open && (play.down !== 4 || window.canConvert));
  const name = key ? label(key.player) : "Apex";
  const answer = pull ? "the bubble opened" : open ? "the bubble projected short of the sticks"
    : window ? "coverage closed the bubble" : "the bubble was unavailable behind the line";
  const cue = edge && !squeezed ? edgeCue
    : !key ? "No trips-side apex to read" : !filled ? name + " stayed out of the fit"
    : name + " stepped into the fit. " + answer[0].toUpperCase() + answer.slice(1);
  const decision = pull ? "pull" : squeezed ? "keep" : "give";
  rpo.review = { decision, key: key?.player.id, target, time, cue, inside, downhill,
    ...(edge ? { edge: edge.player.id } : {}) };
  if (pull) context.isRun = false;
  else finishRead(context, defense, time, cue);
  const focus = edge && !squeezed ? edge : key || edge;
  const action = pull ? "pull to throw" : squeezed ? "keep by QB" : "give to RB";
  events.push({ time, text: "RPO " + action + " · " + cue + ".",
    ...(focus ? { fit: { id: focus.player.id, point: [...focus.pos] } } : {}) });
  return decision;
}
