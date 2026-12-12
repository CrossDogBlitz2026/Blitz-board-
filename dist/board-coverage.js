import { zoneAnchor } from "./defense-book.js?rev=76";

const zoneLabels = {
  flatLeft: "Flat", flatRight: "Flat",
  hookLeft: "Hook", hook: "Hook", hookRight: "Hook",
  curlLeft: "Curl", curlRight: "Curl",
  thirdLeft: "Third", deep: "Post", thirdRight: "Third",
  halfLeft: "Half", halfRight: "Half",
  quarterLO: "Quarter", quarterLI: "Quarter", quarterRI: "Quarter", quarterRO: "Quarter"
};

function visible(defender, { side, paths, selected }) {
  return paths === "all" || side === "defense" && (paths === "team" || paths === "selected" && defender === selected);
}

export function coverageLandmarks(defense, jobs, display) {
  const landmarks = new Map();
  for (const player of defense) {
    if (player.kind !== "zone" || !visible(player.id, display)) continue;
    const zone = jobs?.get(player.id)?.zone || player.zone;
    const point = zoneAnchor(player, zone);
    const active = display.side === "defense" && player.id === display.selected;
    const key = point.join(",");
    const label = player.path.length ? "Drop" : zoneLabels[zone] || "Drop";
    if (!landmarks.has(key) || active) landmarks.set(key, { point, label, active });
  }
  return [...landmarks.values()];
}

export function coverageMatchups(setup, frame, display) {
  const links = frame ? frame.matches || [] : setup.defense
    .filter(player => player.kind === "man" && setup.offense.some(receiver => receiver.id === player.target))
    .map(player => [player.id, player.target]);
  return links.filter(([defender]) => visible(defender, display));
}

// Film draws links under the players. Put a selected close matchup beyond both markers.
export function closeMatchupTag(view, from, to, radius, defender, receiver, markers) {
  if (Math.hypot(from[0] - to[0], from[1] - to[1]) > radius * 2 + 3) return null;
  const middle = (from[0] + to[0]) / 2;
  if (middle < 0 || middle > view.width || Math.min(from[1], to[1]) > view.height || Math.max(from[1], to[1]) < 0) return null;
  const x = Math.max(29, Math.min(view.width - 29, middle));
  const above = Math.min(from[1], to[1]) - radius - 14;
  const below = Math.max(from[1], to[1]) + radius + 14;
  const step = 2 * radius + 9;
  const choices = [above, above - step, below, below + step].filter(y => y >= 9 && y <= view.height - 9);
  if (!choices.length) return null;
  const y = choices.find(y => !markers.some(([px, py]) => Math.abs(px - x) < radius + 29 && Math.abs(py - y) < radius + 9))
    ?? choices[0];
  return { x, y, label: defender + " → " + receiver };
}
