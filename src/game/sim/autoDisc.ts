import { STARTER_BAG, type BagDisc, type DiscStats } from "@/content/discs";
import { simulateThrow } from "@/game/sim/flight";

/**
 * Auto disc pick is a **suggestion only**.
 * It never locks the mold: `canSwapDisc` / `canOpenBag` (V, 1–3) stay as before —
 * swap anytime except while the disc is flying.
 */

/** Flat power-100 carry used to rank molds for remaining distance. */
export function estimatedMaxDistanceCm(disc: DiscStats): number {
  const flight = simulateThrow({
    x: 0,
    y: 0,
    aimDegrees: 0,
    hyzer: 0,
    nose: 0,
    power: 100,
    disc,
    wind: { x: 0, y: 0 },
  });
  return Math.hypot(flight.landing.x, flight.landing.y);
}

/**
 * Suggest a bag slot for distance-to-basket (cm).
 *
 * Near the basket the putter wins (shortest mold that still reaches).
 * On tee / longer lies: shortest mold that can cover the distance;
 * if none cover it, the longest mold in the bag.
 *
 * Does not mutate bag state and does not block a later manual swap.
 */
export function suggestDiscSlot(
  distanceToBasketCm: number,
  bag: readonly BagDisc[] = STARTER_BAG,
): number {
  if (bag.length === 0) return 0;
  const distance = Math.max(0, distanceToBasketCm);
  const ranked = bag.map((disc, slot) => ({
    slot,
    range: estimatedMaxDistanceCm(disc.stats),
  }));
  const reachers = ranked.filter((row) => row.range >= distance);
  if (reachers.length > 0) {
    return reachers.reduce((best, row) => (row.range < best.range ? row : best)).slot;
  }
  return ranked.reduce((best, row) => (row.range > best.range ? row : best)).slot;
}
