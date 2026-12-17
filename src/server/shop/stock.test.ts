import { describe, expect, test } from "vitest";
import { fullShopStock } from "@/content/shop-stock";
import {
  isStockholmMorningHour,
  refillShopStock,
  stockholmDate,
  stockholmHour,
  takeStock,
} from "@/server/shop/stock";

describe("takeStock / refill", () => {
  test("tar ett exemplar och nekar vid noll", () => {
    const stock = fullShopStock("t0");
    const once = takeStock(stock, "approach", "t1");
    expect(once.ok).toBe(true);
    if (!once.ok) return;
    expect(once.stock.counts.approach).toBe(11);

    let cur = once.stock;
    for (let i = 0; i < 11; i += 1) {
      const next = takeStock(cur, "approach", `t${i + 2}`);
      expect(next.ok).toBe(true);
      if (!next.ok) return;
      cur = next.stock;
    }
    const empty = takeStock(cur, "approach", "end");
    expect(empty.ok).toBe(false);
    if (empty.ok) return;
    expect(empty.message).toBe("SLUT");
  });

  test("refill sätter max och idempotent per datum", () => {
    const depleted = takeStock(fullShopStock("t0"), "driver", "t1");
    expect(depleted.ok).toBe(true);
    if (!depleted.ok) return;
    const filled = refillShopStock(depleted.stock, "t2", "2026-12-17");
    expect(filled.counts.driver).toBe(12);
    expect(filled.refilledForDate).toBe("2026-12-17");

    const again = refillShopStock(
      { ...filled, counts: { ...filled.counts, driver: 1 } },
      "t3",
      "2026-12-17",
    );
    expect(again.counts.driver).toBe(1);
    expect(again.refilledForDate).toBe("2026-12-17");
  });
});

describe("stockholm time helpers", () => {
  test("date/hour for known UTC winter instant", () => {
    // 2026-12-17 05:30 UTC = 06:30 Europe/Stockholm (UTC+1)
    const iso = "2026-12-17T05:30:00.000Z";
    expect(stockholmDate(iso)).toBe("2026-12-17");
    expect(stockholmHour(iso)).toBe(6);
    expect(isStockholmMorningHour(iso)).toBe(true);
  });

  test("summer DST morning", () => {
    // 2026-07-01 04:15 UTC = 06:15 Europe/Stockholm (UTC+2)
    const iso = "2026-07-01T04:15:00.000Z";
    expect(stockholmDate(iso)).toBe("2026-07-01");
    expect(stockholmHour(iso)).toBe(6);
    expect(isStockholmMorningHour(iso)).toBe(true);
  });
});
