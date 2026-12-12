import { recognizeMesh } from "./mesh-choice.js?rev=88";
import { observedPocket } from "./strict-progression.js?rev=88";

// Replay convention, not a measured reaction time. Zero is a unit-test control.
export const QB_DELAY = 6;
const point = p => Array.isArray(p) && p.length === 2 && Number.isFinite(p[0]) && Number.isFinite(p[1]);
const freeze = Object.freeze;

// One private ring per snap. Reuse numeric storage and only materialize a
// detached immutable view when a receiver or escape lane needs evaluation.
export function qbObservations(ids, delay = QB_DELAY, order = [], mesh = null) {
  if (![0, QB_DELAY].includes(delay) || !Array.isArray(ids) || ids.length !== 11 ||
      new Set(ids).size !== ids.length || Array.from(ids).some(id => typeof id !== "string" || !id)) {
    throw new TypeError("Expected 11 distinct defenders and a zero or six tick QB delay.");
  }
  if (!Array.isArray(order) || order.length > 5 || new Set(order).size !== order.length ||
      Array.from(order).some(id => !["X", "H", "Y", "Z", "RB"].includes(id))) {
    throw new TypeError("Expected a progression of distinct receiving slots.");
  }
  const keys = ids.slice().sort();
  const slots = order.slice();
  const h = mesh ? slots.indexOf("H") : -1;
  let recognition = null;
  const ring = Array.from({ length: delay + (mesh ? 4 : 2) }, () => ({
    cueTick: -1, availableTick: -1,
    defenders: keys.map(id => ({ id, pos: [0, 0], delta: [0, 0], velocity: null })),
    routes: slots.map(() => ({ pos: [0, 0] }))
  }));
  const index = ids.map(id => keys.indexOf(id));
  let last = -1;
  function read(tick) {
    const sample = ring[tick % ring.length];
    return sample?.cueTick === tick ? sample : null;
  }
  function capture(tick, defense, off, snapped) {
    if (!Number.isSafeInteger(tick) || tick <= last) return;
    last = tick;
    if (defense?.length !== keys.length) return;
    const prior = read(tick - 1);
    const sample = ring[tick % ring.length];
    sample.cueTick = -1; // Invalidate the old slot even if this capture fails partway.
    let high = 0, uncertain = false, seen = 0;
    for (let i = 0; i < defense.length; i++) {
      const d = defense[i];
      const id = d?.player?.id;
      const j = keys[index[i]] === id ? index[i] : keys.indexOf(id);
      if (j < 0 || (seen & (1 << j)) || !point(d.pos)) return;
      seen |= 1 << j;
      const target = sample.defenders[j];
      const x = target.pos[0] = d.pos[0], y = target.pos[1] = d.pos[1];
      if (y >= 10) high++;
      else if (y >= 8) uncertain = true;
      if (prior) {
        const before = prior.defenders[j].pos;
        target.delta[0] = (x - before[0]) * 60;
        target.delta[1] = (y - before[1]) * 60;
        if (!point(target.delta)) return;
        target.velocity = target.delta;
      } else target.velocity = null;
    }
    // A depth band describes the appearance only. It never selects a policy.
    sample.shell = uncertain || high > 3 ? "ambiguous" : ["zero-high", "one-high", "two-high", "three-high"][high];
    // Capture readiness and the installed OWN sampler together. A subsequent
    // chip, chuck or check-release cannot rewrite the prior route estimate.
    for (let i = 0; i < slots.length; i++) {
      const id = slots[i], r = off?.get(id), route = sample.routes[i];
      route.present = point(r?.pos);
      if (!route.present) continue;
      route.pos[0] = r.pos[0];
      route.pos[1] = r.pos[1];
      route.label = r.player.label;
      route.held = tick / 60 < r.routeHeldUntil;
      route.isBlocking = Boolean(r.isBlocking);
      route.chip = Boolean(r.chip);
      // A delivered jam restores the fixed, contact-adjusted route. Otherwise
      // never even fetch an adaptive sampler, including before the gate.
      route.adaptive = i === h && !r.wasChucked;
      route.sample = route.adaptive || route.isBlocking || route.held ? null : snapped?.get(id);
    }
    sample.cueTick = tick;
    sample.availableTick = tick ? tick + delay : 0;
  }

  function current(tick) {
    if (!Number.isSafeInteger(tick) || tick < 0 || tick > last) return null;
    return read(Math.max(0, tick - delay));
  }

  function meshCue(tick) {
    const sample = current(tick);
    if (!sample?.routes[h]?.present) return null;
    const { cueTick, availableTick, defenders } = sample;
    return { cueTick, availableTick, pos: [...sample.routes[h].pos],
      defenders: defenders.map(d => ({ id: d.id, pos: [...d.pos], velocity: d.velocity && [...d.velocity] })) };
  }

  function recognize(tick) {
    const sample = current(tick);
    if (!mesh || !sample || recognition || !sample.routes[h]?.present || !sample.routes[h].adaptive ||
        sample.routes[h].pos[0] < mesh.gate[0]) return;
    const { cueTick, availableTick } = sample;
    const points = [];
    for (let i = cueTick - 3; i <= cueTick; i++) {
      const r = read(i)?.routes[h];
      if (!r?.present || !r.adaptive) return;
      points.push(r.pos);
    }
    const seen = recognizeMesh(mesh, points, cueTick, availableTick);
    if (seen) {
      recognition = freeze({ ...seen, speeds: freeze(seen.speeds), pos: freeze(seen.pos) });
      return recognition;
    }
  }

  function prediction(sample, route) {
    if (!route.adaptive) return { sample: route.sample };
    if (!recognition || sample.cueTick < recognition.cueTick) return { unresolved: true, sample: null };
    if (recognition.branch === "settle") return { recognition, sample: () => [...mesh.stop] };
    // Extrapolate delivered movement only up to the installed route endpoint.
    const before = read(sample.cueTick - 1)?.routes[h];
    if (!before?.present) return { unresolved: true, sample: null };
    const pos = [...route.pos], delta = pos.map((v,i) => v - before.pos[i]);
    const tick = sample.cueTick;
    return { recognition, sample: time => pos.map((v,i) => Math.min(mesh.end[i], v + delta[i] * (time * 60 - tick))) };
  }

  function pocket(tick, origin, response) {
    const sample = current(tick);
    if (!sample) return { range: Infinity, hot: false, closing: false, unknown: true };
    return observedPocket(origin, sample.defenders, response, sample);
  }

  function delivered(tick) {
    const sample = current(tick);
    if (!sample) return null;
    const defenders = sample.defenders.map(d => freeze({ id: d.id, pos: freeze([...d.pos]),
      velocity: d.velocity && freeze([...d.velocity]), speed: 8.2 }));
    const routes = Object.create(null);
    for (const [i, r] of sample.routes.entries()) {
      if (r.present) routes[slots[i]] = freeze({ pos: freeze([...r.pos]), player: freeze({ label: r.label }),
        isBlocking: r.isBlocking, held: r.held, chip: r.chip, ...prediction(sample, r) });
    }
    return freeze({ cueTick: sample.cueTick, availableTick: sample.availableTick,
      shell: sample.shell, defenders: freeze(defenders), routes: freeze(routes) });
  }
  return { capture, delivered, pocket, meshCue, recognize, capacity: ring.length };
}
