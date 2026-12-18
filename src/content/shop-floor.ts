import { SHOP_CATALOG, type ShopItemId } from "@/content/shop";

export const SHOP_WORLD = { w: 512, h: 288 } as const;
export const SHOP_SPAWN = { x: 256, y: 240 } as const;
/** Reach distance in px from shelf center to interact. */
export const SHOP_REACH_PX = 28;

export type ShopShelf = {
  id: ShopItemId;
  x: number;
  y: number;
  w: number;
  h: number;
  label: string;
};

/** Inner label budget (px) at scale 1 — leaves 4px pad each side. */
export function shelfLabelMaxWidth(shelfW: number): number {
  return Math.max(0, shelfW - 8);
}

/** Two rows of four displays with a clear center aisle.
 * w=64 fits longest catalog names (9 glyphs × 6px) without slice(0,7). */
export function shopShelves(): readonly ShopShelf[] {
  return SHOP_CATALOG.map((item, index) => {
    const x = [88, 162, 286, 360][index % 4]!;
    return {
      id: item.id,
      x,
      y: 72 + Math.floor(index / 4) * 84,
      w: 64,
      h: 40,
      label: item.name,
    };
  });
}

export function shelfCenter(shelf: ShopShelf): { x: number; y: number } {
  return { x: shelf.x + shelf.w / 2, y: shelf.y + shelf.h };
}

export function nearestShelf(
  px: number,
  py: number,
  shelves: readonly ShopShelf[] = shopShelves(),
): ShopShelf | null {
  let best: ShopShelf | null = null;
  let bestDist = Infinity;
  for (const shelf of shelves) {
    const c = shelfCenter(shelf);
    const dx = px - c.x;
    const dy = py - c.y;
    const dist = Math.hypot(dx, dy);
    if (dist < bestDist) {
      bestDist = dist;
      best = shelf;
    }
  }
  if (!best || bestDist > SHOP_REACH_PX) return null;
  return best;
}
