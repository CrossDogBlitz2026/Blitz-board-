// Experimental play v7. Timing and thresholds are modeling choices inherited
// from the hybrid read plan. Only the adapters below see live player data.
const ticks = (seconds, step) => Math.ceil(seconds / step - 1e-9);
const hotCalls = new Set(["slants", "stick", "mesh"]);

export function strictPlan(play, concept, plan, step) {
  if (concept.type !== "pass" || concept.rpo || concept.screen || concept.fake || !["quick", "dropback"].includes(concept.group)) {
    return { active: false, exclusion: concept.screen ? "Designed screen" : concept.rpo ? "RPO" : concept.group };
  }
  const order = plan.order.slice();
  const hot = hotCalls.has(play.offenseCall) && play.protection === "five" && play.personnel !== "00"
    && order.includes("RB") ? "RB" : null;
  const ready = ticks(plan.ready, step);
  return { active: true, order, hot, step, ready, nextLook: ready, nextScan: 0, lastTick: -1,
    response: play.qbResponse, down: play.down, toGo: play.toGo, goal: play.goal,
    index: 0, phase: "prepared", reads: [], hotLogged: false };
}

// V7 excludes engagements. V8 supplies only delayed geometry, including
// possible contacts. Unknown velocity permits proximity but no closing inference.
export function observedPocket(origin, defense, response, sample) {
  let range = Infinity, key;
  for (const d of defense) {
    if (!d.pos || (!sample && (d.blocked || !d.velocity))) continue;
    const x = origin[0] - d.pos[0], y = origin[1] - d.pos[1];
    const gap = Math.hypot(x, y);
    if (gap < range && (gap <= 2.65 || d.velocity && x * d.velocity[0] + y * d.velocity[1] > 0)) {
      range = gap;
      key = sample ? d.id : d.player?.id;
    }
  }
  return { range, key, hot: range <= (response === "quick" ? 4.7 : 4.08), closing: range <= 2.8,
    ...(sample && { cueTick: sample.cueTick, availableTick: sample.availableTick, shell: sample.shell }) };
}

function report(state, tick, action, reason, trace, extra) {
  const decision = { policy: "strict", tick, down: state.down, toGo: state.toGo, phase: state.phase,
    action, reason, nextLook: state.nextLook, ...(state.evidence && { evidence: state.evidence }), ...extra };
  if (trace) trace(structuredClone(decision));
  return decision;
}

function row(id, window, tick, step, reason, evidence) {
  return { id, name: window.name || id, depth: window.depth, separation: window.separation, expected: window.expected,
    ...(evidence && { evidence, lane: window.lane, obstruction: window.obstruction }),
    tick, note: (tick * step).toFixed(2) + " s · " + reason };
}

// observe is lazy. It supplies a scalar estimate for one named route, never a
// list of windows. Delayed observations stay unknown until delivery.
export function scanStrict(state, tick, pressure, observe, variation, trace) {
  if (!Number.isInteger(tick) || state.phase === "committed" || state.phase === "terminal" || tick <= state.lastTick) return null;
  state.lastTick = tick;
  const step = state.step;
  const delivered = (pressure.availableTick ?? tick) <= tick && (pressure.cueTick ?? tick) <= tick;
  const hot = delivered && pressure.hot;
  const closing = delivered && pressure.closing;
  const late = delivered && pressure.late;
  if (!hot) state.pressure = null;
  else if (!state.pressure || state.pressure.key !== pressure.key) {
    state.pressure = { key: pressure.key, cueTick: pressure.cueTick ?? tick, availableTick: pressure.availableTick ?? tick };
  }
  if (tick < state.nextScan && !late || tick < ticks(hot ? .52 : .47, step)) return null;
  if (!hot && tick < state.ready - ticks(.20, step)) return null;
  state.nextScan = tick + ticks(.105, step);

  const id = state.order[state.index];
  const due = Boolean(id) && tick >= state.nextLook;
  const outlet = hot && state.hot && !state.reads.some(r => r.id === state.hot) ? state.hot : null;
  if (!due && !outlet) return null;
  const permitted = [...new Set([outlet, due && id].filter(Boolean))];
  const info = { index: state.index, current: id, permitted, ready: state.ready, hot: Boolean(hot),
    pressureTick: state.pressure?.cueTick, pressureAvailable: state.pressure?.availableTick, key: state.pressure?.key,
    range: delivered && Number.isFinite(pressure.range) ? pressure.range : undefined };
  const quick = state.response === "quick";
  const aggressive = state.response === "aggressive";
  const marker = state.down >= 3 || state.goal <= 3;
  const eligible = w => w && (w.cueTick ?? tick) <= tick && (w.availableTick ?? tick) <= tick && (w.blocked || w.unresolved ||
    Number.isFinite(w.expected) && Number.isFinite(w.lane) && (!marker || typeof w.canConvert === "boolean"));
  const decide = (target, w, reason, override) => {
    state.phase = "committed";
    state.reads.push(row(target, w, tick, step, reason, state.evidence));
    return report(state, tick, "throw", reason, trace, { ...info, id: target, override, commitTick: tick,
      cueTick: w.cueTick ?? tick, availableTick: w.availableTick ?? tick, window: w });
  };
  let alert;
  if (outlet) {
    alert = observe(outlet, true);
    const viable = eligible(alert) && !alert.blocked && alert.isHot && alert.lane < .47
      && alert.expected >= (aggressive ? .36 : .45)
      && (!marker || alert.canConvert || state.down === 3 && (closing || late));
    if (!state.hotLogged) {
      state.hotLogged = true;
      const cue = info.key && Number.isFinite(info.range) ? info.key + " at " + info.range.toFixed(1) + " yd" : "pressure";
      info.hotNote = "Strict QB · " + cue + " triggered the RB hot read · " +
        (viable ? "window open." : !eligible(alert) ? "window unknown." : "no viable hot window.");
    }
    if (viable) return decide(outlet, alert, "Strict · authorized RB hot answer", true);
    info.hotRejected = outlet;
    if (eligible(alert)) info.hotWindow = alert;
    if (!due) {
      state.phase = eligible(alert) ? "reading" : "unknown";
      return report(state, tick, "hold", "No confirmed hot window", trace, info);
    }
  }

  const w = id === outlet ? alert : observe(id, Boolean(hot));
  if (!eligible(w)) {
    state.phase = "unknown";
    return report(state, tick, "hold", "Window unavailable", trace, info);
  }
  const floor = (aggressive ? .48 : quick ? .53 : .59) + variation("decision:" + id) * .09;
  const short = marker && !w.canConvert;
  const thirdOutlet = state.down === 3 && (closing || late || state.index === state.order.length - 1);
  const threshold = closing || late ? (aggressive || state.down === 4 ? .27 : .34) : floor;
  const reason = w.unresolved ? "H branch unresolved" : w.blocked ? w.blockNote || "In protection"
    : w.lane >= .47 ? "Throwing lane closed"
    : short && !thirdOutlet ? "Short of the marker"
    : id === outlet && w.isHot && w.expected < (aggressive ? .36 : .45) ? "Covered hot outlet"
    : !w.clear && w.expected < threshold ? "Below the throwing threshold" : null;
  info.threshold = threshold;
  if (!reason) {
    const why = short ? "third-down outlet" : marker ? "conversion window" : "viable window";
    return decide(id, w, "Strict read " + (state.index + 1) + " · " + why, false);
  }
  state.reads.push(row(id, w, tick, step, reason, state.evidence));
  state.index++;
  state.phase = state.index < state.order.length ? "reading" : "exhausted";
  state.nextLook = tick + ticks((quick ? .17 : .25) + variation("read:" + id) * .085, step);
  return report(state, tick, "advance", reason, trace, { ...info, id, name: w.name || id,
    cueTick: w.cueTick ?? tick, availableTick: w.availableTick ?? tick, window: w });
}

export function finishStrict(state, time, reason, trace, target) {
  const tick = Math.round(time / state.step);
  state.phase = "terminal";
  const summary = target ? reason : "Strict · " + reason;
  report(state, tick, target ? "release" : "end", summary, trace, { id: target, releaseTick: target ? tick : undefined });
  return { time, target, reason: summary, reads: state.reads, policy: "strict",
    ...(state.evidence && { evidence: state.evidence, current: state.order[state.index], tick,
      pressureRead: state.evidence.hot && state.pressure?.key === state.evidence.key ? state.pressure : null }) };
}
