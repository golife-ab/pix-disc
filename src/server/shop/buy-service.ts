import { isShopItemId, normalizeWallet, type ShopItemId, type ShopWallet } from "@/content/shop";
import type { ShopStock } from "@/content/shop-stock";
import { buyShopItem } from "@/game/sim/shop";
import { takeStock } from "@/server/shop/stock";
import type { StockStore } from "@/server/shop/stock-store";
import { ensureWalletOnStore, type WalletStore } from "@/server/wallet/store";

export type BuyServiceResult =
  | {
      ok: true;
      wallet: ShopWallet;
      stock: ShopStock;
      itemId: ShopItemId;
      price: number;
      message: string;
    }
  | {
      ok: false;
      error: string;
      status: number;
      message?: string;
      wallet?: ShopWallet;
      stock?: ShopStock;
    };

/**
 * Server-authoritative shop buy (PLAN Fas 5).
 * Price from catalog; stock ≥ 1; wallet rules via `buyShopItem`.
 */
export async function buyItemOnStore(
  walletStore: WalletStore,
  stockStore: StockStore,
  uid: string,
  itemIdRaw: string,
  now: string,
): Promise<BuyServiceResult> {
  if (!isShopItemId(itemIdRaw)) {
    return { ok: false, error: "bad_item", status: 400 };
  }
  const itemId: ShopItemId = itemIdRaw;

  const ensured = await ensureWalletOnStore(walletStore, uid, now);
  const bought = buyShopItem(ensured.wallet, itemId);
  if (!bought.ok) {
    return {
      ok: false,
      error: "buy_denied",
      status: 400,
      message: bought.message,
      wallet: normalizeWallet(bought.wallet),
    };
  }

  const stock = await stockStore.readStock();
  const taken = takeStock(stock, itemId, now);
  if (!taken.ok) {
    return {
      ok: false,
      error: "buy_denied",
      status: 400,
      message: taken.message,
      wallet: normalizeWallet(ensured.wallet),
      stock: taken.stock,
    };
  }

  await walletStore.writeWallet(uid, bought.wallet, now);
  await stockStore.writeStock(taken.stock);
  return {
    ok: true,
    wallet: normalizeWallet(bought.wallet),
    stock: taken.stock,
    itemId,
    price: bought.item.price,
    message: bought.message,
  };
}
