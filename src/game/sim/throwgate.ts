export type Point = { x: number; y: number };

/** "Vid discen" means at most this many centimeters away. */
export const AT_DISC_CM = 150;

export function distanceCm(a: Point, b: Point): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return Math.sqrt(dx * dx + dy * dy);
}

/** A throw may start only when the player stands at the disc. */
export function canThrowFrom(player: Point, disc: Point): boolean {
  return distanceCm(player, disc) <= AT_DISC_CM;
}

/**
 * Where the next throw launches from: the OB marker if the disc went out,
 * otherwise the disc itself.
 */
export function throwOrigin(disc: Point, obCrossing: Point | null): Point {
  return obCrossing ?? disc;
}