import {
  fullShopStock,
  normalizeShopStock,
  stockRemaining,
  type ShopStock,
} from "@/content/shop-stock";
import type { ShopItemId } from "@/content/shop";

export type StockTakeResult =
  | { ok: true; stock: ShopStock }
  | { ok: false; stock: ShopStock; message: string };

/** Decrement one unit for everyone (PLAN: köpet tar bort exemplaret för alla). */
export function takeStock(stock: ShopStock, itemId: ShopItemId, now: string): StockTakeResult {
  const left = stockRemaining(stock, itemId);
  if (left < 1) {
    return { ok: false, stock, message: "SLUT" };
  }
  return {
    ok: true,
    stock: {
      ...stock,
      counts: { ...stock.counts, [itemId]: left - 1 },
      updatedAt: now,
    },
  };
}

/** Morning refill to max for every catalog id (idempotent by caller date). */
export function refillShopStock(stock: ShopStock | null, now: string, forDate: string): ShopStock {
  const next = fullShopStock(now, forDate);
  if (stock?.refilledForDate === forDate) {
    return normalizeShopStock(stock, now);
  }
  return next;
}

/** Calendar `YYYY-MM-DD` in Europe/Stockholm for a UTC instant. */
export function stockholmDate(isoOrDate: string | Date = new Date()): string {
  const date = typeof isoOrDate === "string" ? new Date(isoOrDate) : isoOrDate;
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Stockholm",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const year = parts.find((p) => p.type === "year")?.value ?? "1970";
  const month = parts.find((p) => p.type === "month")?.value ?? "01";
  const day = parts.find((p) => p.type === "day")?.value ?? "01";
  return `${year}-${month}-${day}`;
}

/** Hour 0–23 in Europe/Stockholm. */
export function stockholmHour(isoOrDate: string | Date = new Date()): number {
  const date = typeof isoOrDate === "string" ? new Date(isoOrDate) : isoOrDate;
  const hour = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Stockholm",
    hour: "2-digit",
    hourCycle: "h23",
  }).format(date);
  return Number.parseInt(hour, 10);
}

/** True when it is morning refill window (06:00 hour) in Stockholm. */
export function isStockholmMorningHour(isoOrDate: string | Date = new Date()): boolean {
  return stockholmHour(isoOrDate) === 6;
}
