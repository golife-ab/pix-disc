import type { WorldPoint } from "@/content/courses/types";

/** Fairway-centerline: tee → doglegpunkter → korg. */
export function fairwayPath(
  tee: WorldPoint,
  basket: WorldPoint,
  fairway: ReadonlyArray<WorldPoint>,
): WorldPoint[] {
  return [tee, ...fairway, basket];
}

/** Rak längd tee→korg i meter (matchar UDisc Dist). */
export function holeLengthM(tee: WorldPoint, basket: WorldPoint, pxPerMeter: number): number {
  const dx = basket.x - tee.x;
  const dy = basket.y - tee.y;
  return Math.round(Math.hypot(dx, dy) / pxPerMeter);
}

/** Sant om fairway har minst en doglegpunkt. */
export function hasDogleg(fairway: ReadonlyArray<WorldPoint>): boolean {
  return fairway.length > 0;
}

/**
 * Siktvinkel i grader mot målet (skärmkoordinater: +x höger, +y ner).
 * 0 = öster, 90 = söder, 180 = väster, 270 = norr.
 */
export function aimDegreesToward(from: WorldPoint, to: WorldPoint): number {
  const deg = (Math.atan2(to.y - from.y, to.x - from.x) * 180) / Math.PI;
  return ((Math.round(deg) % 360) + 360) % 360;
}

/** Punkt på avstånd `meters` i bäring `bearingDeg` från `from` (världspixlar). */
export function pointAtBearing(
  from: WorldPoint,
  meters: number,
  bearingDeg: number,
  pxPerMeter: number,
): WorldPoint {
  const rad = (bearingDeg * Math.PI) / 180;
  return {
    x: from.x + Math.round(Math.cos(rad) * meters * pxPerMeter),
    y: from.y + Math.round(Math.sin(rad) * meters * pxPerMeter),
  };
}
