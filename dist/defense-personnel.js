export const DEFENSE_PACKAGES = {
  nickel: { name: "4–2–5 Nickel", note: "Four down linemen, two linebackers and a fifth defensive back." },
  even43: { name: "4–3 Over", note: "Four down linemen, three linebackers and four defensive backs. The Sam replaces the nickel." },
  odd34: { name: "3–4 Odd", note: "Three down linemen, four linebackers and four defensive backs. The rush OLB can be the fourth rusher." }
};

export const DEFENDER_TYPES = {
  DE: { name: "Defensive end", speed: 6.6, anchor: .08 },
  DT: { name: "Defensive tackle", speed: 5.9, anchor: .25 },
  NT: { name: "Nose tackle", speed: 5.8, anchor: .34 },
  OLB: { name: "Outside linebacker", speed: 7.55, anchor: -.02 },
  ILB: { name: "Inside linebacker", speed: 7.5, anchor: .04 },
  S: { name: "Safety", speed: 8.2, anchor: -.27 },
  CB: { name: "Cornerback", speed: 8.45, anchor: -.37 }
};

export const DEFENSE_LINEUP = [
  ["LE", "LE", "Left defensive end", "front", -6.8, 1.75, 6.6, "DE"],
  ["NT", "NT", "Nose tackle", "front", -1.35, 1.55, 5.8, "NT"],
  ["DT", "DT", "Defensive tackle", "front", 3.85, 1.55, 5.9, "DT"],
  ["RE", "RE", "Right defensive end", "front", 6.9, 1.75, 6.6, "DE"],
  ["WILL", "W", "Will linebacker", "linebacker", -4, 4.6, 7.5, "ILB"],
  ["MIKE", "M", "Mike linebacker", "linebacker", 3.1, 4.6, 7.65, "ILB"],
  ["NCB", "N", "Nickel corner", "corner", -11.3, 5, 8.25, "CB"],
  ["LCB", "CB", "Left cornerback", "corner", -21.4, 5.4, 8.45, "CB"],
  ["RCB", "CB", "Right cornerback", "corner", 21.4, 5.4, 8.45, "CB"],
  ["FS", "FS", "Free safety", "safety", -8.9, 14, 8.2, "S"],
  ["SS", "SS", "Strong safety", "safety", 8.9, 13, 8.1, "S"]
];

// Keep the slot IDs stable so saved assignments and film events follow the spot.
const SLOT_OVERRIDES = {
  even43: {
    WILL: ["W", "Will linebacker", "linebacker", "OLB"],
    NCB: ["SAM", "Sam linebacker", "linebacker", "OLB"]
  },
  odd34: {
    DT: ["E", "Rush outside linebacker", "linebacker", "OLB"],
    WILL: ["W", "Will inside linebacker", "linebacker", "ILB"],
    MIKE: ["M", "Mike inside linebacker", "linebacker", "ILB"],
    NCB: ["OLB", "Field outside linebacker", "linebacker", "OLB"]
  }
};

export function defensePackageID(play) {
  return Object.hasOwn(DEFENSE_PACKAGES, play?.defensePackage) ? play.defensePackage : "nickel";
}

function defenseSlot(id, packageID) {
  const [, baseLabel, baseName, baseRole, , , baseSpeed, baseType] = DEFENSE_LINEUP.find(slot => slot[0] === id);
  const alternate = SLOT_OVERRIDES[packageID]?.[id];
  if (!alternate) return { label: baseLabel, name: baseName, role: baseRole, speed: baseSpeed, type: baseType };
  const [label, name, role, type] = alternate;
  return { label, name, role, speed: DEFENDER_TYPES[type].speed, type };
}

export function defaultDefenderType(play, player) {
  return defenseSlot(player.id, defensePackageID(play)).type;
}

export function assignDefender(player, packageID, type = player.defenderType) {
  const slot = defenseSlot(player.id, packageID);
  const override = Object.hasOwn(DEFENDER_TYPES, type) ? type : undefined;
  const result = { ...player, label: slot.label, name: slot.name, role: slot.role, speed: override ? DEFENDER_TYPES[override].speed : slot.speed };
  if (override) result.defenderType = override;
  else delete result.defenderType;
  if (packageID !== "nickel") result.baseDefenderType = slot.type;
  else delete result.baseDefenderType;
  return result;
}

export function setDefensePackage(play, key) {
  play.defensePackage = Object.hasOwn(DEFENSE_PACKAGES, key) ? key : "nickel";
  if (play.defensePackage === "odd34" && !["tite", "oddUnder"].includes(play.runFront)
      || play.defensePackage !== "odd34" && ["odd", "oddUnder"].includes(play.runFront)) delete play.runFront;
  play.defense = play.defense.map(player => assignDefender(player, play.defensePackage));
}

export function defenderName(player) {
  const shortName = player.baseDefenderType && player.id === "NCB"
    ? (player.label === "SAM" ? "Sam" : "Field OLB")
    : ({ WILL: "Will", MIKE: "Mike", LCB: "Left CB", RCB: "Right CB", LE: "Left end", RE: "Right end",
      NCB: "Nickel" })[player.id] || (player.id === "DT" && player.label === "E" ? "Rush OLB" : player.label);
  return player.defenderType ? shortName + " (" + player.defenderType + ")" : shortName;
}
