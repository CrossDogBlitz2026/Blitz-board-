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
