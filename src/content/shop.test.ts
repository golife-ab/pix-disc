import { expect, test } from "vitest";
import {
  SHOP_CATALOG,
  START_KLIRR,
  flightLabelForShop,
  isShopItemId,
  shopItemById,
} from "@/content/shop";

test("katalog har discar, väskor och kosmetik", () => {
  expect(SHOP_CATALOG.length).toBeGreaterThanOrEqual(5);
  expect(SHOP_CATALOG.some((item) => item.kind === "disc")).toBe(true);
  expect(SHOP_CATALOG.some((item) => item.kind === "bag")).toBe(true);
  expect(SHOP_CATALOG.some((item) => item.kind === "cosmetic")).toBe(true);
  expect(START_KLIRR).toBe(60);
});

test("shopItemById och isShopItemId", () => {
  expect(shopItemById("driver")?.name).toBe("DRIVER");
  expect(shopItemById("nope")).toBeNull();
  expect(isShopItemId("approach")).toBe(true);
  expect(isShopItemId("putter")).toBe(false);
});

test("flyktetikett för disc", () => {
  const driver = shopItemById("driver")!;
  expect(flightLabelForShop(driver)).toBe("10 5 -1 2");
  expect(flightLabelForShop(shopItemById("bag-round")!)).toBeNull();
});
