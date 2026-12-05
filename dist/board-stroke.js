const squaredDistance = ([x, y], [a, b]) => (x - a) ** 2 + (y - b) ** 2;

function segmentError(point, start, end) {
  const dx = end[0] - start[0], dy = end[1] - start[1];
  const length = dx * dx + dy * dy;
  if (!length) return squaredDistance(point, start);
  const dxPoint = point[0] - start[0], dyPoint = point[1] - start[1];
  const along = Math.max(0, Math.min(1, (dxPoint * dx + dyPoint * dy) / length));
  return (dxPoint - along * dx) ** 2 + (dyPoint - along * dy) ** 2;
}

export function cleanStroke(samples, tolerance, limit = 513) {
  if (samples.length < 3) return samples.slice();
  const last = samples.length - 1;
  const keep = new Uint8Array(samples.length);
  keep[0] = keep[last] = 1;
  const pending = [[0, last]];
  while (pending.length) {
    const [from, to] = pending.pop();
    let split = -1, maxError = tolerance ** 2;
    for (let i = from + 1; i < to; i++) {
      const error = segmentError(samples[i], samples[from], samples[to]);
      if (error <= maxError) continue;
      split = i;
      maxError = error;
    }
    if (split < 0) continue;
    keep[split] = 1;
    pending.push([from, split], [split, to]);
  }
  const path = samples.filter((_, i) => keep[i]);
  if (path.length <= limit) return path;
  return Array.from({ length: limit }, (_, i) => path[Math.round(i * (path.length - 1) / (limit - 1))]);
}

export function nearestLeg(points, target, radius) {
  let closest = -1, maxError = radius ** 2;
  for (let i = 0; i + 1 < points.length; i++) {
    const error = segmentError(target, points[i], points[i + 1]);
    if (error >= maxError) continue;
    closest = i;
    maxError = error;
  }
  return closest;
}

export function gripPoint(point, start, origin) {
  const influence = Math.max(0, 1 - Math.sqrt(squaredDistance(point, start)) / 18);
  return [point[0] + (origin[0] - start[0]) * influence, point[1] + (origin[1] - start[1]) * influence];
}
