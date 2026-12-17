import type { Point } from "@/game/sim/throwgate";

/** Walkable rectangle in centimeters (matches PracticeScene clamp). */
export type WalkBounds = {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
};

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
  return {
    x: Math.min(bounds.maxX, Math.max(bounds.minX, Math.round(point.x))),
    y: Math.min(bounds.maxY, Math.max(bounds.minY, Math.round(point.y))),
  };
}
