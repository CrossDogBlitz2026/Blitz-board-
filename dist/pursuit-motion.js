// BB-FI-02A. Model assumptions in yards and seconds, independent of recognition.
// Only the travel vector is modeled. It does not imply where the player faces.
export function pursuitLimits(speed, profile) {
  const quick = profile === "quick";
  const gradual = profile === "gradual";
  return {
    speed,
    acceleration: speed / (quick ? .16 : gradual ? .26 : .20),
    braking: speed / (quick ? .16 : gradual ? .32 : .24),
    turn: speed / .24
  };
}

const pair = p => Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1]);
const direction = (x, y, length) => length > 0 ? [x / length, y / length] : [0, 0];
const clamp = (v, low, high) => Math.max(low, Math.min(high, v));

// First speed of a discrete braking sequence whose post-step velocities
// integrate to the remaining distance. Includes a partial final step.
function approachSpeed(distance, braking, dt) {
  if (!distance) return 0;
  const ticks = Math.ceil((Math.sqrt(1 + 8 * distance / (braking * dt * dt)) - 1) / 2);
  return distance / (Math.max(1, ticks) * dt) + Math.max(0, ticks - 1) * braking * dt / 2;
}

function valid({ pos, velocity, goal, limits, dt, bounds, blocked }) {
  const { speed, acceleration, braking, turn } = limits || {};
  const { left, right, back, front } = bounds || {};
  return !blocked && pair(pos) && pair(velocity) && pair(goal)
    && [speed, acceleration, braking, turn, dt, left, right, back, front].every(Number.isFinite)
    && speed >= 0 && acceleration > 0 && braking > 0 && turn > 0 && dt > 0 && left < right && back < front;
}

// One private scratch state per forecast, never the live player. Forecasts
// use the execution math without allocating directions or traces each tick.
function integrate(state, { goal, limits, dt, bounds }) {
  const { x, y, vx, vy } = state;
  const { speed, acceleration, braking, turn } = limits;
  const { left, right, back, front } = bounds;
  const dx = goal[0] - x, dy = goal[1] - y;
  const distance = Math.hypot(dx, dy);
  const pace = Math.min(speed, approachSpeed(distance, braking, dt));
  const ax = (distance ? dx / distance * pace : 0) - vx;
  const ay = (distance ? dy / distance * pace : 0) - vy;

  // Spend one elliptical budget across longitudinal and lateral changes.
  // A reversal must brake the old component before accelerating away.
  const current = Math.hypot(vx, vy);
  const along = current ? (ax * vx + ay * vy) / current : pace;
  const across = current ? (ay * vx - ax * vy) / current : 0;
  const longitudinal = Math.abs(along) / (along < 0 ? braking : acceleration);
  const required = Math.hypot(longitudinal, across / turn);
  // If this step crosses zero, bound the remaining reversed component by
  // propulsion too. Oblique changes can retain their lateral velocity.
  const fraction = Math.min(required > dt ? dt / required : 1,
    along < -current && braking > acceleration ? (current + Math.max(0, dt - current / braking) * acceleration) / -along : 1);
  let limit = Math.abs(across) > 1e-8 && fraction < 1 ? "turn"
    : along < -1e-8 ? "braking" : fraction < 1 ? "acceleration" : pace === speed ? "speed" : "approach";
  let ux = vx + fraction * ax, uy = vy + fraction * ay;
  const nx = clamp(x + ux * dt, left, right), ny = clamp(y + uy * dt, back, front);
  if (nx !== x + ux * dt || ny !== y + uy * dt) {
    // Explicit world correction. Keep the realized displacement for the next step.
    ux = (nx - x) / dt;
    uy = (ny - y) / dt;
    limit = "boundary";
  }
  state.x = nx;
  state.y = ny;
  state.vx = ux;
  state.vy = uy;
  return limit;
}

const start = ({ pos, velocity }) => ({ x: pos[0], y: pos[1], vx: velocity[0], vy: velocity[1] });

// A blocked actor is owned by the contact solver. No displacement here.
export function stepPursuit(input) {
  input ??= {};
  const { pos, velocity, goal, blocked } = input;
  if (!valid(input)) {
    const [vx, vy] = pair(velocity) ? velocity : [0, 0];
    const actual = Math.hypot(vx, vy);
    return { pos: pair(pos) ? [...pos] : [0, 0], velocity: [vx, vy], speed: actual,
      desiredDirection: [0, 0], direction: direction(vx, vy, actual), arrived: false, limit: blocked ? "contact" : "invalid" };
  }

  const state = start(input);
  const limit = integrate(state, input);
  const { x, y, vx, vy } = state;
  const dx = goal[0] - pos[0], dy = goal[1] - pos[1];
  const actual = Math.hypot(vx, vy);
  const arrived = actual < 1e-8 && Math.hypot(goal[0] - x, goal[1] - y) < 1e-8;
  return { pos: [x, y], velocity: [vx, vy], speed: actual, desiredDirection: direction(dx, dy, Math.hypot(dx, dy)),
    direction: direction(vx, vy, actual), arrived, limit: arrived ? "settled" : limit };
}

// No future runner samples. Test a fixed observed shoulder estimate with
// the execution step, up to the existing 1.05 s perimeter window.
export function forceArrival(input, seconds) {
  if (!Number.isFinite(seconds) || seconds < 0 || !input || !valid(input)) return Infinity;
  const state = start(input);
  const maximum = Math.max(input.limits.speed, Math.hypot(state.vx, state.vy));
  const ticks = Math.min(63, Math.floor(seconds / input.dt + 1e-9));
  for (let i = 0; i <= ticks; i++) {
    const remaining = Math.hypot(state.x - input.goal[0], state.y - input.goal[1]);
    if (remaining <= .10) return i * input.dt;
    if (remaining > maximum * (ticks - i) * input.dt + .10) break;
    integrate(state, input);
  }
  return Infinity;
}
