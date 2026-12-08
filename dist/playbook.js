export const CONCEPT_GROUPS = {
  quick: "Quick game",
  dropback: "Dropback",
  shot: "Deep shots",
  action: "Play-action",
  screen: "Screens",
  run: "Run game",
  custom: "Custom"
};

export const BUILT_IN_CONCEPTS = {
  slantFlat: {
    name: "Slant / Flat", group: "quick", type: "pass", ready: 1.02, reads: ["Z", "Y", "H", "RB", "X"],
    note: "The slant replaces the flat defender if he widens. The flat is the answer when he squeezes inside.",
    routes: { Z: [[21.8, 3], [10, 9]], Y: [[13, 1.5], [23.5, 2.4]], H: [[-10.2, 6.5], [-8, 5]], X: [[-22.5, 16], [-22.5, 28]], RB: [[-7, -1.6], [-12, 1.4]] }
  },
  snag: {
    name: "Snag", group: "quick", type: "pass", ready: 1.28, reads: ["Z", "RB", "Y", "H", "X"],
    note: "A snag, a corner and a swing give the quarterback three outlets around the same zone defender.",
    routes: { Z: [[19, 3], [14.5, 5.8], [15, 4.8]], Y: [[10.4, 7.5], [22, 17.3]], RB: [[1, -4], [12, -1], [22, 2.1]], X: [[-21.4, 6.5], [-10, 11]], H: [[-11, 10], [-10.2, 21]] }
  },
  hitchSeam: {
    name: "Hitch / Seam", group: "quick", type: "pass", ready: 1.21, reads: ["Z", "Y", "X", "H", "RB"],
    note: "Hit either outside hitch against cushion or the inside seam when the underneath defenders widen.",
    routes: { X: [[-21.7, 6.8], [-21.3, 5.3]], H: [[-9.1, 10], [-9.1, 29]], Y: [[8.75, 8], [9.2, 29]], Z: [[21.65, 6.7], [20.7, 5.25]], RB: [[-3, -2], [1.8, 1.5]] }
  },
  doubleOut: {
    name: "Double Outs", group: "quick", type: "pass", ready: 1.25, reads: ["Y", "Z", "X", "RB", "H"],
    note: "Two outs break at different depths on the right. The QB reads the defender between them.",
    routes: { X: [[-21.6, 7], [-25.2, 7]], H: [[-10, 11], [-8, 26]], Y: [[10.25, 4.2], [18.8, 4.5]], Z: [[21.6, 10], [25.6, 10.4]], RB: [[-7, -2.5], [-13, 1.2]] }
  },
  spot: {
    name: "Red-zone Spot", group: "quick", type: "pass", ready: 1.14, reads: ["Y", "RB", "Z", "H", "X"],
    note: "A short sit route, swing and low corner give the QB a triangle with room for the end line.",
    routes: { Y: [[10.6, 3.5], [12.2, 4.7]], Z: [[18.5, 4.5], [23.5, 10]], RB: [[1, -4], [11.5, -1.4], [18.5, .6]], H: [[-9.6, 3.6], [4.1, 4.2]], X: [[-22, 4.2], [-12.5, 9.4]] }
  },
  smash: {
    name: "Smash", group: "dropback", type: "pass", ready: 1.46, reads: ["Y", "Z", "H", "RB", "X"],
    note: "The corner route breaks above a short hitch. Read the flat corner's depth.",
    routes: { Y: [[10.4, 8.6], [22, 19]], Z: [[21.9, 5.7], [21.6, 4.4]], H: [[-10.2, 11.1], [6, 11.4]], X: [[-22.3, 11], [-15.3, 24]], RB: [[-3, -2], [-6.5, 2.1]] }
  },
  drive: {
    name: "Drive", group: "dropback", type: "pass", ready: 1.47, reads: ["H", "X", "Y", "RB", "Z"],
    note: "A shallow cross holds the underneath defenders and opens the dig behind it.",
    routes: { H: [[-10.3, 3.5], [18, 4.3]], X: [[-21.6, 12.1], [-3.5, 12.4]], Y: [[10.2, 7.4], [8.25, 7.2]], Z: [[22, 13], [22, 29.5]], RB: [[-6.5, -2.1], [-14.6, 1.4]] }
  },
  chipFlood: {
    name: "TE Chip Flood", group: "dropback", type: "pass", needsTE: true, defaultFormation: "wingRight",
    ready: 1.68, chips: { Y: "auto" }, reads: ["H", "Y", "Z", "RB", "X"],
    note: "From Gun Wing Right, Y chips the edge before releasing to the flat. H sails above him and Z clears deep.",
    routes: { X: [[-21.6, 9.5], [-9.5, 12.5]], H: [[-9.9, 7.6], [-1, 10.6], [3.2, 11.5]],
      Y: [[15.8, 2.5], [23.2, 4.5]], Z: [[22.3, 17.6], [24.8, 29.5]], RB: [[-7, -2.35], [-12.9, .6]] }
  },
  dagger: {
    name: "Dagger", group: "dropback", type: "pass", ready: 1.78, reads: ["Z", "Y", "H", "RB", "X"],
    note: "The inside seam clears space for the outside receiver's deep dig.",
    routes: { Z: [[21.8, 15.2], [5.4, 15.2]], Y: [[9.6, 10], [9.1, 28.6]], H: [[-9.9, 4.2], [15.1, 5.2]], X: [[-21.6, 11], [-24.8, 9]], RB: [[-3.1, -1.8], [-5.8, 2.6]] }
  },
  levels: {
    name: "Levels", group: "dropback", type: "pass", ready: 1.54, reads: ["Y", "H", "X", "RB", "Z"],
    note: "A dig, a shallow in and a deeper in attack different depths of the same zone.",
    routes: { Y: [[10, 12.3], [-8.9, 12.5]], H: [[-10.4, 4.6], [6.8, 4.6]], X: [[-21.5, 7.4], [-9.5, 7.4]], Z: [[22.8, 14], [23, 29.6]], RB: [[-5.5, -3.6], [-16.2, 1.8]] }
  },
  yCross: {
    name: "Y Cross", group: "dropback", type: "pass", ready: 1.77, reads: ["Y", "H", "Z", "RB", "X"],
    note: "Y crosses behind the linebackers, with a shallow route underneath and a clearout above.",
    routes: { Y: [[9.5, 6.4], [-3.7, 13.3], [-20, 17.5]], H: [[-10.8, 3.1], [14.1, 4.2]], X: [[-22.2, 12], [-18.4, 29.2]], Z: [[21.9, 14], [24.1, 10.8]], RB: [[.1, -3.6], [10.1, .8]] }
  },
  texas: {
    name: "Texas · RB Angle", group: "dropback", type: "pass", needsBack: true, ready: 1.31, reads: ["RB", "Y", "H", "Z", "X"],
    note: "The back sells the flat and cuts inside while the receivers clear the middle.",
    routes: { RB: [[-7.5, -1.85], [-7.7, 2.25], [4.3, 8.4]], Y: [[10, 10.3], [12.2, 25]], H: [[-9.8, 8.8], [-17.3, 11.2]], X: [[-22.6, 14], [-22.1, 29.5]], Z: [[21.5, 10], [18.6, 8.5]] }
  },
  chipAngle: {
    name: "RB Chip Angle", group: "dropback", type: "pass", needsBack: true, ready: 1.69,
    chips: { RB: "auto" }, reads: ["RB", "H", "Y", "Z", "X"],
    note: "The back helps the near tackle, then cuts inside on an angle route. The slot clears the underneath defender.",
    routes: { RB: [[-7.6, .15], [-6.75, 2.3], [3.6, 7.25]], H: [[-11.1, 12.6], [-16.8, 14.45]],
      Y: [[10.35, 14], [10.1, 28.5]], Z: [[22.3, 9.8], [13.2, 10.3]], X: [[-22.7, 18], [-23.4, 29.5]] }
  },
  whip: {
    name: "Whip / Pivot", group: "dropback", type: "pass", ready: 1.36, reads: ["H", "X", "Y", "RB", "Z"],
    note: "The slot sells an inside break, then pivots back outside against man leverage.",
    routes: { H: [[-10.4, 4.1], [-6.9, 4.9], [-16, 5.65]], X: [[-20.2, 5.9], [-9.6, 9.3]], Y: [[10.3, 7.8], [.2, 9.25]], Z: [[22.3, 12], [22.3, 29.5]], RB: [[2.5, -3.85], [10.6, .25]] }
  },
  mills: {
    name: "Mills · Post / Dig", group: "shot", type: "pass", ready: 1.94, reads: ["Z", "Y", "H", "RB", "X"],
    note: "A post breaks over a deep dig. Key the safety responsible for both levels.",
    routes: { Z: [[21.5, 12], [6.2, 28]], Y: [[10.25, 12.8], [-6.4, 12.8]], H: [[-9.7, 4.1], [13, 5.6]], X: [[-21.5, 11.8], [-24.7, 10]], RB: [[-4.7, -.9], [-9.5, 2.3]] }
  },
  postWheel: {
    name: "Post / Wheel", group: "shot", type: "pass", ready: 1.83, reads: ["Y", "Z", "H", "RB", "X"],
    note: "The outside post takes the top off while the inside receiver turns a flat release up the boundary.",
    routes: { Z: [[21.5, 10.8], [5.25, 28.9]], Y: [[15.8, 2], [23.5, 4.2], [24, 11.8], [23.5, 29.5]], H: [[-9.8, 7.4], [6.7, 9.6]], X: [[-22.2, 11], [-24.6, 8.8]], RB: [[-6.3, -2.5], [-14.4, 1.3]] }
  },
  slotFade: {
    name: "Slot Fade", group: "shot", type: "pass", ready: 1.58, reads: ["H", "X", "Y", "Z", "RB"],
    note: "The slot fades to the boundary over an outside hitch. The hitch remains an underneath answer.",
    routes: { H: [[-12.35, 7], [-17.5, 15.7], [-23.45, 26.8]], X: [[-22.3, 5.9], [-22, 4.7]], Y: [[10.2, 9.9], [-4.9, 10.2]], Z: [[21.8, 13.8], [24.65, 10.65]], RB: [[-2.4, -1.9], [2, 2.2]] }
  },
  comeback: {
    name: "Deep Comebacks", group: "shot", type: "pass", ready: 1.80, reads: ["X", "Z", "Y", "H", "RB"],
    note: "Both outside receivers sell vertical routes, then turn back toward the sideline.",
    routes: { X: [[-21.5, 15.8], [-24.85, 12.15]], Z: [[21.5, 15.9], [24.9, 12.25]], Y: [[10.2, 11.8], [8.3, 28.5]], H: [[-10.3, 4.5], [4.4, 5.6]], RB: [[-4.6, -1.66], [-2.4, 2.6]] }
  },
  doublePost: {
    name: "Double Post", group: "shot", type: "pass", ready: 1.94, reads: ["H", "X", "Y", "RB", "Z"],
    note: "Two posts cross a deep defender's face at staggered depths, with a dig coming from the other side.",
    routes: { X: [[-21.6, 12], [-4.8, 29.5]], H: [[-10.3, 9.7], [2.1, 21.4]], Y: [[10.2, 11.7], [-3.75, 12.05]], Z: [[22, 18], [23, 29]], RB: [[-6.2, -2.8], [-14.5, 2.2]] }
  },
  yankee: {
    name: "Play-action Yankee", group: "action", type: "pass", needsBack: true, fake: 1, ready: 2.02, reads: ["Y", "X", "RB", "Z", "H"],
    note: "A run fake holds the linebackers while a deep over crosses below a post.",
    routes: { QB: [[-.6, -5.9], [-.3, -7.7]], Y: [[9.7, 8.25], [-5.5, 16.9], [-22.4, 21.5]], X: [[-21.6, 13.7], [-3.7, 29.7]], H: [[-10.4, 4.2], [7.5, 5.4]], Z: [[21.9, 14.8], [25, 11.6]], RB: [[-1.1, -4.5], [2.35, -3.55], [8.9, 1.55]] }
  },
  paLeak: {
    name: "Play-action TE Leak", group: "action", type: "pass", needsTE: true, fake: -1, ready: 1.75, releaseDelays: { Y: .64 }, reads: ["Y", "H", "Z", "RB", "X"],
    note: "The tight end delays his release and slips to the far flat behind the run fake.",
    routes: { QB: [[-.8, -5.25], [-2.7, -6.8], [3.75, -6.25]], Y: [[11, .1], [16.25, 2.45], [23.8, 3.6]], H: [[-8, 7.4], [12.25, 12.4]], X: [[-21.6, 12.2], [-4, 28.3]], Z: [[23.25, 9.4], [23.75, 27.5]], RB: [[-5.6, -2.85], [-8.45, .4]] }
  },
  bootLeft: {
    name: "Play-action Boot Left", group: "action", type: "pass", needsBack: true, fake: 1, ready: 1.83, reads: ["H", "Y", "X", "RB", "Z"],
    note: "Fake the run right and roll left, reading the flat and over route against the edge and flat defender.",
    routes: { QB: [[1, -5.7], [-.8, -7], [-7.1, -5.85], [-12, -3.7]], H: [[-12.1, .5], [-23.4, 2.6]], Y: [[8.2, 7.3], [-16.7, 12.2]], X: [[-21.7, 17.1], [-22.35, 28.5]], Z: [[21.5, 12.8], [4.5, 24.5]], RB: [[.75, -4.65], [5.9, -3.4], [7.4, 1.1]] }
  },
  rbScreen: {
    name: "RB Slip Screen", group: "screen", type: "pass", needsBack: true, ready: 1.13,
    screen: { target: "RB", escorts: ["LG", "C"], breakAt: .69 }, releaseDelays: { RB: .23 },
    reads: ["RB", "H", "Y", "X", "Z"],
    note: "The line invites the rush before two linemen release left in front of the back.",
    routes: { QB: [[.35, -8.25]], RB: [[-4.8, -5.35], [-9.8, -4.1], [-13.1, -3.05]], LG: [[-5.2, -.35], [-8.6, 1.85]], C: [[-3.8, -.5], [-6.75, 3.35]],
      X: [[-22.2, 15], [-22.4, 30]], H: [[-10.7, 8.4], [-4.5, 12.4]], Y: [[10.6, 12], [12.8, 26]], Z: [[22.1, 16], [22.1, 29.5]] }
  },
  bubble: {
    name: "Slot Bubble", group: "screen", type: "pass", ready: .67,
    screen: { target: "Y", escorts: ["Z"], breakAt: .14 }, reads: ["Y", "H", "RB", "X"],
    note: "The slot widens behind the line while the outside receiver takes the corner.",
    routes: { QB: [[.1, -5.3]], Y: [[12.25, -2.5], [20.5, -2.05]], Z: [[22.7, .4], [23.2, 4.1]],
      X: [[-21.8, 13], [-22.3, 29]], H: [[-10.55, 4.45], [-3.25, 7.2]], RB: [[-4.55, -2.45], [-9.4, .6]] }
  },
  tunnel: {
    name: "WR Tunnel Screen", group: "screen", type: "pass", ready: 1.10,
    screen: { target: "X", escorts: ["LT", "LG"], breakAt: .59 }, reads: ["X", "H", "RB", "Y", "Z"],
    note: "The receiver sells a stem and returns behind the line as two blockers release to his inside shoulder.",
    routes: { QB: [[-.4, -6]], X: [[-22.35, 1.15], [-20.4, -1.65], [-14.2, -2.0]], LT: [[-8.7, -.55], [-12.05, 2.4]], LG: [[-5.4, -.8], [-8.95, 2.75]],
      H: [[-11.25, 6.25], [-2.65, 11.45]], Y: [[9.6, 10.4], [11.5, 28.25]], Z: [[22.4, 15], [22.2, 29.7]], RB: [[1.7, -2.8], [7, .2]] }
  },
  duo: {
    name: "Duo", group: "run", type: "run", run: { shift: .12, duo: true, cut: [1.55, -1.35, 3.85],
      landmarks: { LG: [-1.45, 1.55], C: [-.35, 1.6], RG: [3.25, 1.55], RT: [4.4, 1.5] } },
    note: "Inside combinations create vertical movement. The back presses inside and reads the second level.",
    routes: { RB: [[-1, -4.75], [1.35, -2.25], [1.5, 2], [2.25, 9.7], [2.25, 29.5]], X: [[-21.9, 14]], H: [[-10.4, 8.4]], Y: [[10.35, 7.2]], Z: [[22.1, 14]] }
  },
  splitZone: {
    name: "Split Zone", group: "run", type: "run", needsTE: true, run: { shift: .9, combinations: "zone", cut: [2.6, .45, -2.45], block: ["Y"] },
    note: "The line steps right and the tight end sifts across to cut off the backside edge.",
    routes: { RB: [[-1.35, -4.95], [1.7, -2.85], [2.85, 1], [3.55, 10], [4.75, 29.5]], Y: [[6.15, -2.7], [-2.65, -2.35], [-7.7, .45]],
      X: [[-21.8, 12.7]], H: [[-10.7, 8.25]], Z: [[21.8, 13.75]] }
  },
  wideZoneLeft: {
    name: "Wide Zone Left", group: "run", type: "run", run: { shift: -2.5, combinations: "stretch", cut: [-7.4, -4.2, -10.9], cutAt: .94, block: ["X", "H"] },
    note: "The back stretches the front left and can bend inside, hit the designed lane or bounce outside.",
    routes: { RB: [[-5.4, -4.7], [-8.4, -2.5], [-9.2, 1.4], [-11.5, 10.5], [-12.2, 29.5]], X: [[-21.6, 2.7], [-21.1, 5.6]], H: [[-12, .95], [-13.1, 4]], Y: [[8.6, 6.3]], Z: [[22.1, 12]] }
  },
  trap: {
    name: "Guard Trap", group: "run", type: "run", run: { shift: -.16, landmarks: { C: [-.95, 1.65], RG: [4.15, 1.48], RT: [5.85, 1.8] } },
    note: "The left guard pulls across to trap the first inside defender on the right.",
    routes: { LG: [[-2.25, -1.55], [.35, -1.7], [3.4, .18]], RB: [[-1.45, -4.85], [.8, -2.1], [2.8, 2.1], [3.15, 12.1], [3.25, 29.5]],
      X: [[-21.75, 14]], H: [[-10.2, 6.8]], Y: [[10.2, 7]], Z: [[21.8, 13.4]] }
  },
  pinPull: {
    name: "Pin-and-Pull Left", group: "run", type: "run", run: { shift: -.47, block: ["H", "X"], landmarks: { LT: [-4, 1.65], RG: [.8, 1.85], RT: [4.8, 1.7] } },
    note: "Covered linemen pin inside. The center and left guard pull around them to lead.",
    routes: { LG: [[-3.1, -1.65], [-7.7, -1.7], [-10.45, .65]], C: [[-.80, -2.27], [-7.6, -2.40], [-10.45, -.12], [-11.8, 3]],
      RB: [[-3.7, -5.75], [-7.2, -5.05], [-10.45, -2.9], [-12, 1.9], [-13.5, 9.3], [-13.6, 29.5]], X: [[-21.8, 2.7], [-21, 5.2]], H: [[-12.8, .85], [-14.6, 3.7]], Y: [[10.1, 6.25]], Z: [[21.8, 14]] }
  },
  toss: {
    name: "Toss Sweep Right", group: "run", type: "run", run: { shift: 1.65, exchange: "pitch", cut: [11, 8.25, 14], cutAt: 1.03, block: ["Y", "Z"] },
    note: "An early pitch gives the back width while the tackle and tight end seal the edge and the receiver stalks the corner.",
    routes: { RT: [[5.6, -.64], [8, .2], [10, 2.5]], Y: [[12.35, .25], [15.4, 2.25]],
      RB: [[-.2, -6.2], [5.7, -5.55], [10.35, -3.45], [12.4, .25], [14.1, 9.6], [16.7, 29.5]],
      X: [[-21.65, 14]], H: [[-10.45, 8.65]], Z: [[21.5, 2.8], [21, 5.2]] }
  },
  rbDraw: {
    name: "RB Draw", group: "run", type: "run", run: { shift: .17, delay: .79, cut: [1.9, -.85, 4.1], cutAt: 1.02 },
    note: "The line shows pass first. The back takes a delayed handoff underneath the rush.",
    routes: { QB: [[.25, -6.25]], RB: [[-1.15, -5.8], [1.15, -2.1], [2.3, 2.1], [2.6, 10.35], [2.9, 29.5]],
      X: [[-22.3, 12]], H: [[-10.25, 6.75]], Y: [[9.75, 8]], Z: [[22.1, 12.5]] }
  },
  qbPower: {
    name: "QB Power Right", group: "run", type: "run", run: { shift: .38, combinations: "gap", carrier: "QB", direct: true, block: ["RB"], landmarks: { RT: [5.2, 1.85], RG: [2.8, 1.75] } },
    note: "The guard wraps through the gap for the quarterback. When a back is present, he leads toward the outside shoulder.",
    routes: { LG: [[-2.2, -1.56], [3.9, -1.58], [6.08, .94], [6.25, 3.3]], RB: [[-.8, -4.9], [4.1, -3.08], [7.95, -.26], [8.05, 1.6]],
      QB: [[1.4, -4.45], [4.5, -2.85], [6.05, .2], [6.9, 8.5], [8, 29.5]], X: [[-21.8, 12.6]], H: [[-10.3, 7.85]], Y: [[10.15, 8.25]], Z: [[22.15, 13.8]] }
  },
  stickNod: {
    name: "Stick Nod", group: "quick", type: "pass", ready: 1.53, reads: ["Y", "H", "RB", "Z", "X"],
    note: "The inside receiver shows a stick route, then climbs up the seam. The flat gives the QB a quick outlet.",
    routes: { X: [[-22, 9], [-15, 16]], H: [[-13.6, 3], [-21.3, 3.2]], Y: [[10.45, 6], [13, 6.35], [12.4, 18], [12.4, 27]],
      Z: [[22, 15], [23, 27]], RB: [[-.8, -3.2], [14.7, 1.55]] }
  },
  fadeOut: {
    name: "Fade / Quick Out", group: "quick", type: "pass", ready: 1.13, reads: ["Y", "Z", "H", "RB", "X"],
    note: "The outside fade clears space for the quick out. The QB can take the fade if the corner loses leverage.",
    routes: { X: [[-21.6, 5], [-15.8, 10]], H: [[-9.4, 6.7], [2.8, 7.8]], Y: [[10.2, 4.7], [19.2, 4.9]],
      Z: [[22.2, 9.4], [24.3, 25]], RB: [[-6, -3.9], [-15.1, 1.7]] }
  },
  curlFlat: {
    name: "Curl / Flat", group: "dropback", type: "pass", ready: 1.55, reads: ["Z", "Y", "H", "RB", "X"],
    note: "Stretch the flat defender with a curl above a quick outlet to the same sideline.",
    routes: { X: [[-21.8, 10], [-18.6, 8.25]], H: [[-10.4, 6.6], [5.6, 8.4]], Y: [[13.6, 2], [24, 2.5]],
      Z: [[21.5, 11.8], [18.9, 9.8]], RB: [[-4.2, -2.7], [-16.3, 1.8]] }
  },
  scissors: {
    name: "Scissors · Post / Corner", group: "shot", type: "pass", ready: 1.94, reads: ["Z", "Y", "H", "RB", "X"],
    note: "The outside post and inside corner cross on the same side to stretch the deep coverage.",
    routes: { X: [[-21.7, 11], [-17.4, 9]], H: [[-10.7, 5.7], [5.7, 6.4]], Y: [[10.1, 10.3], [24, 22.2]],
      Z: [[21.8, 12.25], [8.4, 27.5]], RB: [[-6, -3.6], [-14.6, 1.4]] }
  },
  meshSit: {
    name: "Mesh Sit", group: "dropback", type: "pass", ready: 1.49, reads: ["X", "H", "Y", "RB", "Z"],
    note: "Two shallow crossers pull traffic underneath. The backside receiver settles in the middle behind them.",
    routes: { X: [[-21.1, 9.25], [-7.4, 11.4], [-4, 10.35]], H: [[-10.6, 4.4], [17.1, 4.9]],
      Y: [[10.1, 5.8], [-14.7, 6.15]], Z: [[22, 13], [23.1, 28.2]], RB: [[-7, -4], [-19.5, -1.2]] }
  },
  sailLeft: {
    name: "Sail Left", group: "dropback", type: "pass", ready: 1.62, reads: ["H", "RB", "X", "Y", "Z"],
    note: "A vertical clear-out, intermediate sail and swing create three levels to the left sideline.",
    routes: { X: [[-22.8, 11.2], [-24.4, 29.4]], H: [[-10.9, 9.1], [-16, 12.1], [-24.3, 13.8]],
      Y: [[10.2, 6.6], [-7, 8.2]], Z: [[21.8, 11.2], [19.7, 8.5]], RB: [[-7.25, -3.1], [-18, 1], [-23.5, 2.4]] }
  },
  switchVerts: {
    name: "Switch Verticals", group: "shot", type: "pass", ready: 1.92, reads: ["Z", "Y", "H", "X", "RB"],
    note: "The right-side receivers exchange lanes before climbing vertically. The backside pair stretch the other seam.",
    routes: { X: [[-22.1, 13], [-22.75, 30]], H: [[-9.2, 8.25], [-8.85, 28]], Y: [[13.1, 2.45], [21.9, 7.7], [22.4, 29.5]],
      Z: [[18.95, 3.85], [12, 8.1], [12.2, 30]], RB: [[-7.5, -2.8], [-14.7, 1.4]] }
  },
  splitFlowBoot: {
    name: "Split Flow Boot Right", group: "action", type: "pass", needsTE: true, needsBack: true, fake: -1, ready: 1.78,
    reads: ["Y", "H", "Z", "RB", "X"], releaseDelays: { Y: .36 },
    note: "The back sells the run left. The QB boots right with the tight end in the flat and a crosser behind him.",
    routes: { QB: [[-1.05, -5.2], [2.4, -6.35], [8.65, -5.25]], RB: [[-7.2, -3.8], [-13.1, -1.05]],
      X: [[-21.75, 10], [-12, 19]], H: [[-10.55, 7.2], [16.3, 11.55]], Y: [[13, 1], [23.7, 3.5]],
      Z: [[22.7, 13.2], [24, 27.3]] }
  },
  middleScreen: {
    name: "RB Middle Screen", group: "screen", type: "pass", needsBack: true, ready: 1.18,
    reads: ["RB", "H", "Y", "Z", "X"], screen: { target: "RB", escorts: ["LG", "C", "RG"], release: .56 },
    releaseDelays: { RB: .31 },
    note: "The back releases inside the rush. Both guards and the center set up the lane in front of the catch.",
    routes: { QB: [[0, -7.15], [.6, -8.1]], X: [[-21.9, 12], [-22.2, 24]], H: [[-10.7, 7.2], [7.1, 9.5]],
      Y: [[11.1, 10.7], [14, 23]], Z: [[22, 11.8], [23.8, 24]], RB: [[-1.8, -3.18], [1.7, -1.35]],
      LG: [[-2.1, -.3], [-3.2, 5.3]], C: [[.55, .1], [1.1, 5.6]], RG: [[3.2, .2], [5, 4.7]] }
  },
  buckSweep: {
    name: "Buck Sweep Right", group: "run", type: "run", needsTE: true,
    run: { shift: .34, block: ["Y", "Z"], landmarks: { RT: [4.1, 1.55], C: [.15, 1.55], Y: [7.5, 1.9] } },
    note: "The playside guard kicks the edge and the backside guard wraps up inside him. The back follows their track.",
    routes: { QB: [[.6, -4.7], [1.7, -4.45]], RB: [[-.8, -4.9], [5.4, -4.25], [9.25, -1.85], [10.35, 3.1], [12.85, 27]],
      RG: [[2.55, -1.66], [6.6, -1.72], [10.15, .95]], LG: [[-2.1, -2.15], [5.1, -2.17], [8.8, .08], [9.8, 3.15]],
      Y: [[8.8, 1.15], [7.8, 3.4]], Z: [[20.4, 3.15]], H: [[-11.5, 7]], X: [[-22, 12]] }
  },
  counterRight: {
    name: "GT Counter Right", group: "run", type: "run", run: { counter: true, shift: .55, combinations: "gap", block: ["Y"], landmarks: { RT: [5.15, 1.35], RG: [.75, 1.65] },
      downBlocks: { RT: [3.9, 1.5], C: [-1.35, 1.35] } },
    note: "The backside guard kicks and the backside tackle wraps. The back takes a counter step and reads their blocks.",
    routes: { LG: [[-2.1, -1.52], [4.65, -1.52], [7.5, .68]], LT: [[-4.55, -2.05], [4.1, -2.04], [6.55, .12], [6.75, 2.95]],
      RB: [[-3.95, -5.15], [-.1, -4.9], [4.85, -3.68], [6.7, -.36], [7.15, 8], [8.3, 29.5]],
      Y: [[10.9, 1.3], [12.7, 3.6]], X: [[-22, 12]], H: [[-11, 8]], Z: [[22, 15]] }
  },
  powerLeft: {
    name: "Power Left", group: "run", type: "run", run: { shift: -.52, combinations: "gap", block: ["H"], landmarks: { LT: [-3.65, 1.55], LG: [-1.35, 1.4] } },
    note: "The right guard pulls through the left gap. The slot sets the outside block so the runner can get downhill.",
    routes: { RG: [[2.1, -1.61], [-4.35, -1.61], [-6.7, .86], [-6.9, 3]],
      H: [[-10.2, 1.15], [-9.5, 3.25]], RB: [[-3.45, -4.85], [-5.2, -3.4], [-6.45, -.65], [-6.9, 5], [-8.15, 29.5]],
      X: [[-21.9, 13]], Y: [[11.2, 7]], Z: [[22, 12]] }
  },
  wham: {
    name: "Wham Right", group: "run", type: "run", needsTE: true, defaultFormation: "wingLeft",
    run: { shift: .42, block: ["H"], landmarks: { RT: [5.8, 1.65], RG: [3.6, 1.75], C: [-1.4, 2.5] }, cut: [1.25, 2.55, -.55], cutAt: .74 },
    note: "A wing comes across the formation to trap the inside defender as the center works to the second level.",
    routes: { H: [[-8.4, -2.6], [-6.2, -2.9], [-1.85, -2.33], [-1.4, .74]],
      RB: [[-1.35, -4.5], [.25, -2.6], [1.4, .35], [1.95, 8], [2.35, 29.5]], X: [[-22.1, 14]], Y: [[10.9, 9]], Z: [[22, 14]] }
  },
  qbCounter: {
    name: "QB Counter Left", group: "run", type: "run",
    run: { shift: -.55, combinations: "gap", carrier: "QB", direct: true, block: ["H"], landmarks: { LT: [-3.7, 1.4], LG: [-1.3, 1.4] } },
    note: "The quarterback follows the right guard and tackle into the left-side lane after a counter step.",
    routes: { QB: [[1.25, -5.25], [-.75, -5.4], [-4.65, -3.7], [-6.62, -.34], [-7.1, 7.3], [-8, 29.45]],
      RG: [[2.1, -1.5], [-4.45, -1.5], [-7.62, .65]], RT: [[4.55, -2.15], [-4.1, -2.11], [-6.6, .12], [-6.9, 3]],
      H: [[-11.1, 1.2], [-13.6, 3.9]], RB: [[1.65, -4.35], [9.8, -.45]], X: [[-22, 15]], Y: [[11, 10]], Z: [[22.3, 15]] }
  },
  pistolLead: {
    name: "Pistol I Lead", group: "run", type: "run", needsFB: true, defaultFormation: "pistolI",
    run: { shift: .46, block: ["H", "Y"], landmarks: { LT: [-4.7, 1.65], RG: [2.8, 1.5], RT: [5.3, 1.65] } },
    note: "In 21 personnel, the fullback inserts off the right tackle and the tailback follows him through the lane.",
    routes: { H: [[-8.3, -.4], [-5.7, 4.85], [-5.35, 7.45]], RB: [[-1.7, -4.6], [2, -2.2], [2.15, 2.5], [3.2, 11], [3.7, 31.1]],
      Y: [[11.8, 1.35], [13, 3.8]], X: [[-21.8, 13]], Z: [[22.45, 13]] }
  }
};
