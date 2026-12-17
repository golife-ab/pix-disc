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

/** Six hyllor along the north wall — one catalog row each. */
export function shopShelves(): readonly ShopShelf[] {
  return SHOP_CATALOG.map((item, index) => {
    const x = 48 + index * 72;
    return {
      id: item.id,
      x,
      y: 72,
      w: 56,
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
