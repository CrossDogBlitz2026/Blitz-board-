import { buildDefenseInstalls } from "./formation-defense.js?rev=76";

export const ZONES = {
  flatLeft: { name: "Left flat", point: [-18.5, 4] },
  flatRight: { name: "Right flat", point: [18.5, 4] },
  hookLeft: { name: "Left hook", point: [-8, 8] },
  hook: { name: "Middle hook", point: [0, 7.5] },
  hookRight: { name: "Right hook", point: [8, 8] },
  curlLeft: { name: "Left curl", point: [-14, 10] },
  curlRight: { name: "Right curl", point: [14, 10] },
  thirdLeft: { name: "Deep left third", point: [-17, 19] },
  deep: { name: "Deep middle", point: [0, 21] },
  thirdRight: { name: "Deep right third", point: [17, 19] },
  halfLeft: { name: "Deep left half", point: [-11, 21] },
  halfRight: { name: "Deep right half", point: [11, 21] },
  quarterLO: { name: "Left outside quarter", point: [-20, 18.5] },
  quarterLI: { name: "Left inside quarter", point: [-6.8, 18.5] },
  quarterRI: { name: "Right inside quarter", point: [6.8, 18.5] },
  quarterRO: { name: "Right outside quarter", point: [20, 18.5] }
};

export const ZONE_TECHNIQUES = {
  drop: { name: "Landmark drop", note: "Settle at the drawn spot or zone landmark. Break when the ball is thrown." },
  hardFlat: { name: "Hard flat", note: "Drive the first short outside release. Stay underneath the throw." },
  cloud: { name: "Cloud flat", note: "Protect the short outside throw and sink under No. 1 when the flat is clear. A deep defender plays over the top." },
  curlFlat: { name: "Curl to flat", note: "Sink under the curl first. Widen when a receiver threatens the flat." },
  seamCarry: { name: "Underneath vertical carry", note: "Carry No. 2 underneath a vertical release until the deep defender takes it. Work back to the curl or flat after the exchange." },
  wall: { name: "Hook wall", note: "Get inside a shallow crosser or seam. Pass crossers to a nearby hook defender." },
  cap: { name: "Deep cap", note: "Stay over vertical threats in your zone. Split two threats and pass a route once the next defender is in position." },
  robber: { name: "Robber", note: "Read inside breaks and cut under digs and crossers in the middle." },
  pole: { name: "Middle pole", note: "Gain depth down the middle and stay over the most dangerous inside vertical." }
};

export const MATCH_RULES = {
  call: { name: "Use the play call", note: "Read the receivers assigned by the scheme." },
  off: { name: "Zone only", note: "Use the zone technique without an assigned match key." },
  vertical: { name: "Carry vertical", note: "Run with the key if he declares vertical." },
  seam: { name: "Match vertical or out", note: "Carry a seam or outside break. Pass an early inside break underneath." },
  lock: { name: "Lock receiver", note: "Take the key wherever he releases." },
  firstOut: { name: "Match first out", note: "Take the first receiver who breaks outside on this side." },
  firstIn: { name: "Match first in", note: "Take the first short inside break on this side." }
};

export const DEFENSE_FAMILIES = { match: "Pattern match", zone: "Zone", man: "Man", pressure: "Pressure" };

export function zoneTechnique(player, zone = player.zone) {
  if (ZONE_TECHNIQUES[player.zoneTechnique]) return player.zoneTechnique;
  if (zone?.startsWith("flat")) return "hardFlat";
  if (zone?.startsWith("curl")) return "curlFlat";
  if (zone?.startsWith("hook")) return "wall";
  return zone ? "cap" : "drop";
}

const rush = (gap, delay = 0) => ({ kind: "blitz", gap, delay });
const cover = (zone, zoneTechnique) => ({ kind: "zone", zone, ...(zoneTechnique ? { zoneTechnique } : {}) });
const man = target => ({ kind: "man", target });
const read = (zone, slot) => ({ kind: "zone", zone, coverageSlot: slot });
const front = { LE: rush("cLeft"), NT: rush("aLeft"), DT: rush("bRight"), RE: rush("cRight") };
const quarterShell = { LCB: [-20.4, 7.2], RCB: [20.4, 7.2], FS: [-8.4, 12.0], SS: [8.4, 12.0] };
const thirdShell = { FS: [-.15, 13.9], SS: [12.1, 5.2] };
const buzzShell = { FS: [-7.7, 13.8], SS: [8.1, 12.5] };
const doubleMugShell = {
  ...buzzShell, LE: [-6.75, 1.55], NT: [-3.7, 1.55], DT: [3.7, 1.55], RE: [6.75, 1.55],
  WILL: [-1.22, 1.62], MIKE: [1.22, 1.66], NCB: [8.65, 5.15]
};
const threeDeep = { LCB: cover("thirdLeft"), FS: cover("deep"), RCB: cover("thirdRight") };
const fixed = job => ({ ...job, fixedAlignment: true });
const mugRush = {
  NT: fixed(rush("bLeft")), DT: fixed(rush("bRight")), WILL: fixed(rush("aLeft", .075)), MIKE: fixed(rush("aRight", .115))
};
const quarters = {
  ...front,
  WILL: cover("hookLeft"), MIKE: cover("hookRight"), NCB: cover("curlLeft"),
  LCB: read("quarterLO", "leftCorner"), RCB: read("quarterRO", "rightCorner"),
  FS: read("quarterLI", "leftSafety"), SS: read("quarterRI", "rightSafety")
};

function cloudCall(side) {
  const left = side === "Left";
  const away = left ? "Right" : "Left";
  return {
    name: "Cover 3 Cloud " + side, group: "zone",
    note: "The " + side.toLowerCase() + " corner reroutes No. 1 and plays the flat. A safety replaces him in the deep third.",
    align: { FS: [left ? 8.8 : -8.8, 13.7], SS: [left ? -11.1 : 11.1, 13.2],
      NCB: [left ? 10.4 : -10.4, 5.4], [left ? "RCB" : "LCB"]: [left ? 20.1 : -20.1, 7.1] },
    jobs: { ...front, WILL: cover("hookLeft"), MIKE: cover("hookRight"), NCB: cover("curl" + away),
      [left ? "LCB" : "RCB"]: { ...cover("flat" + side, "cloud"), pressTechnique: "jam" },
      [left ? "RCB" : "LCB"]: cover("third" + away), SS: cover("third" + side), FS: cover("deep") }
  };
}

const BASE_DEFENSIVE_CALLS = {
  overload: {
    name: "Nickel Overload", group: "pressure", note: "Send six with the safety coming from the right edge. One deep defender protects the middle.",
    align: { MIKE: [2.25, 3.4], SS: [11, 3.55], FS: [-.3, 14.75] },
    jobs: { ...front, WILL: cover("hook"), MIKE: rush("aRight"), NCB: man("H"), LCB: man("X"), RCB: man("Z"), FS: cover("deep"), SS: rush("cRight", .15) }
  },
  doubleA: {
    name: "Double A-gap Blitz", group: "pressure", note: "Both linebackers attack the gaps beside the center. The two safeties split the deep field.",
    align: { MIKE: [1.22, 2.65], WILL: [-1.5, 2.95] },
    jobs: { ...front, NT: rush("bLeft"), MIKE: rush("aRight"), WILL: rush("aLeft"), NCB: man("H"), LCB: man("X"), RCB: man("Z"), FS: cover("halfLeft"), SS: cover("halfRight") }
  },
  firezone: {
    name: "Nickel Fire Zone", group: "pressure", note: "Rush five, with the end dropping underneath and the nickel coming off the edge.",
    align: { WILL: [-4.5, 3.45], NCB: [-10.8, 3.3], FS: [0, 13.9], SS: [11, 6.7] },
    jobs: { ...front, LE: cover("hookLeft"), WILL: rush("bLeft"), NCB: rush("cLeft", .12), MIKE: cover("hook"), LCB: cover("thirdLeft"), RCB: cover("thirdRight"), FS: cover("deep"), SS: cover("curlRight") }
  },
  crossdog: {
    name: "Cross Dog Blitz", group: "pressure", note: "The two linebackers cross through the A gaps behind the front.",
    align: { WILL: [-2.8, 4.2], MIKE: [2.8, 4.2] },
    jobs: {
      ...front, NT: rush("bLeft"),
      WILL: { ...rush("aRight"), path: [[.25, 2.45], [1.2, .06]] },
      MIKE: { ...rush("aLeft", .25), path: [[-.25, 2.7], [-1.2, .06]] },
      NCB: man("H"), LCB: man("X"), RCB: man("Z"), FS: cover("halfLeft"), SS: cover("halfRight")
    }
  },
  simMug: {
    name: "Double Mug · Sim Pressure", group: "pressure", note: "Show both linebackers in the A gaps. Rush four after an end drops and a linebacker replaces him.",
    align: { WILL: [-1.3, 2.45], MIKE: [1.3, 2.45], FS: [0, 14.2], SS: [11.2, 6.25] },
    jobs: { ...front, LE: cover("flatLeft"), WILL: rush("aLeft"), MIKE: cover("hook"),
      NCB: cover("curlLeft"), SS: cover("curlRight"), LCB: cover("thirdLeft"), RCB: cover("thirdRight"), FS: cover("deep") }
  },
  mugBuzz: {
    name: "Double Mug · Buzz Sim", group: "pressure",
    note: "Show six at the line. Both linebackers rush inside, both ends drop to the flats and a safety rotates into the hook.",
    align: doubleMugShell,
    jobs: { ...mugRush, LE: fixed(cover("flatLeft")), RE: fixed(cover("flatRight")), SS: cover("hook"), NCB: fixed(cover("hookRight")),
      ...threeDeep }
  },
  mugFire: {
    name: "Double Mug · Five-man Fire Zone", group: "pressure",
    note: "Use the same six-man look as Buzz Sim. The right end joins the rush, the left end drops and the defense plays three deep.",
    align: doubleMugShell,
    jobs: { ...mugRush, LE: fixed(cover("flatLeft")), RE: fixed(rush("cRight")), SS: cover("hook"), NCB: fixed(cover("curlRight")),
      ...threeDeep }
  },
  zero: {
    name: "Cover 0 · Six-man Pressure", group: "pressure", pattern: "zero",
    note: "Six rushers and five man assignments with no deep safety. Each defender keys his assigned receiver.",
    align: { WILL: [-3.55, 3.2], MIKE: [3.45, 3.2], FS: [-5.35, 5.9], SS: [9.55, 5.25] },
    jobs: { ...front, WILL: rush("aLeft"), MIKE: rush("aRight", .12), NCB: man("H"),
      LCB: man("X"), RCB: man("Z"), FS: man("RB"), SS: man("Y") }
  },
  cover2: {
    name: "Cover 2", group: "zone", note: "Two deep halves with squat corners in the flats and three underneath hook defenders.",
    jobs: { ...front, WILL: cover("hookLeft"), MIKE: cover("hookRight"), NCB: cover("hook"), LCB: cover("flatLeft"), RCB: cover("flatRight"), FS: cover("halfLeft"), SS: cover("halfRight") }
  },
  cover3: {
    name: "Cover 3", group: "zone", note: "Three deep defenders keep the lid on, with curl-flat and hook defenders underneath.",
    align: thirdShell,
    jobs: { ...front, WILL: cover("hookLeft"), MIKE: cover("hookRight"), NCB: cover("curlLeft"), LCB: cover("thirdLeft"), RCB: cover("thirdRight"), FS: cover("deep"), SS: cover("curlRight") }
  },
  buzzThree: {
    name: "Cover 3 Buzz · Two-high show", group: "zone",
    note: "Show two high. The free safety rotates to the post, the strong safety drops into the hook and the corners take the outside thirds.",
    align: { ...buzzShell, MIKE: [5.5, 4.75] },
    jobs: { ...front, WILL: cover("hookLeft"), MIKE: cover("curlRight"), NCB: cover("curlLeft"), SS: cover("hook"), ...threeDeep }
  },
  cloudLeft: cloudCall("Left"),
  cloudRight: cloudCall("Right"),
  seamThree: {
    name: "Cover 3 · Underneath Seam Carry", group: "zone",
    note: "Curl-flat defenders carry No. 2 from underneath. The three deep defenders stay over the top.",
    align: thirdShell,
    jobs: { ...front, WILL: cover("hookLeft"), MIKE: cover("hookRight"),
      NCB: cover("curlLeft", "seamCarry"), SS: cover("curlRight", "seamCarry"),
      LCB: cover("thirdLeft"), RCB: cover("thirdRight"), FS: cover("deep") }
  },
  chuckThree: {
    name: "Cover 3 · Chuck & Rush", group: "zone",
    note: "The right end disrupts a nearby tight end at the line, then rushes. The secondary plays three deep.",
    align: thirdShell,
    jobs: { ...front, RE: { ...rush("cRight"), chuckTarget: "auto" }, WILL: cover("hookLeft"), MIKE: cover("hookRight"),
      NCB: cover("curlLeft"), LCB: cover("thirdLeft"), RCB: cover("thirdRight"), FS: cover("deep"), SS: cover("curlRight") }
  },
  quarters: {
    name: "Cover 4 Match", group: "match", pattern: "quarters",
    note: "Corners take No. 1 up. Safeties carry No. 2 up or help over No. 1 when No. 2 goes short.",
    align: quarterShell, jobs: quarters
  },
  cover6: {
    name: "Cover 6 · Quarters right", group: "match", pattern: "quarters",
    note: "The right side reads like Quarters. The left plays a deep half over a flat corner.",
    align: { RCB: [20.7, 7.1], FS: [-10.5, 13.8], SS: [8.4, 12.8] },
    jobs: { ...front, WILL: cover("hookLeft"), MIKE: cover("hook"), NCB: cover("flatRight"), LCB: cover("flatLeft"),
      FS: cover("halfLeft"), SS: read("quarterRI", "rightSafety"), RCB: read("quarterRO", "rightCorner") }
  },
  cover1: {
    name: "Cover 1 Robber", group: "man", note: "Man underneath with a post safety and an extra defender cutting in-breaking throws.",
    align: { FS: [0, 14.2], SS: [3.6, 10] },
    jobs: { ...front, WILL: man("RB"), MIKE: man("Y"), NCB: man("H"), LCB: man("X"), RCB: man("Z"), FS: cover("deep"), SS: cover("hook", "robber") }
  },
  greenDogOne: {
    name: "Cover 1 · Green Dog", group: "man",
    note: "Four rushers with a post safety and a robber. The linebacker on the back adds to the rush only after the back stays in to protect.",
    align: { FS: [0, 14.2], SS: [3.6, 10], WILL: [-3.75, 3.28] },
    jobs: { ...front, WILL: { ...man("RB"), greenDog: true }, MIKE: man("Y"), NCB: man("H"), LCB: man("X"), RCB: man("Z"),
      FS: cover("deep"), SS: cover("hook", "robber") }
  },
  pressOne: {
    name: "Cover 1 · Press Man", group: "man",
    note: "Outside corners and the nickel challenge the release, then follow their receivers. A post safety plays deep middle.",
    align: { FS: [0, 14.2], SS: [3.6, 10] },
    jobs: { ...front, WILL: man("RB"), MIKE: man("Y"), SS: cover("hook", "robber"), FS: cover("deep"),
      LCB: { ...man("X"), pressTechnique: "jam" }, RCB: { ...man("Z"), pressTechnique: "jam" },
      NCB: { ...man("H"), pressTechnique: "jam" } }
  },
  palms: {
    name: "Palms · 2 Read", group: "match", pattern: "palms",
    note: "Read No. 2. A quick out sends the corner downhill and the safety over No. 1. Two verticals keep the original pairings.",
    align: { ...quarterShell, LCB: [-20, 5.8], RCB: [20, 5.8] },
    jobs: quarters
  },
  ripLiz: {
    name: "Cover 3 Match · Rip/Liz", group: "match", pattern: "ripLiz",
    note: "The curl-flat defenders carry No. 2 up the seam, zone off early crossers, and adjust when a third receiver releases quickly to the flat.",
    align: thirdShell,
    jobs: { ...front, WILL: read("hookLeft", "leftHook"), MIKE: read("hookRight", "rightHook"), FS: read("deep", "post"),
      LCB: read("thirdLeft", "leftCorner"), RCB: read("thirdRight", "rightCorner"),
      NCB: read("curlLeft", "leftSeam"), SS: read("curlRight", "rightSeam") }
  },
  tampa2: {
    name: "Tampa 2", group: "zone",
    note: "Flat corners sit underneath. The Mike runs the middle pole between the deep halves.",
    align: { WILL: [-7, 5], MIKE: [0, 5], NCB: [9, 5.5] },
    jobs: { ...front, WILL: cover("hookLeft"), NCB: cover("hookRight"), MIKE: cover("deep", "pole"),
      LCB: cover("flatLeft"), RCB: cover("flatRight"), FS: cover("halfLeft"), SS: cover("halfRight") }
  },
  poach: {
    name: "Trips Poach · Solo", group: "match", pattern: "poach",
    note: "Against 3×1, the backside safety takes No. 3 vertical. The backside corner locks the single receiver.",
    align: quarterShell, jobs: quarters
  },
  stubbie: {
    name: "Trips Special · Stubbie", group: "match", pattern: "stubbie",
    note: "Lock the trips-side corner on No. 1. The nickel, safety and Mike play a triangle over No. 2 and No. 3.",
    align: { ...quarterShell, NCB: [0, 5.7], MIKE: [0, 4.9] },
    jobs: { ...quarters, NCB: read("curlLeft", "apex"), MIKE: read("hookRight", "inside"), WILL: read("hookLeft", "weakHook") }
  },
  box: {
    name: "Bunch Box", group: "match", pattern: "box",
    note: "Put four defenders over a tight three-receiver bunch. The low pair take early in and out releases, and the high pair sort verticals.",
    align: { ...quarterShell, NCB: [0, 6.0], MIKE: [0, 4.6] },
    jobs: { ...quarters, NCB: read("curlLeft", "apex"), MIKE: read("hookRight", "inside"), WILL: read("hookLeft", "weakHook") }
  },
  drop4: {
    name: "Cover 4 Drop", group: "zone",
    note: "Four defenders stay above the play in their quarters, with three riding the underneath lanes.",
    align: { ...quarterShell, NCB: [8.8, 5.5], MIKE: [0, 5.4] },
    jobs: { ...front, WILL: cover("hookLeft"), MIKE: cover("hook"), NCB: cover("hookRight"),
      LCB: cover("quarterLO"), RCB: cover("quarterRO"), FS: cover("quarterLI"), SS: cover("quarterRI") }
  },
  buzz: {
    name: "Cover 3 Buzz", group: "zone",
    note: "Rotate a safety down into an inside passing lane while the other safety takes the deep middle.",
    align: { FS: [-7.1, 12.6], SS: [7.65, 11.4], WILL: [-8.3, 4.5], MIKE: [7.4, 4.6] },
    jobs: { ...front, LCB: cover("thirdLeft"), RCB: cover("thirdRight"), FS: cover("deep"),
      WILL: cover("hookLeft"), MIKE: cover("curlRight"), NCB: cover("curlLeft"), SS: cover("hookRight", "robber") }
  },
  safetyCreeper: {
    name: "Safety Creeper Right", group: "pressure",
    note: "The right safety replaces the left end in a four-man rush. Three deep and four underneath stay in coverage.",
    align: { SS: [10.65, 4.55], FS: [-.9, 13.4], MIKE: [3.9, 4.5], NCB: [7.3, 5.4] },
    jobs: { ...front, LE: cover("flatLeft"), DT: rush("aRight"), RE: rush("bRight"), SS: rush("cRight", .12),
      WILL: cover("hookLeft"), MIKE: cover("hookRight"), NCB: cover("curlRight"),
      LCB: cover("thirdLeft"), RCB: cover("thirdRight"), FS: cover("deep") }
  },
  nickelCreeper: {
    name: "Nickel Creeper Left", group: "pressure",
    note: "The nickel attacks from the left and the right end drops to the flat. The rush count stays at four.",
    align: { NCB: [-9.8, 3.45], FS: [.35, 14], SS: [-12.2, 6.35] },
    jobs: { ...front, LE: rush("bLeft"), RE: cover("flatRight"), NCB: rush("cLeft", .12),
      WILL: cover("hookLeft"), MIKE: cover("hookRight"), SS: cover("curlLeft"),
      LCB: cover("thirdLeft"), RCB: cover("thirdRight"), FS: cover("deep") }
  },
  tampaSim: {
    name: "Tampa 2 · Sim Pressure", group: "pressure",
    note: "The Will replaces the left end in the rush. The Mike runs the middle pole between the deep halves.",
    align: { WILL: [-3.55, 3.05], MIKE: [.2, 5.4], NCB: [9, 5.6], FS: [-10.65, 12.2], SS: [10.65, 12.2] },
    jobs: { ...front, LE: cover("hookLeft"), WILL: rush("bLeft", .12), MIKE: cover("deep", "pole"), NCB: cover("hookRight"),
      LCB: cover("flatLeft"), RCB: cover("flatRight"), FS: cover("halfLeft"), SS: cover("halfRight") }
  },
  mikeFire: {
    name: "Mike Fire Zone Right", group: "pressure",
    note: "The Mike adds through the right B gap. Three defenders play deep and three cover underneath.",
    align: { MIKE: [4.25, 3.05], WILL: [-3.6, 4.7], FS: [.15, 14], SS: [11.1, 6.15] },
    jobs: { ...front, DT: rush("aRight"), MIKE: rush("bRight", .15), WILL: cover("hook"),
      NCB: cover("curlLeft"), SS: cover("curlRight"), LCB: cover("thirdLeft"), RCB: cover("thirdRight"), FS: cover("deep") }
  },
  oneEdge: {
    name: "Cover 1 · Nickel Edge", group: "pressure",
    note: "The nickel becomes the fifth rusher. Five defenders take man assignments under a deep post safety.",
    align: { NCB: [-9.3, 2.95], FS: [0, 14.9], SS: [8.7, 6.4], WILL: [-5.85, 4.6] },
    jobs: { ...front, NCB: rush("cLeft", .12), WILL: man("H"), MIKE: man("RB"), SS: man("Y"), LCB: man("X"), RCB: man("Z"), FS: cover("deep") }
  },
  oneSpy: {
    name: "Cover 1 · QB Spy", group: "man",
    note: "Five defenders play man underneath the post safety. The Mike mirrors the QB and closes on a scramble.",
    align: { FS: [0, 14.8], MIKE: [.35, 4.4], SS: [8.7, 6.1] },
    jobs: { ...front, MIKE: { kind: "spy" }, WILL: man("RB"), NCB: man("H"), SS: man("Y"), LCB: man("X"), RCB: man("Z"), FS: cover("deep") }
  },
  cover6Left: {
    name: "Cover 6 · Quarters left", group: "match", pattern: "quarters",
    note: "The left corner and safety read Quarters. The right corner plays the flat under a deep half.",
    align: { LCB: [-20.7, 7.1], FS: [-8.4, 12.8], SS: [10.5, 13.8] },
    jobs: { ...front, WILL: cover("hook"), MIKE: cover("hookRight"), NCB: cover("flatLeft"), RCB: cover("flatRight"),
      LCB: read("quarterLO", "leftCorner"), FS: read("quarterLI", "leftSafety"), SS: cover("halfRight") }
  },
  drop8: {
    name: "Drop 8 · Three Deep", group: "zone",
    note: "Rush three from an odd look. Five underneath defenders wall inside releases and protect the flats.",
    align: { LE: [-4.1, 1.6], NT: [0, 1.45], DT: [4.1, 1.6], RE: [8.35, 3.15], FS: [0, 15.3],
      SS: [10.8, 6.1], NCB: [-10.8, 6.3], MIKE: [2.2, 5.2], WILL: [-4.9, 4.6] },
    jobs: { LE: rush("bLeft"), NT: rush("aLeft"), DT: rush("bRight"), RE: cover("flatRight"), WILL: cover("hookLeft"),
      MIKE: cover("hookRight"), NCB: cover("flatLeft"), SS: cover("curlRight"),
      LCB: cover("thirdLeft"), RCB: cover("thirdRight"), FS: cover("deep") }
  },
  bearOne: {
    name: "Bear Front · Cover 1", group: "man",
    note: "Cover up the center and both guards, rush five, and leave the free safety over five man assignments.",
    align: { LE: [-6.5, 1.45], WILL: [-3.05, 1.4], NT: [0, 1.6], DT: [3.05, 1.4], RE: [6.5, 1.45],
      FS: [0, 13.85], MIKE: [1.2, 4.75], SS: [7.8, 5.9] },
    jobs: { ...front, WILL: rush("bLeft"), MIKE: man("RB"), NCB: man("H"), SS: man("Y"), LCB: man("X"), RCB: man("Z"), FS: cover("deep") }
  },
  invert2: {
    name: "Cover 2 Invert", group: "zone",
    note: "The corners gain depth into the halves while the safeties rotate down to defend the flats.",
    align: { LCB: [-19.5, 10.2], RCB: [19.5, 10.2], FS: [-11.8, 5.8], SS: [11.8, 5.8] },
    jobs: { ...front, LCB: cover("halfLeft"), RCB: cover("halfRight"), FS: cover("flatLeft"), SS: cover("flatRight"),
      WILL: cover("hookLeft"), MIKE: cover("hook"), NCB: cover("hookRight") }
  }
};

export const DEFENSIVE_CALLS = { ...BASE_DEFENSIVE_CALLS, ...buildDefenseInstalls(BASE_DEFENSIVE_CALLS) };

export function zoneAnchor(player, zone = player.zone) {
  return player.path.at(-1) || ZONES[zone]?.point || [player.x, player.y + 4];
}

