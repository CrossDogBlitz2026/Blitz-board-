import { FOOTBALL_REFERENCES as source } from "./football-references.js?rev=36";

export const DEFENSE_INSTALLS = {
  "odd34:oddUnder": { name: "3–4 Under", note: "Shade the nose to the tight-end side, put the 3-technique away from it and set Sam outside the strength." },
  "odd34:odd": { name: "3–4 Odd", note: "Three down linemen head up on the tackles and center, with two outside linebackers setting the edges." },
  "odd34:tite": { name: "3–4 Tite", note: "Two 4i techniques close the B gaps. Add edge or inside pressure off the same three-down look." },
  "even43:over": { name: "4–3 Over", note: "The 3-technique plays to strength and the nose shades away from it." },
  "even43:under": { name: "4–3 Under", note: "The nose and strong end close the tight-end side. The weak 3-technique attacks the open side." },
  "even43:wide": { name: "4–3 Wide 9", note: "Widen both defensive ends and protect the inside with support and quick fits." },
  "nickel:drawn": { name: "4–2–5 Nickel", note: "Four down, two linebackers and five defensive backs, with call-specific alignments." },
  "nickel:over": { name: "4–2–5 Over", note: "Play nickel personnel behind a 3-technique to strength." },
  "nickel:under": { name: "4–2–5 Under", note: "Use nickel personnel with the nose to strength and the 3-technique on the open side." },
  "nickel:tite": { name: "4–2–5 Tite", note: "Three inside linemen and a wide edge, with five defensive backs." },
  "nickel:wide": { name: "4–2–5 Wide 9", note: "Two wide edges and five defensive backs for obvious pass situations." },
  "nickel:bear": { name: "Bear · 5-man surface", note: "Cover the center and both guards. Two edge players complete the five-man surface." }
};

const rush = (gap, delay = 0, extras = {}) => ({ kind: "blitz", gap, delay, ...extras });
const track = (lane, gap, delay = 0, extras = {}) => rush(gap, delay, { frontLane: lane, ...extras });
const zone = (landmark, zoneTechnique) => ({ kind: "zone", zone: landmark, ...(zoneTechnique ? { zoneTechnique } : {}) });
const man = (target, extras = {}) => ({ kind: "man", target, ...extras });
const relativeZone = (frontZone, landmark, zoneTechnique, coverageSlot) => ({
  ...zone(landmark, zoneTechnique), frontZone, ...(coverageSlot ? { coverageSlot } : {})
});
const three = { LCB: zone("thirdLeft"), RCB: zone("thirdRight"), FS: zone("deep") };
const halves = { FS: zone("halfLeft"), SS: zone("halfRight") };
const underCurl = relativeZone("strongCurl", "curlRight", "seamCarry");
const backCurl = relativeZone("weakCurl", "curlLeft", "curlFlat");
const weakHook = relativeZone("weakHook", "hookLeft", "wall");
const strongHook = relativeZone("strongHook", "hookRight", "wall");
const sam = track("strongEdge", "cRight", .10);
const jack = rush("bRight", 0, { frontRush: true, finish: "contain" });
const will = track("weakA", "aLeft", .12);
const mike = track("strongB", "bRight", .12);
const intoPost = { FS: [0, 14.25], SS: [9.25, 11.75] };
const twoHigh = { FS: [-8, 13.55], SS: [8, 13.55] };
const underThree = { ...three, DT: jack, WILL: weakHook, MIKE: strongHook, NCB: underCurl, SS: { ...backCurl, frontStart: "weak" } };
const showTwoHigh = strongSafetySide => ({
  FS: { ...three.FS, frontStart: strongSafetySide === "strong" ? "weak" : "strong" },
  SS: { frontStart: strongSafetySide }
});

const play = (id, base, name, note, config = {}) => ({ id, base, name, note, ...config });

export function buildDefenseInstalls(core) {
  const entries = [];

  function add(install, calls) {
    const [defensePackage, runFront] = install.split(":");
    for (const { id, base, name, note, jobs = {}, align, edge, group, reference, show } of calls) {
      const template = core[base];
      const frontJobs = {};
      for (const [slot, job] of Object.entries({ ...template.jobs, ...jobs })) {
        const follows = runFront !== "drawn" && ["LE", "NT", "DT", "RE"].includes(slot) && job.kind === "blitz"
          && !job.path && !job.fixedAlignment && !job.frontLane;
        frontJobs[slot] = follows ? { ...job, frontRush: true } : job;
      }
      for (const [slot, job] of Object.entries(show || {})) frontJobs[slot] = { ...frontJobs[slot], ...job };
      entries.push([id, { ...template, name, note: note || template.note, group: group || template.group, jobs: frontJobs,
        align: { ...template.align, ...align }, install, defensePackage, runFront, runEdge: edge || "box", reference }]);
    }
  }

  add("odd34:oddUnder", [
    play("under34Sky", "cover3", "Cover 3 Sky", "The weak Jack rushes. Sam carries the strong seam underneath while the weak safety works curl to flat.", { jobs: underThree, reference: source.underFront }),
    play("under34Buzz", "cover3", "Cover 3 Buzz", "Show two high. The strong safety rotates into the hook, Sam widens and Will expands underneath on the weak side.", {
      align: twoHigh, show: showTwoHigh("strong"), jobs: { ...underThree, SS: strongHook, MIKE: zone("hook"), WILL: backCurl }
    }),
    play("under34RipLiz", "ripLiz", "Cover 3 Match · Rip/Liz", "Sam and the weak safety carry their No. 2 receivers up the seam. The corners stay over No. 1 and the post safety splits inside verticals.", {
      jobs: { DT: jack, NCB: relativeZone("strongCurl", "curlRight", "seamCarry", "rightSeam"),
        SS: { ...relativeZone("weakCurl", "curlLeft", "seamCarry", "leftSeam"), frontStart: "weak" },
        WILL: relativeZone("weakHook", "hookLeft", "wall", "leftHook"), MIKE: relativeZone("strongHook", "hookRight", "wall", "rightHook") }
    }),
    play("under34Quarters", "quarters", "Cover 4 Match", "Both safeties key No. 2. The corners carry No. 1 vertical and the inside backers read run through the open A and B gaps.", {
      jobs: { DT: jack, NCB: underCurl, WILL: weakHook, MIKE: strongHook }
    }),
    play("under34Palms", "palms", "Palms · 2 Read", undefined, { jobs: { DT: jack, NCB: underCurl, WILL: weakHook, MIKE: strongHook }, reference: source.tcuPalms }),
    play("under34Poach", "poach", "Trips Poach · Solo", undefined, { jobs: { DT: jack, NCB: underCurl, WILL: weakHook, MIKE: strongHook } }),
    play("under34Box", "box", "Bunch Box", undefined, { jobs: { DT: jack } }),
    play("under34Split", "cover6", "Cover 6 · Quarters Right", undefined, { jobs: { DT: jack } }),
    play("under34Tampa", "tampa2", "Tampa 2", "The corners defend the flats and Mike opens down the middle between the two deep halves.", {
      jobs: { DT: jack, WILL: weakHook, NCB: strongHook }
    }),
    play("under34Robber", "cover1", "Cover 1 Robber", "Four rush, with the Jack off the weak edge. The post safety stays deep and the robber cuts crossers.", { jobs: { DT: jack } }),
    play("under34Press", "pressOne", "Cover 1 Press", "Press both outside receivers. Sam stays off the slot with a post safety and a low robber inside.", {
      jobs: { DT: jack, NCB: man("H") }
    }),
    play("under34GreenDog", "greenDogOne", "Cover 1 Green Dog", undefined, { jobs: { DT: jack } }),
    play("under34SamFire", "cover3", "Sam Fire Zone", "Sam adds off the strong edge for a five-man rush. Three underneath defenders sit beneath the two corners and the post safety.", {
      group: "pressure", align: twoHigh, show: showTwoHigh("weak"), jobs: { ...underThree, NCB: sam, WILL: weakHook, MIKE: underCurl }, reference: source.zoneBlitz
    }),
    play("under34MikeFire", "cover3", "Mike B-gap Fire Zone", "Mike hits the strong B gap behind the shaded nose. Sam carries the strong seam with Will inside and the weak safety outside.", {
      group: "pressure", jobs: { ...underThree, MIKE: mike }, reference: source.zoneBlitz
    }),
    play("under34WillCreeper", "cover3", "Will A-gap Creeper", "Rush the three down linemen and Will. The weak Jack drops into the curl-flat from his normal rush look.", {
      group: "pressure", align: twoHigh, show: showTwoHigh("weak"), jobs: { ...underThree, WILL: will, DT: backCurl, SS: weakHook }, reference: source.arandaPressure
    }),
    play("under34SamCreeper", "cover3", "Sam Edge Creeper", "Sam brings the fourth rush across from the Jack, who drops outside. The safety rotates into the hook to fill behind the blitz.", {
      group: "pressure", align: twoHigh, show: showTwoHigh("strong"), jobs: { ...underThree, DT: backCurl, NCB: sam, SS: strongHook, MIKE: underCurl, WILL: weakHook },
      reference: source.arandaPressure
    }),
    play("under34Cross", "cover1", "Cross Dog · Cover 1", "The inside linebackers exchange gaps. Mike hits weak A and Will wraps to strong B. The Jack takes the back under the post safety.", {
      group: "pressure", align: intoPost,
      jobs: { DT: man("RB"), NCB: man("H"), SS: man("Y"), MIKE: track("weakA", "aLeft"),
        WILL: track("strongB", "bRight", .25), FS: zone("deep") }
    }),
    play("under34Zero", "zero", "Sam + Mike · Cover 0", "Both outside linebackers rush with the three down linemen and Mike. Five defenders take man assignments against every eligible receiver.", {
      jobs: { DT: jack, WILL: man("RB"), NCB: sam, MIKE: mike, FS: man("H"), SS: man("Y") }, reference: source.chiefsZero
    }),
    play("under34Spill", "cover3", "Cover 3 · Spill", "Wrong-arm the first kick-out block. The outside support player keeps leverage while the front chases the spill.", {
      jobs: { ...underThree, DT: { ...jack, finish: "attack" }, SS: relativeZone("weakFlat", "flatLeft", "hardFlat"), NCB: relativeZone("strongFlat", "flatRight", "hardFlat") },
      edge: "spill"
    }),
    play("under34Scrape", "cover3", "Cover 3 · Scrape Exchange", "The read edge squeezes the dive and an inside linebacker replaces him outside for the QB.", {
      jobs: underThree, edge: "scrape"
    })
  ]);

  add("odd34:odd", [
    play("odd34Robber", "cover1", "Odd Cover 1 Robber"),
    play("odd34Poach", "poach", "Odd Trips Poach"),
    play("odd34Sky", "cover3", "Odd Cover 3 Sky"),
    play("odd34Fire", "cover3", "Field Edge Fire Zone", "Send both stand-up edges with the three down linemen. Three underneath match the short lanes.", {
      group: "pressure", jobs: { ...three, NCB: rush("cLeft", .12, { frontRush: true }), WILL: zone("curlLeft"), MIKE: zone("hook"), SS: zone("curlRight") }, reference: source.zoneBlitz
    }),
    play("odd34Cross", "cover3", "Odd Cross Dog Fire", "The inside backers cross into the two A gaps as the rush OLB replaces to the flat.", {
      group: "pressure", jobs: { ...three, DT: zone("curlRight"), NCB: zone("curlLeft"), SS: zone("hook"),
        WILL: { ...rush("aRight"), path: [[.25, 2.95], [1.2, .12]] }, MIKE: { ...rush("aLeft", .25), path: [[-.2, 2.8], [-1.2, .12]] } }
    }),
    play("odd34Scrape", "quarters", "Odd Quarters Scrape", "The end squeezes close to the mesh while a linebacker scrapes outside. Behind them the safeties read No. 2.", { edge: "scrape" })
  ]);

  add("odd34:tite", [
    play("tite34Quarters", "quarters", "Tite Quarters"),
    play("tite34Poach", "poach", "Tite Trips Poach"),
    play("tite34Drop8", "drop8", "Tite Drop Eight"),
    play("tite34Will", "cover3", "Tite Will Creeper", "Will replaces the outside linebacker in the four-man rush. Both stand-up edges open into the underneath coverage.", {
      group: "pressure", jobs: { ...three, WILL: rush("aLeft", .12), DT: zone("curlRight"), NCB: zone("curlLeft"), MIKE: zone("hookRight"), SS: zone("hookLeft") },
      reference: source.arandaPressure
    }),
    play("tite34Field", "cover3", "Tite Field OLB Replacement", "Bring the field outside linebacker. The opposite edge drops and the safeties rotate to three deep.", {
      group: "pressure", jobs: { ...three, DT: zone("curlRight"), NCB: rush("cLeft", .12, { frontRush: true }),
        WILL: zone("curlLeft"), MIKE: zone("hookRight"), SS: zone("hookLeft") }, reference: source.arandaPressure
    }),
    play("tite34Spill", "cover3", "Tite Cover 3 Spill", "Squeeze gap runs back inside the 4i techniques and let the perimeter support fit outside the wrong-arm.", { edge: "spill" })
  ]);

  add("even43:over", [
    play("over43Quarters", "quarters", "Over Quarters"),
    play("over43Tampa", "tampa2", "Over Tampa 2"),
    play("over43Sky", "cover3", "Over Cover 3 Sky"),
    play("over43Sam", "cover3", "Over Sam Fire", "The Sam comes off the tight-end edge. Behind five rushers, the corners and free safety play three deep.", {
      group: "pressure", jobs: { ...three, NCB: sam, WILL: zone("curlLeft"), MIKE: zone("hook"), SS: zone("curlRight") }, reference: source.zoneBlitz
    }),
    play("over43Mike", "cover1", "Over Mike Plug", "Mike adds through the open A gap, with Cover 1 behind five rushers.", {
      group: "pressure", jobs: { MIKE: track("strongA", "aRight", .12), SS: man("Y") }
    }),
    play("over43Spill", "quarters", "Over Quarters Spill", "The edge wrong-arms pullers and the perimeter defenders handle the spill. Safeties still key No. 2 on pass.", { edge: "spill" })
  ]);

  add("even43:under", [
    play("under43Sky", "cover3", "Under Cover 3 Sky", undefined, { jobs: { NCB: underCurl, SS: backCurl, WILL: weakHook, MIKE: strongHook }, reference: source.underFront }),
    play("under43UnderPalms", "palms", "Under Palms"),
    play("under43Buzz", "buzzThree", "Under Cover 3 Buzz"),
    play("under43Sam", "cover3", "Under Sam Fire", "The Sam rushes the strong edge with the four front players. An underneath defender replaces his seam.", {
      group: "pressure", jobs: { ...three, NCB: sam, WILL: backCurl, MIKE: zone("hook"), SS: underCurl }, reference: source.zoneBlitz
    }),
    play("under43Will", "cover3", "Under Will Replacement", "The left end drops and Will fills the weak A gap. The other three front players rush.", {
      group: "pressure", jobs: { ...three, LE: zone("curlLeft"), WILL: will, MIKE: zone("hook"), NCB: zone("curlRight"), SS: zone("hookRight") },
      reference: source.arandaPressure
    }),
    play("under43Scrape", "cover3", "Under Cover 3 Scrape", "The read end attacks the dive and a linebacker scrapes outside to play the QB.", { edge: "scrape" })
  ]);

  add("even43:wide", [
    play("wide43Tampa", "tampa2", "Wide 9 Tampa 2"),
    play("wide43Robber", "cover1", "Wide 9 Cover 1 Robber", undefined, { jobs: { LE: rush("cLeft", 0, { finish: "contain" }), RE: rush("cRight", 0, { finish: "contain" }) } }),
    play("wide43Spy", "oneSpy", "Wide 9 Cover 1 Spy"),
    play("wide43Cavity", "cover3", "Wide 9 Mike Fire", "The wide ends widen the tackles. Mike attacks the middle and three deep protect against the shot.", {
      group: "pressure", jobs: { ...three, MIKE: track("strongA", "aRight", .12), WILL: zone("curlLeft"), NCB: zone("hook"), SS: zone("curlRight") }
    })
  ]);

  add("nickel:drawn", [
    play("nickelTCUPalms", "palms", "TCU-Style Palms", undefined, { reference: source.tcuPalms }),
    play("nickelBox", "box", "Nickel Bunch Box"),
    play("nickelCreeperInstall", "nickelCreeper", "Nickel Edge Creeper", undefined, { reference: source.arandaPressure }),
    play("nickelTampaMug", "tampaSim", "Mug Tampa 2 Sim"),
    play("nickelFireMug", "mugFire", "Double Mug Fire Zone", undefined, { reference: source.doubleMug }),
    play("nickelGreen", "greenDogOne", "Nickel Cover 1 Green Dog"),
    play("nickelZeroInstall", "zero", "Nickel Cover 0 · Six-man", undefined, { reference: source.chiefsZero })
  ]);

  add("nickel:over", [
    play("over425Quarters", "quarters", "Over Nickel Quarters"),
    play("over425Poach", "poach", "Over Nickel Trips Poach"),
    play("over425Tampa", "tampa2", "Over Nickel Tampa 2"),
    play("over425Mike", "cover3", "Over Nickel Mike Fire", "Mike attacks the A gap next to the nose. The nickel and strong safety take the outside underneath lanes.", {
      group: "pressure", jobs: { ...three, MIKE: track("weakA", "aLeft", .12), NCB: zone("curlLeft"), WILL: zone("hook"), SS: zone("curlRight") }
    }),
    play("over425Box", "box", "Over Nickel Bunch Box")
  ]);

  add("nickel:under", [
    play("under425Palms", "palms", "Under Nickel Palms", undefined, { reference: source.tcuPalms }),
    play("under425Cloud", "cloudRight", "Under Nickel Cloud Right"),
    play("under425Cover6", "cover6", "Under Nickel Cover 6 Right"),
    play("under425CloudLeft", "cloudLeft", "Under Nickel Cloud Left"),
    play("under425Creeper", "cover3", "Under Nickel Exchange", "Replace the left end with the nickel off the left edge. The end drops underneath the vacated short zone.", {
      group: "pressure", align: { NCB: [-9.6, 3.15] }, jobs: { ...three, LE: zone("curlLeft"), NCB: rush("cLeft", .12), WILL: zone("hookLeft"), MIKE: zone("hookRight"), SS: zone("curlRight") },
      reference: source.arandaPressure
    })
  ]);

  add("nickel:tite", [
    play("tite425Poach", "poach", "Tite Nickel Trips Poach"),
    play("tite425Palms", "palms", "Tite Nickel Palms"),
    play("tite425Buzz", "buzzThree", "Tite Nickel Cover 3 Buzz"),
    play("tite425Replacement", "cover3", "Tite Nickel Will Creeper", "The wide edge drops and Will becomes the fourth rusher through the A gap.", {
      group: "pressure", jobs: { ...three, RE: zone("curlRight"), WILL: track("weakA", "aLeft", .12), NCB: zone("curlLeft"), MIKE: zone("hookRight"), SS: zone("hookLeft") },
      reference: source.arandaPressure
    })
  ]);

  add("nickel:wide", [
    play("wide425Cover2", "cover2", "Wide Nickel Cover 2"),
    play("wide425Tampa", "tampa2", "Wide Nickel Tampa 2"),
    play("wide425Cover6", "cover6Left", "Wide Nickel Cover 6 Left"),
    play("wide425Spy", "oneSpy", "Wide Nickel Cover 1 Spy"),
    play("wide425Green", "greenDogOne", "Wide Nickel Green Dog")
  ]);

  add("nickel:bear", [
    play("bearCoverOne", "bearOne", "Bear Cover 1", undefined, { jobs: { WILL: rush("bLeft", 0, { frontRush: true }) } }),
    play("bearFire", "cover3", "Bear Five-man Fire Zone", "All five on the surface rush. Three underneath defenders squeeze the flats and hook below a three-deep shell.", {
      group: "pressure", jobs: { ...three, WILL: rush("bLeft", 0, { frontRush: true }), MIKE: zone("hook"), NCB: zone("curlLeft"), SS: zone("curlRight") },
      reference: source.zoneBlitz
    }),
    play("bearDrop", "cover3", "Bear Edge Drop", "Show five on the surface. The right end drops underneath and four rush with three deep behind it.", {
      group: "pressure", jobs: { ...three, WILL: rush("bLeft", 0, { frontRush: true }), RE: zone("curlRight"), MIKE: zone("hookRight"), NCB: zone("curlLeft"), SS: zone("hookLeft") }
    }),
    play("bearZero", "zero", "Bear Zero Plug", "The five-man surface rushes with Mike. Five man defenders take the eligible receivers.", {
      jobs: { WILL: rush("bLeft", 0, { frontRush: true }), MIKE: rush("aRight", .12), NCB: man("H"), LCB: man("X"), RCB: man("Z"), FS: man("RB"), SS: man("Y") }
    })
  ]);

  return Object.fromEntries(entries);
}
