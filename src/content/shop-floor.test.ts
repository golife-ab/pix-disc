import { walkTo } from "@/game/sim/walkbounds";
import { expect, test } from "vitest";
import { SHOP_CATALOG } from "@/content/shop";
import { nearestShelf, shopShelves, shopWalkBounds, SHOP_SPAWN } from "@/content/shop-floor";

test("hyllor täcker hela katalogen", () => {
  const shelves = shopShelves();
  expect(shelves).toHaveLength(SHOP_CATALOG.length);
  expect(shelves.map((s) => s.id)).toEqual(SHOP_CATALOG.map((item) => item.id));
  expect(shelves.every((s) => s.w >= 64)).toBe(true);
});

test("närmaste hylla inom räckhåll", () => {
  const first = shopShelves()[0]!;
  expect(nearestShelf(first.x + 20, first.y + 40)?.id).toBe(first.id);
  expect(nearestShelf(SHOP_SPAWN.x, SHOP_SPAWN.y)).toBeNull();
});

test("spelaren stannar framför varje hylla inom räckhåll", () => {
  for (const shelf of shopShelves()) {
    const x = shelf.x + shelf.w / 2;
    const stop = walkTo({ x, y: shelf.y + shelf.h + 30 }, { x, y: 0 }, shopWalkBounds);
    expect(stop.y).toBeGreaterThan(shelf.y + shelf.h);
    expect(nearestShelf(stop.x, stop.y)?.id).toBe(shelf.id);
  }
  expect(walkTo(SHOP_SPAWN, { x: 256, y: 100 }, shopWalkBounds).y).toBe(100);
});
