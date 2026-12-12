import { DUO_BLOCKING_VERSION } from "./situation.js?rev=84";

export const RUN_COMBO_RULES = {
  auto: { name: "Read the linebacker" },
  stay: { name: "Stay on double teams" },
  solo: { name: "Block one-on-one" }
};

export const COMBO_STYLES = {
  zone: { name: "Inside zone", cue: "Step playside. Help the covered lineman first, then climb when your linebacker threatens the lane." },
  stretch: { name: "Wide zone", cue: "Work laterally to the playside hip. Climb faster if the linebacker flows into your track." },
  duo: { name: "Duo", cue: "Drive vertically. Stay hip to hip if the linebacker runs over the top. Come off for a downhill fit." },
  gap: { name: "Gap scheme", cue: "Double inside the puller’s lane. Come off for a downhill linebacker once your partner controls the down lineman." }
};

const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const heading = value => Math.sign(value) || 1;
const contactRange = 1.26;
const duoReadTime = .24;

function blockingSurface(offense) {
  const line = offense.filter(player => player.role === "line").sort((a, b) => a.x - b.x);
  const ends = [line[0], line.at(-1)];
  const attached = offense.filter(player => player.position === "TE" && player.y >= -1.85
    && ends.some(tackle => Math.abs(player.x - tackle.x) <= 2.65 && Math.abs(player.x - tackle.x) >= .7));
  return [...line, ...attached].sort((a, b) => a.x - b.x);
}

function frontMatches(surface, down, style, direction, center) {
  const options = [];
  for (const blocker of surface) {
    if (blocker.kind !== "block" || blocker.path.length) continue;
    for (const defender of down) {
      const gap = Math.abs(blocker.x - defender.x);
      if (gap > (blocker.role === "line" ? 2.35 : 1.8)) continue;
      const downStep = style === "gap" && (blocker.x - center) * direction >= -.3
        ? (blocker.x - defender.x) * direction * -.16 : 0;
      options.push({ blocker, defender, cost: gap + downStep + defender.y * .14 });
    }
  }
  const covered = new Map();
  const claimed = new Set();
  for (const { blocker, defender } of options.sort((a, b) => a.cost - b.cost)) {
    if (covered.has(blocker) || claimed.has(defender)) continue;
    covered.set(blocker, defender);
    claimed.add(defender);
  }
  return { covered, claimed };
}

export function planRunLine(play, run, ...readIDs) {
  const style = run.duo ? "duo" : run.combinations;
  const rule = Object.hasOwn(RUN_COMBO_RULES, play.runComboRule) ? play.runComboRule : "auto";
  const plan = { style, rule, combos: [], tags: [] };
  if (!style) return plan;
  const direction = heading(run.shift);
  const center = play.offense.find(player => player.id === "C").x;
  const surface = blockingSurface(play.offense);
  const down = play.defense.filter(player => !readIDs.includes(player.id) && player.y <= 3.1
    && (player.role === "front" || player.role === "linebacker" && player.y <= 2.8)
    && player.x >= surface[0].x - 3 && player.x <= surface.at(-1).x + 3);
  const { covered, claimed } = frontMatches(surface, down, style, direction, center);
  const canHelp = player => player?.kind === "block" && !player.path.length && (!player.runBlock || player.runBlock === "auto");
  const available = [];
  for (const [index, post] of surface.entries()) {
    const defender = covered.get(post);
    if (!defender || !canHelp(post) || style === "gap" && (defender.x - center) * direction < -.70) continue;
    for (const helper of [surface[index - 1], surface[index + 1]]) {
      if (!canHelp(helper) || covered.has(helper) || Math.abs(helper.x - post.x) > 3.1) continue;
      if (Math.abs(defender.x - helper.x) > 3.05 || down.some(other => !claimed.has(other) && Math.abs(other.x - helper.x) < 1.85)) continue;
      const helpSide = heading(helper.x - post.x);
      if (style === "gap" && helpSide !== direction) continue;
      const alongTrack = style === "duo" || style === "gap" || helpSide === -direction;
      const cost = Math.abs(defender.x - helper.x) + Math.abs(defender.x - center) * .11 + (alongTrack ? 0 : 1.1);
      const tag = [post.id, helper.id, defender.id].join(":");
      available.push({ post, helper, down: defender, tag, cost, alongTrack });
    }
  }

  const secondLevel = play.defense.filter(player => !readIDs.includes(player.id) && player.role === "linebacker"
    && !down.includes(player) && player.y > 2.4 && player.y <= 9.3 && Math.abs(player.x - center) <= 11);
  const used = new Set();
  const usedBackers = new Set();
  available.sort((a, b) => a.cost - b.cost);
  const called = available.find(pair => pair.tag === play.runComboTag);
  plan.tags = available.map(({ post, helper, down, tag }) => ({ post: post.id, helper: helper.id, down: down.id, tag }));
  plan.tag = called?.tag;
  if (rule === "solo") return plan;
  for (const pair of called ? [called, ...available] : available) {
    const { post, helper, down, tag, alongTrack } = pair;
    if (used.has(post) || used.has(helper) || !alongTrack && pair !== called) continue;
    used.add(post);
    used.add(helper);
    const lane = (post.x + helper.x) * .5 + (style === "stretch" ? direction * 1.05 : 0);
    const score = player => Math.abs(player.x - lane) + player.y * .32;
    const backer = secondLevel.filter(player => !usedBackers.has(player) && Math.abs(player.x - lane) <= 5.45)
      .sort((a, b) => score(a) - score(b))[0];
    if (backer) usedBackers.add(backer);
    plan.combos.push({ post: post.id, helper: helper.id, down: down.id, backer: backer?.id, tag, lane, direction });
  }
  return plan;
}

function lineEvent(context, time, action, text, links) {
  context.events.push({ time, text, links, lineAction: action });
}

export function startRunLine(context, defense) {
  const plan = planRunLine(context.play, context.run, context.read?.defender.player.id, context.rpo?.key?.player.id);
  if (!plan.combos.length) return { plan, combos: [] };
  const defenders = new Map(defense.map(athlete => [athlete.player.id, athlete]));
  const combos = plan.combos.map(call => ({
    ...call, post: context.off.get(call.post), helper: context.off.get(call.helper),
    down: defenders.get(call.down), backer: defenders.get(call.backer), attached: false, finished: false
  }));
  for (const { post, helper, down, backer } of combos) {
    const target = plan.rule !== "stay" && backer ? " to " + context.label(backer.player) : "";
    lineEvent(context, 0, "call", post.player.label + " + " + helper.player.label + " combo " + context.label(down.player) + target + ".",
      [[post.player.id, down.player.id], [helper.player.id, down.player.id]]);
  }
  return { plan, combos };
}

function runFit(blocker, defender, offset, jobs) {
  blocker.nextThreat = defender;
  blocker.fit = [defender.pos[0] + offset, defender.pos[1] - .68];
  jobs.add(blocker);
}

function threatensCombo(pair, style) {
  const backer = pair.backer;
  if (!backer || backer.blocked) return false;
  const [x, y] = backer.pos;
  const [vx, vy] = backer.velocity || [0, 0];
  const depth = y - pair.down.pos[1];
  const fills = vy < -.75 || (backer.intent?.[1] ?? y) < y - .85;
  const width = Math.abs(x + vx * .18 - pair.lane);
  const stretch = style === "stretch";
  return depth >= -.45 && depth <= (stretch ? 3.35 : 2.5)
    && width <= (stretch ? 2.8 : 2.1)
    && (fills || stretch && Math.abs(vx) > 1.6 || depth < .8 && Math.abs(vx) < 1.3);
}

function fitsShoulder(helper, down, helpSide) {
  return distance(helper.pos, down.pos) <= 1.43
    && (helper.pos[0] - down.pos[0]) * helpSide >= .19
    && helper.pos[1] <= down.pos[1] + .24;
}

const power = {
  duo: { push: .95, width: 0 }, gap: { push: .65, width: -.27 },
  zone: { push: .62, width: .28 }, stretch: { push: .22, width: 1.0 }
};

function calledClimber(pair, block, style) {
  const { post, helper, down, backer } = pair;
  if (!threatensCombo(pair, style) || backer.beaten.has(helper.player.id)) return null;
  const takeover = block.helper === helper && distance(post.pos, backer.pos) + .45 < distance(helper.pos, backer.pos)
    && Math.abs(helper.pos[0] - down.pos[0]) <= 1.10;
  return takeover ? post : helper;
}

function duoReleaseDistance(climber, owner, down, backer, point) {
  const shoulder = heading(climber.pos[0] - down.pos[0]);
  if (distance(owner.pos, down.pos) > contactRange || owner.pos[1] > down.pos[1] - .35
      || backer.beaten.has(climber.player.id) || (point[0] - down.pos[0]) * shoulder < -.20
      || point[1] < climber.pos[1] - .25) return Infinity;
  const gap = distance(climber.pos, point);
  return gap <= contactRange + climber.speed * 1.10 * duoReadTime ? gap : Infinity;
}

function reachableDuoClimber(pair, block, time) {
  const { post, helper, down, backer } = pair;
  if (block.helper !== helper || time - block.runDouble.start < .10 || block.until - time < duoReadTime
      || !backer || backer.blocked) return null;
  const [x, y] = backer.pos;
  const [vx, vy] = backer.velocity || [0, 0];
  const depth = y - down.pos[1];
  const downhill = vy < -.75;
  const inGap = depth < .8 && Math.abs(vx) < 1.3;
  if (depth < -.45 || depth > 2.85 || !downhill && !inGap) return null;

  // Use the steps already taken and cap the projection at the current landmark.
  const speed = Math.hypot(vx, vy);
  const ahead = speed && backer.intent ? Math.min(duoReadTime, distance(backer.pos, backer.intent) / speed) : duoReadTime;
  const point = [x + vx * ahead, y + vy * ahead];
  const helpGap = duoReleaseDistance(helper, post, down, backer, point);
  const postGap = duoReleaseDistance(post, helper, down, backer, point);
  if (postGap + .45 < helpGap) return post;
  return Number.isFinite(helpGap) ? helper : null;
}

function splitCombo(pair, block, climber, time, context, liveDuo) {
  const { post, helper, down, backer } = pair;
  const takeover = climber === post;
  if (block.helper === helper) {
    block.runDouble.end = time;
    block.helper = null;
  }
  if (takeover) {
    block.blocker = helper;
    helper.opponent = down;
    post.opponent = null;
    if (liveDuo) {
      // Keep the defender's anchor and leave the new owner on his fitted shoulder.
      const anchor = block.runAnchor;
      const lateral = down.pos[0] - helper.pos[0];
      anchor.point[0] += anchor.lateral - lateral;
      anchor.lateral = lateral;
    }
  }
  pair.climber = climber;
  const owner = block.blocker;
  const climbLink = [climber.player.id, backer.player.id];
  if (liveDuo) climbLink.push(true);
  lineEvent(context, time, "climb", owner.player.label + (takeover ? " took over " : " stayed on ") + context.label(down.player)
    + ". " + climber.player.label + " climbed to " + context.label(backer.player) + (liveDuo ? " as the fit opened." : "."),
    [[owner.player.id, down.player.id], climbLink]);
}

function climb(pair, time, context, engage, jobs, reserved) {
  const { climber, backer } = pair;
  if (backer.blocked || distance(climber.pos, backer.pos) > 6.2 || backer.pos[1] < climber.pos[1] - 1.25
    || climber.opponent || backer.beaten.has(climber.player.id)) {
    pair.finished = true;
    return;
  }
  runFit(climber, backer, 0, jobs);
  reserved.add(backer);
  if (distance(climber.pos, backer.pos) <= contactRange) {
    engage(climber, backer, time, context, "climb-fit");
    pair.finished = true;
  }
}

export function coordinateRunLine(line, time, context, engage) {
  const jobs = new Set();
  const reserved = new Set();
  const { style, rule } = line.plan;
  const liveDuo = style === "duo" && context.blockingVersion >= DUO_BLOCKING_VERSION;
  for (const pair of line.combos) {
    if (pair.finished) continue;
    if (pair.climber) {
      climb(pair, time, context, engage, jobs, reserved);
      continue;
    }
    const { post, helper, down } = pair;
    let block = down.blocked;
    if (block && block.blocker !== post || pair.attached && !block || !block && (time > 1.12
        || down.pos[1] < Math.min(post.pos[1], helper.pos[1]) - .8)) {
      pair.finished = true;
      continue;
    }

    const side = heading(helper.player.x - post.player.x);
    if (!block) {
      runFit(post, down, -side * .18, jobs);
      if (distance(post.pos, down.pos) <= contactRange) {
        engage(post, down, time, context);
        block = down.blocked;
      }
    }
    if (block?.runAnchor && !pair.attached && fitsShoulder(helper, down, side)
        && distance(post.pos, down.pos) <= 1.48) {
      const { push, width } = power[style];
      block.helper = helper;
      block.runDouble = { start: time, push, width: width * pair.direction };
      block.until += style === "duo" ? .41 : .29;
      helper.tookBlock = true;
      pair.attached = true;
      lineEvent(context, time, "double", post.player.label + " + " + helper.player.label + " doubled " + context.label(down.player) + ".",
        [[post.player.id, down.player.id], [helper.player.id, down.player.id]]);
    }

    const settled = block && time - block.start >= (style === "duo" || style === "gap" ? .23 : .13)
      && distance(post.pos, down.pos) <= 1.60 && block.until - time >= .21;
    if (rule !== "stay" && settled && (pair.attached || style === "zone" || style === "stretch")) {
      const climber = liveDuo ? reachableDuoClimber(pair, block, time) : calledClimber(pair, block, style);
      if (climber) {
        splitCombo(pair, block, climber, time, context, liveDuo);
        climb(pair, time, context, engage, jobs, reserved);
      }
    }
    if (!pair.climber) runFit(helper, down, side * .80, jobs);
    reserved.add(down);
  }
  return { jobs, reserved };
}

