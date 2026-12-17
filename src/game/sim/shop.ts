import { STARTER_BAG } from "@/content/discs";
import {
  SHOP_CATALOG,
  defaultWallet,
  mergeWallets,
  normalizeWallet,
  shopItemById,
  type ShopItem,
  type ShopItemId,
  type ShopWallet,
} from "@/content/shop";

export type { ShopWallet, ShopItem, ShopItemId };
export { defaultWallet, mergeWallets, normalizeWallet };

export type ShopState = {
  open: boolean;
  cursor: number;
  message: string | null;
};

export type ShopBuyResult =
  | { ok: true; wallet: ShopWallet; item: ShopItem; message: string }
  | { ok: false; wallet: ShopWallet; message: string };

export type ShopRow = {
  index: number;
  item: ShopItem;
  owned: boolean;
  affordable: boolean;
  canBuy: boolean;
  status: string;
  cursor: boolean;
};

export function closedShop(): ShopState {
  return { open: false, cursor: 0, message: null };
}

export function openShop(state: ShopState = closedShop()): ShopState {
  return { open: true, cursor: wrapCursor(state.cursor), message: null };
}

export function closeShop(state: ShopState): ShopState {
  return { ...state, open: false, message: null };
}

export function moveShopCursor(state: ShopState, delta: number): ShopState {
  if (!state.open) return state;
  return { ...state, cursor: wrapCursor(state.cursor + delta), message: null };
}

export function setShopCursor(state: ShopState, cursor: number): ShopState {
  if (!state.open) return state;
  return { ...state, cursor: wrapCursor(cursor), message: null };
}

function wrapCursor(cursor: number): number {
  const span = SHOP_CATALOG.length;
  return ((cursor % span) + span) % span;
}

export function ownsItem(wallet: ShopWallet, id: ShopItemId): boolean {
  return wallet.owned.includes(id);
}

/** Starter discs + owned shop discs fill bag slots (PLAN: 3+2 at start). */
export function usedBagSlots(wallet: ShopWallet): number {
  const ownedDiscs = wallet.owned.filter((id) => shopItemById(id)?.kind === "disc").length;
  return STARTER_BAG.length + ownedDiscs;
}

export function bagHasRoom(wallet: ShopWallet): boolean {
  return usedBagSlots(wallet) < wallet.bagSlots;
}

export function canBuyItem(
  wallet: ShopWallet,
  item: ShopItem,
  remaining?: number | null,
): boolean {
  if (ownsItem(wallet, item.id)) return false;
  if (wallet.klirr < item.price) return false;
  if (item.kind === "bag") {
    const slots = item.bagSlots ?? 0;
    if (slots <= wallet.bagSlots) return false;
  }
  if (item.kind === "disc" && !bagHasRoom(wallet)) return false;
  if (remaining !== undefined && remaining !== null && remaining < 1) return false;
  return true;
}

export function buyReason(
  wallet: ShopWallet,
  item: ShopItem,
  remaining?: number | null,
): string {
  if (ownsItem(wallet, item.id)) return "ÄGD";
  if (item.kind === "bag" && (item.bagSlots ?? 0) <= wallet.bagSlots) return "HAR BÄTTRE";
  if (wallet.klirr < item.price) return "FÖR DYR";
  if (item.kind === "disc" && !bagHasRoom(wallet)) return "FULL";
  if (remaining !== undefined && remaining !== null && remaining < 1) return "SLUT";
  return "KÖP";
}

export function buyShopItem(
  wallet: ShopWallet,
  itemId: ShopItemId,
  remaining?: number | null,
): ShopBuyResult {
  const item = shopItemById(itemId);
  if (!item) {
    return { ok: false, wallet, message: "SAKNAS" };
  }
  if (!canBuyItem(wallet, item, remaining)) {
    return { ok: false, wallet, message: buyReason(wallet, item, remaining) };
  }
  const next: ShopWallet = {
    klirr: wallet.klirr - item.price,
    owned: [...wallet.owned, item.id],
    bagSlots: item.kind === "bag" ? (item.bagSlots ?? wallet.bagSlots) : wallet.bagSlots,
  };
  return { ok: true, wallet: next, item, message: `KÖPT ${item.name}` };
}

export function applyCosmetic(wallet: ShopWallet, item: ShopItem): { hat?: number } {
  if (item.kind !== "cosmetic" || item.hat === undefined) return {};
  if (!ownsItem(wallet, item.id)) return {};
  return { hat: item.hat };
}

export function shopRows(wallet: ShopWallet, state: ShopState): ShopRow[] {
  return SHOP_CATALOG.map((item, index) => {
    const owned = ownsItem(wallet, item.id);
    const affordable = wallet.klirr >= item.price;
    const canBuy = canBuyItem(wallet, item);
    return {
      index,
      item,
      owned,
      affordable,
      canBuy,
      status: buyReason(wallet, item),
      cursor: state.open && state.cursor === index,
    };
  });
}

export function selectedShopItem(state: ShopState): ShopItem {
  return SHOP_CATALOG[wrapCursor(state.cursor)]!;
}
