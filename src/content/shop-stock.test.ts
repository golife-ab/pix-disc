import { describe, expect, test } from "vitest";
import { SHOP_CATALOG } from "@/content/shop";
import {
  SHOP_STOCK_MAX_DISC,
  SHOP_STOCK_MAX_OTHER,
  fullShopStock,
  maxStockForItem,
  normalizeShopStock,
  stockRemaining,
} from "@/content/shop-stock";

describe("shop-stock", () => {
  test("discar har 12, övrigt 3", () => {
    expect(maxStockForItem("approach")).toBe(SHOP_STOCK_MAX_DISC);
    expect(maxStockForItem("bag-round")).toBe(SHOP_STOCK_MAX_OTHER);
    expect(maxStockForItem("hat-gold")).toBe(SHOP_STOCK_MAX_OTHER);
  });

  test("full stock fyller katalogen", () => {
    const stock = fullShopStock("2026-12-17T05:00:00.000Z", "2026-12-17");
    expect(Object.keys(stock.counts)).toHaveLength(SHOP_CATALOG.length);
    expect(stock.counts.approach).toBe(12);
    expect(stock.counts["hat-gold"]).toBe(3);
    expect(stock.refilledForDate).toBe("2026-12-17");
  });

  test("normalize klämmer och fyller saknade", () => {
    const stock = normalizeShopStock(
      { counts: { approach: 99, driver: -1 }, updatedAt: "t" },
      "now",
    );
    expect(stockRemaining(stock, "approach")).toBe(12);
    expect(stockRemaining(stock, "driver")).toBe(0);
    expect(stockRemaining(stock, "turn-mid")).toBe(12);
  });
});
