import { FIELD, hashOffset, shiftedPlayer } from "./situation.js?rev=74";

export const MOTION_SPOTS = {
  leftNumbers: { name: "Left numbers", x: -18.5 },
  leftSlot: { name: "Left slot", x: -11 },
  leftHash: { name: "Left hash", x: -3.0833 },
  rightHash: { name: "Right hash", x: 3.0833 },
  rightSlot: { name: "Right slot", x: 11 },
  rightNumbers: { name: "Right numbers", x: 18.5 }
};

export const MATCH_KEYS = {
  left1: { name: "No. 1 left · outside", side: -1, index: 0 },
  left2: { name: "No. 2 left", side: -1, index: 1 },
  left3: { name: "No. 3 left", side: -1, index: 2 },
  right1: { name: "No. 1 right · outside", side: 1, index: 0 },
  right2: { name: "No. 2 right", side: 1, index: 1 },
  right3: { name: "No. 3 right", side: 1, index: 2 },
  strong3: { name: "No. 3 to the passing strength", side: 0, index: 2 }
};

const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
const point = player => [player.x, player.y];

export function motionLandmark(spot, play) {
  const mark = MOTION_SPOTS[spot];
  if (!mark || (spot !== "leftHash" && spot !== "rightHash")) return mark;
  return { ...mark, x: hashOffset(spot === "leftHash" ? "left" : "right", play.hashProfile) };
}

export function motionPlayers(play) {
  return play.offense.filter(player => (player.role === "receiver" || player.role === "back")
    && player.kind !== "block" && player.y <= -.99);
}

export function receiverDistribution(offense) {
  const center = offense.find(player => player.id === "C").x;
  const split = offense.filter(player => (player.role === "receiver" || player.role === "back")
    && Math.abs(player.x - center) >= 2 && (player.role !== "back" || player.y > -3.1 || Math.abs(player.x - center) >= 6));
  return {
    left: split.filter(player => player.x < center).sort((a, b) => a.x - b.x),
    right: split.filter(player => player.x > center).sort((a, b) => b.x - a.x)
  };
}

export function matchReceiver(key, distribution) {
  const rule = MATCH_KEYS[key];
  if (!rule) return key;
  const receivers = rule.side < 0 ? distribution.left : rule.side > 0 ? distribution.right
    : distribution.right.length >= distribution.left.length ? distribution.right : distribution.left;
  return receivers[rule.index]?.id;
}

export function buildMotion(play, { keepZoneSpots = false, runFitHolds } = {}) {
  const call = play.motion;
  if (!call?.player) return null;
  const player = motionPlayers(play).find(player => player.id === call.player);
  const landmark = motionLandmark(call.spot, play);
  if (!player || !landmark) return null;

  const offset = landmark.x - player.x;
  if (Math.abs(offset) < .55) return null;
  const direction = Math.sign(offset);
  const hold = call.style === "set" ? 1 : 0;
  const movingSeconds = Math.abs(offset) / (hold ? 5.5 : 7.45);
  const ramp = .14;
  const duration = ramp + movingSeconds + hold;
  const man = play.defense.filter(p => p.kind === "man" && p.target === player.id);
  const bumps = play.defense.filter(p => p.kind === "zone" && p.y < 10
    && Math.abs(p.x - landmark.x) <= 14 && !p.path.length && !(keepZoneSpots && p.fixedAlignment));
  const travelers = call.response === "hold" ? [] : man;
  const adjustingZones = call.response === "hold" ? [] : bumps.filter(defender => !runFitHolds?.has(defender.id));
  const heldFits = call.response !== "hold" && adjustingZones.length < bumps.length;
  const plans = new Map();

  for (const defender of travelers) {
    const shift = offset * (defender.role === "safety" ? .66 : .91);
    plans.set(defender.id, { shift, lag: defender.role === "linebacker" ? .24 : .16, speed: defender.speed * .89, start: defender.x });
  }
  for (const defender of adjustingZones) {
    const towardsNewStrength = clamp((landmark.x - defender.x) * .21 + direction * .65, -2.65, 2.65);
    plans.set(defender.id, { shift: towardsNewStrength, lag: .38, speed: defender.speed * .37, start: defender.x });
  }

  const defenseX = (defender, elapsed) => {
    const plan = plans.get(defender.id);
    if (!plan) return defender.x;
    const move = Math.min(Math.abs(plan.shift), Math.max(0, elapsed - plan.lag) * plan.speed);
    return clamp(plan.start + Math.sign(plan.shift) * move, FIELD.left + .45, FIELD.right - .45);
  };
  const offenseX = elapsed => player.x + offset * clamp((elapsed - ramp) / movingSeconds, 0, 1);
  const offense = play.offense.map(p => p.id === player.id ? shiftedPlayer(p, offset) : p);
  const defense = play.defense.map(p => {
    const x = defenseX(p, duration);
    return x !== p.x ? { ...p, x } : p;
  });

  const calls = [{ time: -duration, text: player.label + " started motion toward the " + landmark.name.toLowerCase() + "." }];
  if (travellersMoved(travelers, defense)) {
    calls.push({ time: -duration + Math.min(duration, .32), text: travelers.map(p => p.label).join(", ") + " tracked the motion in man." });
  }
  if (duration > .40 && (adjustingZones.length || heldFits)) {
    const details = [];
    if (adjustingZones.length) details.push(runFitHolds
      ? "The perimeter bumped with the jet motion." : "The underneath zones bumped toward the new strength.");
    if (heldFits) details.push("Box defenders held their gaps through the jet motion.");
    calls.push({ time: -duration + .40, text: details.join(" ") });
  }
  if (hold) calls.push({ time: -hold, text: player.label + " got set for one second." });
  calls.sort((a, b) => a.time - b.time);

  return {
    player: player.id, label: player.label, from: point(player), to: [landmark.x, player.y], duration, hold, offense, defense, calls,
    frame(time) {
      const elapsed = clamp(time + duration, 0, duration);
      return {
        offense: play.offense.map(p => [p.id === player.id ? offenseX(elapsed) : p.x, p.y]),
        defense: play.defense.map(p => [defenseX(p, elapsed), p.y]),
        ball: point(play.offense.find(p => p.id === "C")),
        blocks: []
      };
    }
  };
}

function travellersMoved(travelers, finalDefense) {
  return travelers.some(player => Math.abs(finalDefense.find(p => p.id === player.id).x - player.x) > .31);
}
