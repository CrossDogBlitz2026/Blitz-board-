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
