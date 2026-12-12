import { FOOTBALL_REFERENCES as source } from "./football-references.js?rev=76";

const at = (...points) => () => points;
const stem = (depth, endX, endY, release = 0) => x => [[x + release, depth], [endX, endY]];
const go = (depth = 29, release = 0) => x => [[x + release, 8], [x + release, depth]];
const sit = depth => x => [[x, depth], [x - Math.sign(x) * .8, depth - .75]];

const pass = (name, group, ready, reads, note, routes, settings = {}) => ({
  name, group, type: "pass", ready, reads, note, routes, ...settings
});
const rush = (name, note, run, routes, settings = {}) => ({ name, group: "run", type: "run", note, run, routes, ...settings });

const rightTrips = { X: go(24), Z: go(28) };
const twoSideClear = { X: go(26), Z: go(27) };

const meshRail = pass("Mesh Rail", "dropback", 1.53, ["RB", "Y", "H", "X", "Z"],
  "Alert the back on the rail. Read the shallow crossers against man and the sit over the ball against zone.",
  { Z: go(27), X: stem(8, -2, 7.2), H: stem(4.15, 15, 5), Y: stem(5.35, -17, 5.9),
    RB: at([-7.6, -2.6], [-16.8, .15], [-18.3, 10], [-18.3, 24]) },
  { needsBack: true, reference: source.eaglesMesh });
const cross = pass("95 Y-Cross", "dropback", 1.68, ["Z", "Y", "X", "H", "RB"],
  "Alert the outside go. Y climbs across the field behind the linebackers, with a backside dig and an outlet underneath.",
  { Z: go(), Y: at([5.7, 5.2], [-3, 12], [-19.7, 17.6]), X: stem(13, -8.2, 14.5), H: stem(2.25, -22.8, 2.5),
    RB: at([.8, -3.5], [8.9, .95], [13, 1.3]) },
  { reference: source.airRaid });
const shallow = pass("Shallow Drive", "dropback", 1.42, ["H", "Y", "RB", "X", "Z"],
  "The shallow crosses the linebackers' face. The dig works behind them if they drive downhill.",
  { X: go(), Z: stem(11, 12, 20), H: stem(3.3, 17.1, 4.1), Y: stem(10.8, -5.8, 11.4), RB: at([-7, -1.6], [-13.7, 1.55]) },
  { reference: source.eaglesDrive });
const doubleStick = pass("Double Stick", "quick", 1.10, ["H", "Y", "RB", "X", "Z"],
  "The QB can work either inside sit route. Outside receivers hold width and the back gives a quick outlet.",
  { X: go(24, -.75), Z: go(24, .75), H: sit(5.7), Y: sit(6.2), RB: at([.25, -2.5], [0, 2.5], [0, 4.2]) });
const inside = rush("Inside Zone Cutback", "Press the frontside guard. The back can bang it inside or bend behind the nose if the defense overflows.",
  { shift: .74, combinations: "zone", cut: [2.42, -.8, 4.55] },
  { RB: at([-1.5, -3.85], [1.8, -.8], [2.25, 4.25], [3.65, 14], [4.6, 29]), X: go(12), H: go(9), Y: go(9), Z: go(12) },
  { reference: source.eaglesZone });
const draw = rush("QB Draw", "Show pass, then follow the crease beside the center.", { shift: .16, carrier: "QB" },
  { QB: at([0, -4.8], [.9, -1.4], [2.6, 4.2], [3.7, 14], [4.4, 28]), X: go(14), H: go(11), Y: go(13), Z: go(16), RB: go(13) });

const tripsStick = pass("Trips Stick", "quick", 1.12, ["H", "Y", "X", "Z", "RB"],
  "No. 3 sits over the hook and No. 2 widens to the flat. Take the backside slant if the defense overplays trips.",
  { ...rightTrips, X: stem(3.1, -10.5, 10.5), Y: stem(1.75, 22.8, 2.45), H: sit(5.8),
    RB: at([-6.1, -1.7], [-13, 1.5]) });
const tripsSail = pass("Trips Sail", "dropback", 1.61, ["Y", "H", "Z", "X", "RB"],
  "No. 1 clears deep. Read the sail route over the flat, with the backside dig coming across late.",
  { ...rightTrips, X: stem(12, -5, 13), Y: at([12.9, 10.2], [21.7, 14.7]), H: at([8.1, 1.4], [20.1, 3.3]), RB: at([-7, -.95], [-11.2, 1.1]) });
const tripsVerts = pass("Trips Four Verticals", "shot", 1.84, ["H", "Y", "Z", "X", "RB"],
  "No. 3 bends across the post safety. The outside go routes and the other seam stretch the top of the coverage.",
  { ...rightTrips, H: at([5.9, 8.6], [-1.3, 21], [-4.2, 29]), Y: stem(9.5, 11.2, 29), RB: at([-7, -1.4], [-13, 2.3]) },
  { reference: source.airRaidBasics });
const tripsSnag = pass("Trips Snag", "quick", 1.29, ["Y", "H", "Z", "X", "RB"],
  "No. 2 settles inside, No. 3 runs to the flat and No. 1 takes the corner. Read the flat defender.",
  { X: stem(4, -11, 12), Z: x => [[x - 2, 6.5], [23.3, 15.3]], Y: at([9.3, 4.8], [8.7, 5.2]),
    H: at([7.8, .55], [19.9, 2.5]), RB: at([-5.9, -1.4], [-10.3, 1.5]) });
const tripsScreen = pass("Trips Bubble Screen", "screen", .94, ["Y", "X", "H", "RB"],
  "No. 2 bubbles behind the line. No. 1 gets the corner and No. 3 leads to the apex defender.",
  { X: stem(3.5, -12, 10.2), Z: at([21.15, .25], [21.8, 3.5]), H: at([9.7, -.8], [14.5, 2.35]),
    Y: at([14.9, -2.8], [18.8, -2.4], [25, 1.45]), RB: at([-4.65, -2.9], [-8.2, 1.25]) },
  { screen: { target: "Y", escorts: ["Z", "H"], breakAt: .13 } });
const tripsBubbleRpo = rush("Inside Zone Bubble RPO",
  "Read the trips-side apex at the mesh. Give inside zone when he stays wide or the bubble is covered. Pull and throw behind the line when he steps into the fit.",
  { ...inside.run, block: ["Z"] },
  { ...inside.routes, QB: at([-.8, -4]), Y: at([14.4, -2.95], [22.2, -2.65], [25.1, -2.4]),
    Z: x => [[x, .9], [x + .85, 2.1]] },
  { rpo: { target: "Y" }, reference: source.bubbleRpo });
const tripsReadBubble = rush("Zone Read Bubble RPO",
  "Leave the trips-side edge and apex unblocked. Give inside zone away from trips if the edge holds. If he closes on RB, read the apex for the QB keeper or the bubble.",
  { ...tripsBubbleRpo.run, shift: -.74, cut: [-2.42, .8, -4.55], read: "RE" },
  { ...tripsBubbleRpo.routes, QB: at([3.8, -4.25], [6.8, -2.9], [8.6, 1.7], [10.15, 10.5], [11.4, 29]),
    RB: at([1.35, -4.85], [-1.35, -4.3], [-2.7, -.65], [-3.6, 7.1], [-4.65, 28.5]) },
  { rpo: { target: "Y" }, reference: source.bubbleRpo });
const readBubbleSpots = { RB: [2.35, -5.1] };
const tripsGlance = rush("Inside Zone Glance RPO",
  "Run inside zone toward trips. Leave the backside linebacker for the QB. If he fits downhill and the glance opens behind him, pull and throw. Give if he holds or help closes the window.",
  inside.run,
  { ...inside.routes, QB: at([-.8, -4]), X: stem(5, -4.3, 13) },
  { rpo: { target: "X", route: "glance" }, reference: source.glanceRpo });
const glanceSpots = { X: [-13.5, -.35], RB: [-3.2, -5.2] };

const bunchSpot = pass("Bunch Spot", "quick", 1.22, ["H", "Y", "Z", "X", "RB"],
  "The middle receiver sits at the spot, the inside receiver runs to the flat and the point takes the corner.",
  { X: stem(3.5, -10, 13), Z: stem(8.2, 23.7, 14.8), H: at([10.9, 4.65], [10.4, 5.1]),
    Y: at([9.6, .2], [18.8, 1.4], [24.1, 2.65]), RB: at([-6.6, -.25], [-11.6, 1.9]) });
const bunchReturn = pass("Bunch Pivot", "quick", 1.29, ["H", "Y", "X", "Z", "RB"],
  "The middle receiver sells the shallow, plants and returns outside. The inside receiver clears opposite at a slightly higher depth.",
  { X: stem(9.4, -23.8, 10.9), Z: go(26, 2.6), H: at([10.5, 3.65], [8.65, 4], [15.4, 4.55], [21.55, 4.6]),
    Y: at([7.8, 5.2], [-18.4, 6.1]), RB: at([-6.8, -1.3], [-12.8, 1.8]) });
const bunchMesh = pass("Bunch Mesh Sit", "dropback", 1.50, ["H", "X", "Y", "RB", "Z"],
  "The backside receiver meshes underneath the bunch crosser. Y settles beyond the mesh and the point clears over the top.",
  { X: stem(3.8, 18, 4.75), H: at([10.4, 5.25], [-17.4, 6.3]), Y: at([7.8, 7.75], [1.5, 9.35], [.35, 8.7]),
    Z: go(28, 4.4), RB: at([-7, -.8], [-13.3, 1.8]) }, { reference: source.eaglesMesh });
const bunchSwitch = pass("Bunch Switch Verticals", "shot", 1.82, ["H", "Z", "Y", "X", "RB"],
  "The point releases inside and the middle receiver crosses behind him to the outside. Check the seam first when the corner widens.",
  { X: go(), Z: at([11.3, 3.65], [8.4, 9.8], [8.75, 28.9]), H: at([14.5, 1.3], [21.6, 7.7], [22.7, 28.5]),
    Y: stem(8, -2.65, 20), RB: at([-7.4, -.75], [-12.4, 1.6]) });
const bunchFlood = pass("Bunch Flood", "dropback", 1.60, ["H", "Y", "Z", "X", "RB"],
  "The point takes the outside third high, the middle runs the intermediate out and the inside receiver stretches the flat.",
  { X: stem(12, -3.7, 14.6), Z: go(28, 6), H: at([12, 9.25], [14.7, 12.3], [23, 13.1]),
    Y: at([10.8, 1.9], [20.45, 3]), RB: at([-6.5, -.9], [-10.8, 1.15]) });

const gt = rush("GT Counter", "The backside guard kicks the first edge threat and the tackle wraps for the linebacker. The back takes a counter step behind both pullers.",
  { counter: true, shift: .57, combinations: "gap", landmarks: { RT: [5.15, 1.35], RG: [.85, 1.65] }, downBlocks: { RT: [3.9, 1.5], C: [-1.3, 1.4] } },
  { LG: at([-2.1, -1.6], [4.5, -1.58], [8.05, .65]), LT: at([-4.55, -2.15], [4.05, -2.12], [6.3, .05], [6.85, 3.75]),
    RB: at([-2.3, -5.7], [.55, -4.65], [4.8, -3.1], [6.75, -.4], [7.6, 8.5], [9.4, 29.75]),
    X: go(12), H: go(10), Y: go(11), Z: go(14) },
  { runBlocks: { LG: "kick", LT: "wrap" }, reference: source.oklahomaCounter });
const qbCounter = rush("QB GT Counter", "The quarterback shows the backfield fake, then follows the guard and tackle. The back widens opposite the two pullers.",
  { ...gt.run, carrier: "QB", direct: true },
  { ...gt.routes, RB: at([-5.6, -4.4], [-10.8, -1.1]), QB: at([-1.15, -4.85], [.6, -4.86], [4.65, -3.05], [6.65, -.3], [7.4, 8.6], [9.2, 29.4]) },
  { runBlocks: gt.runBlocks, reference: source.eaglesCounter });
const wide = rush("Wide Zone", "The back presses outside the tackle and reads bounce, bang or bend. The line reaches and works its zone combinations.",
  { shift: 2.52, combinations: "stretch", cut: [10.1, 6.35, 13.75], cutAt: 1.02, block: ["Y"] },
  { RB: at([.1, -5.2], [5.45, -4.42], [9.7, -2], [12, 2.65], [14.5, 12], [15.6, 29.5]),
    Y: at([8.65, -.25], [10.25, 3.1]), X: go(13), H: go(11), Z: go(14) }, { reference: source.shanahanRun });
const read = rush("Zone Read", "The QB keys the unblocked backside edge. Give the inside run when he holds outside. Keep when he closes on the back.",
  { ...inside.run, cut: [3.75, 1.6, 5.65], read: "LE" },
  { ...inside.routes, QB: at([-3.7, -3.9], [-7.45, -1.8], [-9.6, 2.7], [-10.9, 10.7], [-11.3, 29.4]) });
const split = rush("Split Zone", "The line zones away from the wing. The wing sifts behind the line and cuts off the backside edge.",
  { shift: .88, combinations: "zone", cut: [2.55, .7, 4.9], block: ["Y"] },
  { ...inside.routes, Y: at([4.85, -2.1], [-3.4, -2.33], [-6.9, -.3], [-7.35, 1.1]) },
  { needsTE: true, runBlocks: { Y: "sift" } });
const wham = rush("Wham", "The wing traps an interior defender while the line climbs. The back hits inside the down blocks.",
  { shift: -.25, block: ["Y"], landmarks: { LT: [-5.45, 1.5], LG: [-3.6, 1.65], C: [1.55, 2.4] }, cut: [-1.3, -2.5, .6] },
  { ...inside.routes, Y: at([4.8, -2.05], [1.75, -2.3], [1.45, .75]), RB: at([-2.5, -4.3], [-1.6, -2.4], [-1.4, .65], [-1.6, 9], [-2.3, 29]) },
  { needsTE: true, runBlocks: { Y: "sift" } });
const power = rush("Wing Power", "The wing kicks the edge and the backside guard wraps. The back presses the wing's inside hip.",
  { shift: .47, combinations: "gap", block: ["Y"], landmarks: { RT: [4, 1.5], RG: [1.45, 1.45] } },
  { ...inside.routes, Y: at([7.2, -.85], [8.65, .65], [9.15, 1.5]), LG: at([-2.1, -1.63], [4.55, -1.63], [6.85, .35], [6.9, 3.7]),
    RB: at([-1.15, -4.73], [3, -3.75], [6.45, -.65], [6.95, 5.4], [8.55, 29.4]) },
  { needsTE: true, runBlocks: { LG: "wrap", Y: "kick" } });
const toss = rush("Toss Crack", "The slot seals the first support player inside. The tackle leads to the perimeter for the pitched back.",
  { shift: 2.55, combinations: "stretch", exchange: "pitch", block: ["H"], cut: [13.1, 16.2, 9.8], cutAt: 1.05 },
  { X: go(12), Z: go(12), Y: go(10), H: at([2.45, .65], [2.95, 3.45]),
    RT: at([5.6, -1.37], [9.05, -.86], [12.7, 1.15], [13.7, 3.45]),
    RB: at([.85, -5.75], [7.9, -4.65], [13.8, -1.45], [15.75, 3.37], [17.5, 27.5]) },
  { runBlocks: { RT: "reach", H: "standard" } });
const boot = pass("Wide Zone Boot Flood", "action", 1.85, ["Y", "H", "Z", "RB", "X"],
  "Sell wide zone left and boot right. Read the intermediate out over the shallow crossing route, with the outside receiver clearing deep.",
  { X: stem(12, 2.85, 20.7), Z: go(29, 1.2), Y: stem(8.75, 22.8, 12.5),
    H: at([-5.1, 1.85], [6, 3.5], [18.1, 4.15]),
    RB: at([-4.5, -4.1], [-8.8, -2.3], [-9.55, 1.5]),
    QB: at([-1.6, -5.6], [.7, -7.1], [7.2, -6.85], [10.8, -5.15]) },
  { needsBack: true, fake: -1, reference: source.shanahanRun });
const leak = pass("Split Flow TE Leak", "action", 1.84, ["Y", "H", "Z", "RB", "X"],
  "The tight end shows a sift block, then releases across the formation behind the flow. A deep route clears his exit.",
  { X: stem(11.2, -4.45, 19.9), Z: go(29, .8), H: stem(5, 19.2, 8.9),
    Y: at([4.5, -1.6], [-3.2, -1.18], [-8.55, .65], [-18.1, 5.35]), RB: at([.85, -4.55], [7.55, -1.15]),
    QB: at([1.5, -5.5], [-.15, -6.35], [-7.8, -5.45]) },
  { needsTE: true, fake: 1, releaseDelays: { Y: .20 } });
const yankee = pass("Play-action Yankee", "action", 2.14, ["Z", "X", "H", "RB", "Y"],
  "The post crosses the deep safety's face. The deep over works behind the linebackers into the window below it.",
  { Z: stem(12.4, -4.7, 29.2), X: at([-15.7, 12.75], [-9.55, 15.2], [17.4, 20.9]),
    H: stem(2.2, -15.8, 3.45), Y: go(10), RB: at([2.3, -4.25], [7.8, -2.05], [9.5, 1.4]),
    QB: at([.85, -5.4], [-.05, -7.1], [-.3, -8.35]) },
  { fake: 1, needsBack: true });
const chipFlood = pass("TE Chip Sail", "dropback", 1.82, ["Y", "H", "Z", "X", "RB"],
  "The attached tight end helps the tackle against the edge, then releases up to the sail window above the flat.",
  { X: stem(12, -3.7, 14.9), Z: go(29), Y: at([7.15, 5.95], [8.55, 9.9], [19.4, 13.7]),
    H: at([10.15, 1.8], [20.5, 2.55]), RB: at([-7.05, -.65], [-13.1, 1.85]) },
  { needsTE: true, chips: { Y: "auto" } });
const middleScreen = pass("RB Middle Screen", "screen", 1.24, ["RB", "Y", "H", "Z", "X"],
  "Let the rush past the guards. Both guards and the center release in front of the back.",
  { ...twoSideClear, H: stem(6.35, 9.6, 8.55), Y: go(24), QB: at([0, -6.75], [.6, -7.8]),
    RB: at([-1.65, -3.7], [1.3, -1.45]), LG: at([-2, -.32], [-3.3, 4.3]), C: at([.7, .12], [1.3, 5.9]), RG: at([3.15, -.2], [5, 4.65]) },
  { needsBack: true, screen: { target: "RB", escorts: ["LG", "C", "RG"], release: .56 }, releaseDelays: { RB: .28 } });
const insert = rush("Fullback Insert Zone", "The fullback inserts through the frontside B gap. The back presses that track and reads the fullback's leverage.",
  { shift: .47, combinations: "zone", block: ["H", "Y"], cut: [3.7, 1.3, 5.25], cutAt: 1.08 },
  { X: go(13), Y: at([7.1, .5], [7.45, 2.2]), Z: go(12), H: at([1.4, -2.65], [3.15, -.1], [3.75, 3.7]),
    RB: at([.6, -5.95], [2.35, -3.6], [3.35, -.4], [4.8, 8.7], [7, 29]) },
  { needsFB: true, runBlocks: { H: "lead" } });
const leadWide = rush("Fullback Lead Wide Zone", "The fullback leads the perimeter while the line reaches. The tailback reads the edge and can cut back inside the lead.",
  { ...wide.run, block: ["H", "Y"] },
  { ...wide.routes, H: at([3.3, -3.9], [7.5, -1.25], [10.1, .7], [12, 3.45]),
    RB: at([1.4, -6.15], [5.1, -4.95], [9.3, -2.9], [11.65, .5], [13.75, 5.6], [15.8, 29.4]) },
  { needsFB: true, runBlocks: { H: "lead" }, reference: source.shanahanRun });
const fbFlat = pass("Play-action Fullback Flat", "action", 1.67, ["Y", "H", "Z", "X", "RB"],
  "The run fake holds the linebackers. The fullback leaks into the flat underneath the tight end's over route.",
  { X: stem(13, -8, 23), Z: go(29), Y: at([6.65, 6.6], [16.2, 11.4], [23.25, 12.7]),
    H: at([2.6, -2.2], [9.6, .15], [19.9, 1.9]), RB: at([-2.25, -4.4], [-7.1, -2.9], [-11.3, 1.1]),
    QB: at([-.95, -4.65], [-.4, -6.55], [5.4, -6.55], [8.8, -5.75]) },
  { needsFB: true, fake: -1, releaseDelays: { H: .14 }, reference: source.shanahanRun });

const emptyStick = pass("Empty Stick Spacing", "quick", 1.10, ["Y", "RB", "H", "X", "Z"],
  "The innermost trips receiver sits, No. 2 widens and the backside pair works curl-flat. All five spread the underneath coverage.",
  { X: sit(8.25), Z: go(27), Y: sit(5.7), RB: stem(1.85, 23.4, 3), H: stem(2.05, -21.9, 3.45) });
const emptyVerts = pass("Empty Four Verticals", "shot", 1.88, ["Y", "RB", "H", "Z", "X"],
  "No. 3 bends under the post safety. Two outside clears and a second seam keep the deep defenders spread.",
  { X: go(29), Z: go(29), RB: stem(10.5, 13.4, 29), Y: at([7.1, 7.6], [1.75, 18.4], [-3.05, 29]),
    H: stem(3.1, -20.85, 3.8) }, { reference: source.airRaidBasics });
const emptyMesh = pass("Empty Mesh Return", "dropback", 1.42, ["H", "RB", "Y", "X", "Z"],
  "The mesh comes from opposite slots. No. 3 can settle beyond the crossing point if the underneath defenders widen.",
  { ...twoSideClear, H: stem(4.15, 18.75, 5.0), RB: stem(5.25, -17.6, 6), Y: at([5.4, 8.75], [2.45, 9.4], [1.7, 8.8]) },
  { reference: source.eaglesMesh });
const emptyBunchSpot = pass("Empty Bunch Spot", "quick", 1.12, ["RB", "Y", "H", "Z", "X"],
  "The middle receiver settles in the spot and the inside receiver runs to the flat. Both backside receivers give the QB a quick answer.",
  { X: stem(3.85, -13.5, 10.75), H: stem(1.85, -22.5, 2.9), Z: stem(7.45, 23.6, 14.3),
    RB: at([10.8, 4.7], [10.7, 5.05]), Y: at([9.6, .2], [18.9, 1.65], [24.15, 2.65]) });
const emptyBunchSwitch = pass("Empty Bunch Switch", "shot", 1.79, ["RB", "Z", "Y", "X", "H"],
  "The point switches inside across the middle receiver's outside release. The innermost receiver runs the intermediate dig.",
  { X: go(28), H: stem(2.5, -22.4, 4.5), Z: at([11.0, 3.5], [8.6, 10.4], [8.75, 28.5]),
    RB: at([14.8, 1.1], [21.4, 7.7], [22.7, 28.5]), Y: at([7.6, 10.1], [1.8, 10.9], [-5.3, 11.4]) });
const emptyBunchReturn = pass("Empty Bunch Pivot", "quick", 1.25, ["RB", "Y", "H", "Z", "X"],
  "The middle receiver pivots away from inside leverage. The inside receiver continues across to separate the two routes.",
  { X: go(25), H: sit(6.1), Z: go(26, 4.3), RB: at([10.3, 3.65], [8.5, 4], [15.2, 4.55], [21.55, 4.75]),
    Y: stem(5.4, -13.6, 6.35) });
const tunnel = pass("Empty Tunnel Screen", "screen", 1.08, ["Z", "X", "Y", "RB", "H"],
  "The point steps upfield, then returns behind the line as the slot and tackle release to block.",
  { Z: at([14.2, 1.15], [12.75, -.9], [8.55, -.5], [10.7, 5.75]), RB: at([13.2, -1], [14.95, 2.8]),
    RT: at([5.55, -.25], [8.05, 2.15]), X: go(25), H: sit(5.4), Y: go(17) },
  { screen: { target: "Z", escorts: ["RT", "RB"], breakAt: .37 } });

const doubles = { MeshRail: meshRail, YCross: cross, DoubleStick: doubleStick, Drive: shallow, Inside: inside, QBGT: qbCounter, MiddleScreen: middleScreen };
const trips = { Stick: tripsStick, Snag: tripsSnag, Sail: tripsSail, YCross: cross, Verts: tripsVerts, Bubble: tripsScreen, Inside: inside, GT: gt };
const bunch = { Spot: bunchSpot, Pivot: bunchReturn, Mesh: bunchMesh, Switch: bunchSwitch, Flood: bunchFlood, GT: gt, Toss: toss };
const tight = { Drive: shallow, Yankee: yankee, BootFlood: boot, MeshRail: meshRail, WideZone: wide, Toss: { ...toss, routes: { ...toss.routes, H: at([3, -2.25], [6, 1], [8.1, 2.65]) } } };
const wing = { SplitZone: split, Power: power, Wham: wham, YLeak: leak, ChipSail: chipFlood, Boot: boot, WideZone: wide };
const pistol = { Read: read, GT: gt, QBGT: qbCounter, WideZone: wide, Boot: boot, Mesh: meshRail, Screen: middleScreen };
const pistolTrips = { Read: read, Counter: gt, QBGT: qbCounter, Stick: tripsStick, Sail: tripsSail, Verts: tripsVerts, Screen: tripsScreen };
const pistolI = { Insert: insert, LeadWide: leadWide, GT: gt, FBFlat: fbFlat, Yankee: yankee, Screen: middleScreen };
const ace = { Wide: wide, Split: split, GT: gt, Boot: boot, Leak: leak, Yankee: yankee, Screen: middleScreen };
const iRight = { Insert: insert, LeadWide: leadWide, Counter: gt, FBFlat: fbFlat, Yankee: yankee, Leak: leak };
const empty = { Stick: emptyStick, Mesh: emptyMesh, FourVerticals: emptyVerts, Draw: draw,
  Snag: { ...emptyBunchSpot, name: "Empty Snag", routes: { ...emptyBunchSpot.routes, RB: stem(1.75, 22.6, 2.7), Y: sit(5.1) } } };
const emptyBunch = { Spot: emptyBunchSpot, Switch: emptyBunchSwitch, Pivot: emptyBunchReturn,
  Tunnel: tunnel, Mesh: emptyMesh, Draw: draw };

const flips = { X: "Z", Z: "X", LT: "RT", RT: "LT", LG: "RG", RG: "LG", LE: "RE", RE: "LE" };
const wingSpots = { X: [-20, -.35], H: [8.75, -1.5], Y: [6.3, -.35], Z: [19.2, -1.45] };

function formationCalls(prefix, formation, calls, options = {}) {
  const { mirrored = false, swaps = {}, personnel, spots } = options;
  const direction = mirrored ? -1 : 1;
  const slot = id => mirrored ? swaps[id] || flips[id] || id : id;
  const keyed = (record, translate = value => value) => record && Object.fromEntries(
    Object.entries(record).map(([id, value]) => [slot(id), translate(value)])
  );
  const point = ([x, y]) => [x * direction, y];
  return Object.fromEntries(Object.entries(calls).map(([id, call]) => {
    const run = call.run && {
      ...call.run, shift: call.run.shift * direction,
      read: call.run.read && slot(call.run.read),
      block: call.run.block?.map(slot),
      cut: call.run.cut?.map(x => x * direction),
      landmarks: keyed(call.run.landmarks, point),
      downBlocks: keyed(call.run.downBlocks, point)
    };
    const screen = call.screen && { ...call.screen, target: slot(call.screen.target), escorts: call.screen.escorts.map(slot) };
    const rpo = call.rpo && { ...call.rpo, target: slot(call.rpo.target) };
    return [prefix + id, {
      ...call, formation, personnel, installSpots: keyed(spots, point), run, screen, rpo,
      fake: call.fake && call.fake * direction, reads: call.reads?.map(slot),
      chips: keyed(call.chips), releaseDelays: keyed(call.releaseDelays), runBlocks: keyed(call.runBlocks),
      routes: keyed(call.routes, path => x => path(x * direction).map(point))
    }];
  }));
}

const tripsMirror = { H: "Y", Y: "H" };

export const FORMATION_OFFENSE = {
  ...formationCalls("doubles", "doubles", doubles),
  ...formationCalls("tripsR", "tripsRight", trips),
  ...formationCalls("tripsL", "tripsLeft", trips, { mirrored: true, swaps: tripsMirror }),
  ...formationCalls("bunchR", "bunchRight", bunch),
  ...formationCalls("bunchL", "bunchLeft", bunch, { mirrored: true, swaps: tripsMirror }),
  ...formationCalls("tight", "tight", tight),
  ...formationCalls("wingR", "wingRight", wing, { spots: wingSpots }),
  ...formationCalls("wingL", "wingLeft", wing, { mirrored: true, spots: wingSpots }),
  ...formationCalls("pistol", "pistol", pistol),
  ...formationCalls("pistolTripsR", "pistolTripsRight", pistolTrips),
  ...formationCalls("pistolTripsL", "pistolTripsLeft", pistolTrips, { mirrored: true, swaps: tripsMirror }),
  ...formationCalls("strongPistol", "pistolI", pistolI, { personnel: "21" }),
  ...formationCalls("ace", "singlebackAce", ace, { personnel: "12" }),
  ...formationCalls("iRight", "iRight", iRight, { personnel: "21" }),
  ...formationCalls("emptyR", "emptyRight", empty, { personnel: "00" }),
  ...formationCalls("emptyL", "emptyLeft", empty, { personnel: "00", mirrored: true }),
  ...formationCalls("emptyBunchR", "emptyBunchRight", emptyBunch, { personnel: "00" }),
  ...formationCalls("emptyBunchL", "emptyBunchLeft", emptyBunch, { personnel: "00", mirrored: true }),
  ...formationCalls("tripsR", "tripsRight", { BubbleRPO: tripsBubbleRpo }),
  ...formationCalls("tripsR", "tripsRight", { ReadBubbleRPO: tripsReadBubble }, { spots: readBubbleSpots }),
  ...formationCalls("tripsL", "tripsLeft", { ReadBubbleRPO: tripsReadBubble }, { mirrored: true, swaps: tripsMirror, spots: readBubbleSpots }),
  ...formationCalls("tripsR", "tripsRight", { GlanceRPO: tripsGlance }, { spots: glanceSpots }),
  ...formationCalls("tripsL", "tripsLeft", { GlanceRPO: tripsGlance }, { mirrored: true, swaps: tripsMirror, spots: glanceSpots })
};
