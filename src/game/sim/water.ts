import { insideWater, type ThrowField } from "./flight";
import type { Point } from "./throwgate";
import { clampToWalkBounds, type WalkBounds } from "./walkbounds";

// Trace back from splashdown to the last dry, reachable part of the actual flight.
// Check centimetres along the crossing segment, including a possible fence or tree.
export function bankLie(samples: readonly Point[], ponds: NonNullable<ThrowField["water"]>, bounds: WalkBounds, fallback: Point): Point {
  for (let i = samples.length - 1; i > 0; i--) {
    const wet = samples[i]!, dry = samples[i - 1]!;
    if (insideWater(dry, ponds)) continue;
    const dx = dry.x - wet.x, dy = dry.y - wet.y;
    const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy)));
    for (let j = 0; j <= steps; j++) {
      const x = Math.round(wet.x + dx * j / steps);
      const y = Math.round(wet.y + dy * j / steps);
      if (insideWater({ x, y }, ponds)) continue;
      const point = clampToWalkBounds({ x, y }, bounds);
      if (point.x === x && point.y === y) return point;
    }
  }
  return { ...fallback };
}
