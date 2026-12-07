import { finishRead, rpoBubbleWindow } from "./quarterback.js?rev=49";

export const RPO_PULL_TIME = .12;

export function rpoApex(play, target) {
  const receiver = play.offense.find(player => player.id === target);
  const center = play.offense.find(player => player.id === "C").x;
  const side = receiver.x < center ? -1 : 1;
  const tackle = play.offense.find(player => player.id === (side < 0 ? "LT" : "RT"));
  const apex = tackle.x + (receiver.x - tackle.x) * .46;
  const candidates = play.defense.filter(player => player.role !== "front"
    && player.y >= .6 && player.y <= 9.4
    && (player.x - tackle.x) * side >= -1.25 && (player.x - receiver.x) * side <= 1.75);
  const score = player => Math.abs(player.x - apex) + Math.abs(player.y - 4) * .48;
  const key = candidates.reduce((best, player) => !best || score(player) < score(best) ? player : best, null);
  return { key, side, tackleX: tackle.x };
}

export function startRpo(play, defense, target) {
  const { key, side, tackleX } = rpoApex(play, target);
  const defender = defense.find(athlete => athlete.player.id === key?.id);
  return { key: defender, start: defender && [...defender.pos], side, tackleX, target, review: null };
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
  const { rpo, exchange, events, label, play } = context;
  if (!rpo || rpo.review || time < exchange.end) return;
  const { key, start, side, tackleX, target } = rpo;
  const inside = key ? (start[0] - key.pos[0]) * side : 0;
  const downhill = key ? start[1] - key.pos[1] : 0;
  const atEdge = key && (key.pos[0] - tackleX) * side <= 1.1;
  const filled = key && (inside >= .65 && downhill >= .55 || atEdge && downhill >= 1.35);
  const window = filled ? rpoBubbleWindow(context, defense, time) : null;
  const open = window && window.separation >= 2.15 && window.lane <= .38 && window.expected >= .48;
  const pull = Boolean(open && (play.down !== 4 || window.canConvert));
  const name = key ? label(key.player) : "Apex";
  const answer = pull ? "the bubble opened" : open ? "the bubble projected short of the sticks"
    : window ? "coverage closed the bubble" : "the bubble was unavailable behind the line";
  const cue = !key ? "No trips-side apex to read" : !filled ? name + " stayed out of the fit"
    : name + " stepped into the fit. " + answer[0].toUpperCase() + answer.slice(1);
  rpo.review = { decision: pull ? "pull" : "give", key: key?.player.id, target, time, cue, inside, downhill };
  if (pull) context.isRun = false;
  else finishRead(context, defense, time, cue);
  events.push({ time, text: "RPO " + (pull ? "pull to throw" : "give to RB") + " · " + cue + ".",
    ...(key ? { fit: { id: key.player.id, point: [...key.pos] } } : {}) });
}
