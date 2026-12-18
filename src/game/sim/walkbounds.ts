import type { Point } from "@/game/sim/throwgate";

/** Walkable rectangle in centimeters (matches PracticeScene clamp). */
export type RectCm = {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
};

export type WalkBounds = RectCm & { buildings?: readonly RectCm[] };

/** Same 8px rim PracticeScene uses so the sprite never sits on the canvas edge. */
export const WALK_MARGIN_PX = 8;

export function walkBoundsFromWorld(
  world: { w: number; h: number },
  pxPerMeter: number,
  marginPx: number = WALK_MARGIN_PX,
): WalkBounds {
  const toCm = (px: number) => Math.round((px * 100) / pxPerMeter);
  const margin = toCm(marginPx);
  return {
    minX: margin,
    minY: margin,
    maxX: toCm(world.w) - margin,
    maxY: toCm(world.h) - margin,
  };
}

/**
 * Snap a lie / OB mark into the walkable field so Space can always re-arm.
 * Hard throws otherwise land past the walk clamp and soft-lock the round.
 */
export function clampToWalkBounds(point: Point, bounds: WalkBounds): Point {
  const clamped = {
    x: Math.min(bounds.maxX, Math.max(bounds.minX, Math.round(point.x))),
    y: Math.min(bounds.maxY, Math.max(bounds.minY, Math.round(point.y))),
  };
  for (const b of bounds.buildings ?? []) {
    const { x, y } = clamped;
    if (x <= b.minX || x >= b.maxX || y <= b.minY || y >= b.maxY) continue;
    // A roof landing moves to the nearest accessible wall, including OB marks.
    const edges = [
      { x, y: b.maxY }, { x, y: b.minY }, { x: b.minX, y }, { x: b.maxX, y },
    ].filter(p => p.x >= bounds.minX && p.x <= bounds.maxX && p.y >= bounds.minY && p.y <= bounds.maxY);
    const distance = (p: Point) => Math.abs(x - p.x) + Math.abs(y - p.y);
    return edges.sort((a, b) => distance(a) - distance(b))[0] ?? clamped;
  }
  return clamped;
}

/** Sweep each axis separately so diagonal movement slides along the wall. */
export function walkTo(from: Point, target: Point, bounds: WalkBounds): Point {
  let x = Math.min(bounds.maxX, Math.max(bounds.minX, target.x));
  let y = Math.min(bounds.maxY, Math.max(bounds.minY, target.y));
  const buildings = bounds.buildings ?? [];
  for (const b of buildings) {
    if (from.y <= b.minY || from.y >= b.maxY) continue;
    if (from.x <= b.minX) x = Math.min(x, b.minX);
    if (from.x >= b.maxX) x = Math.max(x, b.maxX);
  }
  for (const b of buildings) {
    if (x <= b.minX || x >= b.maxX) continue;
    if (from.y <= b.minY) y = Math.min(y, b.minY);
    if (from.y >= b.maxY) y = Math.max(y, b.maxY);
  }
  return { x, y };
}
