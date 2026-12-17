import { expect, test } from "vitest";
import { SHOP_CATALOG } from "@/content/shop";
import { nearestShelf, shopShelves, SHOP_SPAWN } from "@/content/shop-floor";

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
