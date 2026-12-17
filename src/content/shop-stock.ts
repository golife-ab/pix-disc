import { SHOP_CATALOG, shopItemById, type ShopItemId } from "@/content/shop";

/**
 * PLAN: each mold has 4 colors × 3 copies. Colors are not separate SKUs yet,
 * so shared stock is counted per catalog itemId with that total as the max.
 * Bags / cosmetics use a smaller shared pool.
 */
export const SHOP_STOCK_MAX_DISC = 12;
export const SHOP_STOCK_MAX_OTHER = 3;

export const SHOP_STOCK_COLLECTION = "shopStock";
export const SHOP_STOCK_DOC_ID = "global";

export type ShopStockCounts = Record<ShopItemId, number>;

export type ShopStock = {
  counts: ShopStockCounts;
  updatedAt: string;
  /** Calendar date `YYYY-MM-DD` in Europe/Stockholm when morning refill last ran. */
  refilledForDate: string | null;
};

export function maxStockForItem(id: ShopItemId): number {
  const item = shopItemById(id);
  if (!item) return 0;
  return item.kind === "disc" ? SHOP_STOCK_MAX_DISC : SHOP_STOCK_MAX_OTHER;
}

export function fullShopStock(updatedAt: string, refilledForDate: string | null = null): ShopStock {
  const counts = {} as ShopStockCounts;
  for (const item of SHOP_CATALOG) {
    counts[item.id] = maxStockForItem(item.id);
  }
  return { counts, updatedAt, refilledForDate };
}

export function normalizeShopStock(
  input: { counts?: Record<string, unknown>; updatedAt?: string; refilledForDate?: string | null } | null | undefined,
  now: string,
): ShopStock {
  const base = fullShopStock(now, null);
  if (!input) return base;
  const counts = {} as ShopStockCounts;
  for (const item of SHOP_CATALOG) {
    const raw = input.counts?.[item.id];
    const n = typeof raw === "number" && Number.isFinite(raw) ? Math.floor(raw) : maxStockForItem(item.id);
    counts[item.id] = Math.max(0, Math.min(maxStockForItem(item.id), n));
  }
  return {
    counts,
    updatedAt: typeof input.updatedAt === "string" ? input.updatedAt : now,
    refilledForDate: typeof input.refilledForDate === "string" ? input.refilledForDate : null,
  };
}

export function stockRemaining(stock: ShopStock, id: ShopItemId): number {
  return stock.counts[id] ?? 0;
}
