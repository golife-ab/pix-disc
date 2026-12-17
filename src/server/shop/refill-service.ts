import type { ShopStock } from "@/content/shop-stock";
import {
  isStockholmMorningHour,
  refillShopStock,
  stockholmDate,
} from "@/server/shop/stock";
import type { StockStore } from "@/server/shop/stock-store";

export type RefillServiceResult =
  | {
      ok: true;
      stock: ShopStock;
      forDate: string;
      skipped: boolean;
      reason?: "not_morning" | "already_refilled";
    }
  | { ok: false; error: string; status: number };

/**
 * Morning refill (PLAN): set shared stock to max at 06:00 Europe/Stockholm.
 * Idempotent per Stockholm calendar date. Callers that fire outside the hour
 * can pass `force` for manual/admin refill.
 */
export async function refillStockOnStore(
  store: StockStore,
  now: string,
  opts: { force?: boolean } = {},
): Promise<RefillServiceResult> {
  if (!opts.force && !isStockholmMorningHour(now)) {
    const existing = await store.readStock();
    return {
      ok: true,
      stock: existing,
      forDate: stockholmDate(now),
      skipped: true,
      reason: "not_morning",
    };
  }

  const forDate = stockholmDate(now);
  const existing = await store.readStock();
  if (!opts.force && existing.refilledForDate === forDate) {
    return {
      ok: true,
      stock: existing,
      forDate,
      skipped: true,
      reason: "already_refilled",
    };
  }

  const next = refillShopStock(existing, now, forDate);
  await store.writeStock(next);
  return { ok: true, stock: next, forDate, skipped: false };
}
