import { FIELD } from "./situation.js?rev=60";

const clamp = (value, low, high) => Math.min(high, Math.max(low, value));

export const FIELD_ZOOMS = [1, 1.5, 2, 2.5, 3];

export function fieldViewport(width, height, situation, zoom, center, ballDepth = null) {
  const designFront = Math.min(FIELD.front, situation.goal + 11.4);
  const downfield = ballDepth === null ? 0 : clamp(ballDepth - designFront + 4, 0, situation.goal + 11.4 - designFront);
  const front = designFront + downfield;
  const back = Math.max(FIELD.back, situation.ownGoal - 11.4) + downfield;
  const insetX = width < 540 ? 13 : 22;
  const insetY = 14;
  const spanX = (FIELD.right - FIELD.left) / zoom;
  const spanY = (front - back) / zoom;
  const x = clamp(center?.[0] ?? 0, FIELD.left + spanX / 2, FIELD.right - spanX / 2);
  const y = clamp(center?.[1] ?? (front + back) / 2, back + spanY / 2, front - spanY / 2);
  return {
    width, height, insetX, insetY, situation, center: [x, y],
    left: x - spanX / 2, top: y + spanY / 2, bottom: y - spanY / 2,
    scaleX: (width - 2 * insetX) / spanX,
    scaleY: (height - 2 * insetY) / spanY
  };
}

export function fieldToScreen(view, [x, y]) {
  return [view.insetX + (x - view.left) * view.scaleX, view.insetY + (view.top - y) * view.scaleY];
}

export function screenToField(view, [x, y]) {
  return [view.left + (x - view.insetX) / view.scaleX, view.top - (y - view.insetY) / view.scaleY];
}

export function playerMarkerRadius(width) {
  return clamp(9.5 + (width - 360) * .007, 9, 14.5);
}
