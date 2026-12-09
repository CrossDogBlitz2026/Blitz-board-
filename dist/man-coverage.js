import { defaultDefenderType } from "./defense-personnel.js?rev=26";
import { isTightEnd } from "./snap-contact.js?rev=74";

export function edgeTightEndTarget(player, play) {
  if (player.kind !== "man") return;
  const type = player.defenderType || player.baseDefenderType || defaultDefenderType(play, player);
  if (!["LE", "RE"].includes(player.id) && !["DE", "OLB"].includes(type)) return;
  return play.offense.find(receiver => receiver.id === player.target && receiver.role === "receiver" && isTightEnd(play, receiver));
}

export function inheritedTightEndRush(player, play, target = edgeTightEndTarget(player, play)) {
  const finish = player.path.at(-1);
  if (!target || !finish || player.drawnManSteps === true || finish[1] > -3) return false;
  // Older boards can carry the rush waypoints into man coverage. Look for a path into the pocket.
  const quarterback = play.offense.find(receiver => receiver.id === "QB");
  return quarterback && Math.abs(finish[0] - quarterback.x) < Math.abs(target.x - quarterback.x);
}

// Movements after press, chuck and chip are observed in this ring. One route can
// be shared by multiple man defenders with different recognition delays.
const reaction = player => player.role === "linebacker" ? .19 : .12;

export function startManReads(defense, offense, step) {
  const size = Math.round(.19 / step) + 1;
  const links = [];
  const tracks = new Map();
  for (const defender of defense) {
    const { id, kind, target } = defender.player;
    const athlete = offense.get(target);
    if (kind !== "man" || defender.backKey || !athlete) continue;
    links.push([id, target]);
    if (!tracks.has(target)) tracks.set(target, {
      athlete, positions: Array.from({ length: size }, () => [...athlete.pos])
    });
  }
  return tracks.size ? { size, step, cursor: 0, links, tracks } : null;
}

export function observeManReleases(unit) {
  if (!unit) return;
  unit.cursor = (unit.cursor + 1) % unit.size;
  for (const { athlete, positions } of unit.tracks.values()) {
    const sample = positions[unit.cursor];
    sample[0] = athlete.pos[0];
    sample[1] = athlete.pos[1];
  }
}

export function manLeverage(unit, defender, center) {
  const track = unit?.tracks.get(defender.player.target);
  if (!track) return null;
  const lag = Math.round(reaction(defender.player) / unit.step);
  const sample = (unit.cursor + unit.size - lag) % unit.size;
  const [x, y] = track.athlete.isBlocking ? track.athlete.pos : track.positions[sample];
  const inside = Math.max(-.35, Math.min(.35, (center - x) * .45));
  return [x + inside, y + .65];
}
