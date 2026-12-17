export type Point = { x: number; y: number };

/** "Vid discen" means at most this many centimeters away. */
export const AT_DISC_CM = 150;

export function distanceCm(a: Point, b: Point): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return Math.sqrt(dx * dx + dy * dy);
}

/** OB disc must be picked up before the next throw may start. */
export function mustRetrieve(obCrossing: Point | null, retrieved: boolean): boolean {
  return obCrossing !== null && !retrieved;
}

/** Space near the disc in OB picks it up. */
export function canRetrieve(
  player: Point,
  disc: Point,
  obCrossing: Point | null,
  retrieved: boolean,
): boolean {
  return mustRetrieve(obCrossing, retrieved) && distanceCm(player, disc) <= AT_DISC_CM;
}

/**
 * A throw may start only when the player stands at the throw origin,
 * and only after any OB disc has been retrieved.
 */
export function canThrowFrom(
  player: Point,
  disc: Point,
  obCrossing: Point | null = null,
  retrieved = true,
): boolean {
  if (mustRetrieve(obCrossing, retrieved)) return false;
  return distanceCm(player, throwOrigin(disc, obCrossing)) <= AT_DISC_CM;
}

/**
 * Where the next throw launches from: the OB marker if the disc went out,
 * otherwise the disc itself.
 */
export function throwOrigin(disc: Point, obCrossing: Point | null): Point {
  return obCrossing ?? disc;
}

/**
 * When a throw from the OB mark starts, clear pending OB so the marker vanishes
 * immediately. Origin is captured before the clear.
 */
export function beginThrowFromOb(
  disc: Point,
  obCrossing: Point | null,
): { origin: Point; obCrossing: null; retrieved: true } {
  return {
    origin: throwOrigin(disc, obCrossing),
    obCrossing: null,
    retrieved: true,
  };
}
