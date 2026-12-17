import {
  SHOP_STOCK_COLLECTION,
  SHOP_STOCK_DOC_ID,
  fullShopStock,
  normalizeShopStock,
  type ShopStock,
} from "@/content/shop-stock";
import type { Firestore } from "firebase-admin/firestore";

export type StockStore = {
  readStock(): Promise<ShopStock>;
  writeStock(stock: ShopStock): Promise<void>;
};

export function firestoreStockStore(db: Firestore): StockStore {
  const ref = db.collection(SHOP_STOCK_COLLECTION).doc(SHOP_STOCK_DOC_ID);
  return {
    async readStock() {
      const snap = await ref.get();
      const now = new Date().toISOString();
      if (!snap.exists) return fullShopStock(now, null);
      return normalizeShopStock(snap.data() as Record<string, unknown>, now);
    },
    async writeStock(stock) {
      await ref.set({
        counts: { ...stock.counts },
        updatedAt: stock.updatedAt,
        refilledForDate: stock.refilledForDate,
      });
    },
  };
}

export type MemoryStockState = { stock: ShopStock | null };

export function memoryStockStore(state: MemoryStockState = { stock: null }): StockStore {
  return {
    async readStock() {
      const now = new Date().toISOString();
      if (!state.stock) return fullShopStock(now, null);
      return normalizeShopStock(state.stock, now);
    },
    async writeStock(stock) {
      state.stock = {
        counts: { ...stock.counts },
        updatedAt: stock.updatedAt,
        refilledForDate: stock.refilledForDate,
      };
    },
  };
}
