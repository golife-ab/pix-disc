import { describe, expect, test } from "vitest";
import { fullShopStock } from "@/content/shop-stock";
import { refillStockOnStore } from "@/server/shop/refill-service";
import { memoryStockStore } from "@/server/shop/stock-store";

describe("refillStockOnStore", () => {
  test("fyller på under Stockholm 06-timmen", async () => {
    const depleted = fullShopStock("t0");
    depleted.counts.approach = 0;
    const state = { stock: depleted };
    const store = memoryStockStore(state);
    // 05:10 UTC winter = 06:10 Stockholm
    const result = await refillStockOnStore(store, "2026-12-17T05:10:00.000Z");
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.skipped).toBe(false);
    expect(result.forDate).toBe("2026-12-17");
    expect(result.stock.counts.approach).toBe(12);
    expect(state.stock?.refilledForDate).toBe("2026-12-17");
  });

  test("skippar utanför morgontimmen om inte force", async () => {
    const store = memoryStockStore({
      stock: { ...fullShopStock("t0"), counts: { ...fullShopStock("t0").counts, driver: 1 } },
    });
    const result = await refillStockOnStore(store, "2026-12-17T12:00:00.000Z");
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.skipped).toBe(true);
    expect(result.reason).toBe("not_morning");
    expect(result.stock.counts.driver).toBe(1);
  });

  test("force fyller även mitt på dagen", async () => {
    const depleted = fullShopStock("t0");
    depleted.counts.driver = 2;
    const store = memoryStockStore({ stock: depleted });
    const result = await refillStockOnStore(store, "2026-12-17T12:00:00.000Z", { force: true });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.skipped).toBe(false);
    expect(result.stock.counts.driver).toBe(12);
  });

  test("andra anropet samma morgon är no-op", async () => {
    const store = memoryStockStore();
    const first = await refillStockOnStore(store, "2026-12-17T05:05:00.000Z");
    expect(first.ok && !first.skipped).toBe(true);
    // deplete after refill
    const mid = await store.readStock();
    mid.counts.approach = 1;
    await store.writeStock(mid);
    const second = await refillStockOnStore(store, "2026-12-17T05:45:00.000Z");
    expect(second.ok).toBe(true);
    if (!second.ok) return;
    expect(second.skipped).toBe(true);
    expect(second.reason).toBe("already_refilled");
    expect(second.stock.counts.approach).toBe(1);
  });
});
