export function stepFilmTime(time, direction, { step, duration, preroll = 0 }) {
  const next = (Math.round(time / step) + direction) * step;
  return Math.max(-preroll, Math.min(duration, next));
}
