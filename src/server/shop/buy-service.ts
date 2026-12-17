import { isShopItemId, normalizeWallet, type ShopItemId, type ShopWallet } from "@/content/shop";
import { buyShopItem } from "@/game/sim/shop";
import { ensureWalletOnStore, type WalletStore } from "@/server/wallet/store";

export type BuyServiceResult =
  | {
      ok: true;
      wallet: ShopWallet;
      itemId: ShopItemId;
      price: number;
      message: string;
    }
  | { ok: false; error: string; status: number; message?: string; wallet?: ShopWallet };

/**
 * Server-authoritative shop buy (PLAN Fas 5 batch 1).
 * Price and eligibility come from the catalog via `buyShopItem` — never from the client.
 */
export async function buyItemOnStore(
  store: WalletStore,
  uid: string,
  itemIdRaw: string,
  now: string,
): Promise<BuyServiceResult> {
  if (!isShopItemId(itemIdRaw)) {
    return { ok: false, error: "bad_item", status: 400 };
  }
  const itemId: ShopItemId = itemIdRaw;

  const ensured = await ensureWalletOnStore(store, uid, now);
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

  await store.writeWallet(uid, bought.wallet, now);
  return {
    ok: true,
    wallet: normalizeWallet(bought.wallet),
    itemId,
    price: bought.item.price,
    message: bought.message,
  };
}
