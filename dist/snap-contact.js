export const CHIP_TIMINGS = [
  [.16, "Quick chip · 0.16 s"],
  [.28, "Standard chip · 0.28 s"],
  [.40, "Firm chip · 0.40 s"]
];

const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
const distance = ([x, y], [a, b]) => Math.hypot(x - a, y - b);
const origin = player => [player.x, player.y];

function position(play, player) {
  if (player.position) return player.position;
  if (player.id === "Y" && !["00", "10"].includes(play.personnel)) return "TE";
  if (player.id === "H" && play.personnel === "12") return "TE";
  if (player.id === "H" && play.personnel === "21") return "FB";
  if (player.id === "RB" && play.personnel !== "00") return "RB";
  return player.id;
}

export const isTightEnd = (play, player) => position(play, player) === "TE";

export function canChip(play, player, screen) {
  return ["TE", "RB", "FB"].includes(position(play, player))
    && screen?.target !== player.id && !screen?.escorts?.includes(player.id);
}

export function usesChipRelease(play, player, screen) {
  return Boolean(player?.chipTarget && player.kind === "route" && canChip(play, player, screen));
}

function closest(players, point) {
  let best, range = Infinity;
  for (const player of players) {
    const gap = distance(origin(player), point);
    if (gap >= range) continue;
    best = player;
    range = gap;
  }
  return best;
}

export function chipTargetFor(play, player) {
  const center = play.offense.find(p => p.id === "C").x;
  const back = player.role === "back";
  const laneSide = Math.sign(player.x - center) || Math.sign((player.path[0]?.[0] ?? center) - center) || 1;
  const reachable = play.defense.filter(defender =>
    defender.kind === "blitz" && defender.y <= (back ? 6.2 : 4.65)
    && (defender.delay || 0) <= (back ? .64 : .44) && Math.abs(defender.x - player.x) <= (back ? 7.2 : 5.1)
  );
  if (player.chipTarget !== "auto") return reachable.find(defender => defender.id === player.chipTarget);
  return closest(reachable.filter(defender => (defender.x - center) * laneSide >= 4.35), origin(player));
}

export function chuckTargetFor(play, defender, eligible = () => true) {
  if (!defender.chuckTarget || defender.kind !== "blitz" || defender.y > 3.85) return undefined;
  const locals = play.offense.filter(player => isTightEnd(play, player) && player.kind === "route"
    && player.path.length && player.y >= -2.85 && Math.abs(player.x - defender.x) <= 2.95 && eligible(player));
  return defender.chuckTarget === "auto" ? closest(locals, origin(defender))
    : locals.find(player => player.id === defender.chuckTarget);
}

export function startSnapContact(context, defense, screen) {
  const { play, offense, off, events, label } = context;
  const chippers = [];
  const chuckers = [];
  for (const carrier of offense) {
    const { player } = carrier;
    if (!usesChipRelease(play, player, screen) || !player.path.length) continue;
    const pick = chipTargetFor(play, player);
    const target = defense.find(rusher => rusher.player.id === pick?.id);
    if (!target) {
      events.push({ time: 0, text: player.label + " had no reachable chip target and ran the route." });
      continue;
    }
    carrier.chip = {
      target, deadline: player.role === "back" ? .91 : .66,
      hold: CHIP_TIMINGS.find(([seconds]) => seconds === player.chipTime)?.[0] ?? .28
    };
    carrier.isBlocking = true;
    chippers.push(carrier);
  }
  for (const rusher of defense) {
    const { player } = rusher;
    if (!player.chuckTarget || player.kind !== "blitz") continue;
    const pick = chuckTargetFor(play, player, receiver => {
      const athlete = off.get(receiver.id);
      return !athlete.isBlocking || athlete.chip;
    });
    if (!pick) {
      events.push({ time: 0, text: label(player) + " rushed without a chuck. The TE was out of reach or stayed in." });
      continue;
    }
    rusher.chuck = { target: off.get(pick.id), deadline: .60 };
    chuckers.push(rusher);
  }
  return chippers.length || chuckers.length ? { chippers, chuckers } : null;
}

function move(from, target, step) {
  const gap = distance(from, target);
  if (gap <= step) return target;
  return from.map((value, i) => value + (target[i] - value) * step / gap);
}

function finishChip(chipper, context, time, makeSampler, note) {
  const { player, pos, speed } = chipper;
  chipper.isBlocking = false;
  chipper.chip = null;
  context.snapped.set(player.id, makeSampler({ x: pos[0], y: pos[1] }, player.path, speed, time));
  context.events.push({ time, text: player.label + " " + note });
}

function stepChip(chipper, context, time, dt, makeSampler) {
  const chip = chipper.chip;
  if (!chip) return;
  const { target, hold, deadline } = chip;
  if (chip.end !== undefined) {
    if (time >= chip.end || context.pass || context.scramble) {
      target.chipHit.end = Math.min(target.chipHit.end, time);
      finishChip(chipper, context, time, makeSampler, "released into the route.");
    }
    return;
  }
  if (context.pass || context.scramble || time >= deadline || target.pos[1] < -3 || target.chipHit) {
    finishChip(chipper, context, time, makeSampler, "skipped the chip and released into the route.");
    return;
  }

  const side = Math.sign(chipper.player.x - target.player.x) || Math.sign(target.player.x - context.front.center) || 1;
  const meet = [target.pos[0] + side * .34, clamp(target.pos[1] - .75, -3.15, -.16)];
  chipper.pos = move(chipper.pos, meet, chipper.speed * dt * .95);
  const ready = time >= (target.player.delay || 0) || target.chuck;
  if (!ready || target.pos[1] > 1.15 || chipper.pos[1] > .05 || distance(chipper.pos, target.pos) > 1.24) return;

  chip.end = time + hold;
  target.chipHit = { end: chip.end, shade: -side, chipper };
  target.hasBeenBlocked = true;
  if (target.blocked) target.blocked.until += Math.min(.16, hold * .44);
  context.events.push({ time, text: chipper.player.label + " chipped " + context.label(target.player) + ".",
    technique: "chip", links: [[target.player.id, chipper.player.id]] });
}

function displaceRoute(receiver, context, time, hold, side) {
  const id = receiver.player.id;
  const route = context.snapped.get(id);
  receiver.routeHeldUntil = time + hold;
  receiver.wasChucked = true;
  context.snapped.set(id, at => {
    if (at <= time) return route(at);
    const elapsed = at - time;
    const [x, y] = route(Math.max(time, at - hold));
    const stagger = Math.min(1, elapsed / .13) * (1 - clamp((elapsed - hold) / .42, 0, 1));
    return [clamp(x + side * .62 * stagger, -26.1, 26.1), y];
  });
}

function stepChuck(rusher, context, time) {
  const chuck = rusher.chuck;
  if (!chuck) return;
  const { target, end, deadline } = chuck;
  const name = context.label(rusher.player);
  if (end !== undefined) {
    if (time >= end || context.pass || context.scramble) {
      rusher.chuck = null;
      const next = time >= (rusher.player.delay || 0) ? "started the rush after the chuck." : "finished the chuck and held for the blitz delay.";
      context.events.push({ time, text: name + " " + next });
    }
    return;
  }
  if (rusher.chipHit) {
    rusher.chuck = null;
    context.events.push({ time, text: name + " rushed off " + rusher.chipHit.chipper.player.label + "’s chip." });
    return;
  }
  if (target.wasChucked || target.isBlocking && !target.chip || rusher.blocked
      || context.pass || context.scramble || time >= deadline || target.pos[1] > 1.85) {
    rusher.chuck = null;
    context.events.push({ time, text: name + " continued into the rush without a chuck." });
    return;
  }
  const [x, y] = target.pos;
  const lane = rusher.player.x;
  if (Math.abs(x - lane) > 3.05) {
    rusher.chuck = null;
    context.events.push({ time, text: name + " rushed when " + target.player.label + " released away." });
    return;
  }
  chuck.aim = [clamp(x, lane - 1.66, lane + 1.66), clamp(y + .49, .22, 2.05)];
  const facing = y <= rusher.pos[1] + .04 && y >= -.39;
  if (target.isBlocking || !facing || distance(rusher.pos, target.pos) > 1.14) return;

  const hold = clamp(.23 + context.variation("chuck:" + rusher.player.id) * .095 + rusher.blockGrade * .11, .15, .31);
  const side = Math.sign(x - rusher.pos[0]) || Math.sign(x - context.front.center) || 1;
  chuck.end = time + hold;
  chuck.aim = [...rusher.pos];
  displaceRoute(target, context, time, hold, side);
  context.events.push({ time, text: name + " chucked " + target.player.label + " at the line.",
    technique: "chuck", links: [[rusher.player.id, target.player.id]] });
}

export function stepSnapContact(unit, context, time, dt, makeSampler) {
  if (!unit) return;
  for (const chipper of unit.chippers) stepChip(chipper, context, time, dt, makeSampler);
  for (const rusher of unit.chuckers) stepChuck(rusher, context, time);
}

export function snapContactLinks(unit) {
  if (!unit) return [];
  return [
    ...unit.chippers.filter(actor => actor.chip?.end).map(actor => [actor.chip.target.player.id, actor.player.id, "chip"]),
    ...unit.chuckers.filter(actor => actor.chuck?.end).map(actor => [actor.player.id, actor.chuck.target.player.id, "chuck"])
  ];
}
