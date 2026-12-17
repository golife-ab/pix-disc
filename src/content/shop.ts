import type { DiscStats } from "@/content/discs";

/** Startsaldo enligt PLAN (fas 4). */
export const START_KLIRR = 60;
export const START_BAG_SLOTS = 5;

export type ShopItemKind = "disc" | "bag" | "cosmetic";

export type ShopItemId =
  | "approach"
  | "turn-mid"
  | "driver"
  | "bag-round"
  | "bag-tour"
  | "hat-gold";

export type ShopWallet = {
  klirr: number;
  owned: readonly ShopItemId[];
  bagSlots: number;
};

export type ShopItem = {
  id: ShopItemId;
  kind: ShopItemKind;
  name: string;
  price: number;
  blurb: string;
  /** Disc flight numbers when kind is disc. */
  stats?: DiscStats;
  /** Capacity when kind is bag. */
  bagSlots?: number;
  /** Hat palette index applied when kind is cosmetic. */
  hat?: number;
};

/**
 * Butikskatalog. Starter putter/mid/fairway säljs inte — de finns i startväskan.
 * Priser och väskor följer PLAN.md.
 */
export const SHOP_CATALOG: readonly ShopItem[] = [
  {
    id: "approach",
    kind: "disc",
    name: "APPROACH",
    price: 35,
    blurb: "STABIL APPROACH",
    stats: { speed: 3, glide: 3, turn: 0, fade: 2 },
  },
  {
    id: "turn-mid",
    kind: "disc",
    name: "TURN MID",
    price: 55,
    blurb: "TURNIG MID",
    stats: { speed: 5, glide: 5, turn: -2, fade: 1 },
  },
  {
    id: "driver",
    kind: "disc",
    name: "DRIVER",
    price: 85,
    blurb: "LÅNG DISTANS",
    stats: { speed: 10, glide: 5, turn: -1, fade: 2 },
  },
  {
    id: "bag-round",
    kind: "bag",
    name: "RUNDVÄSKA",
    price: 180,
    blurb: "10 PLATSER",
    bagSlots: 10,
  },
  {
    id: "bag-tour",
    kind: "bag",
    name: "TOURVÄSKA",
    price: 420,
    blurb: "16 PLATSER",
    bagSlots: 16,
  },
  {
    id: "hat-gold",
    kind: "cosmetic",
    name: "GULDMÖSSA",
    price: 40,
    blurb: "MÖSSA GUL",
    hat: 3,
  },
] as const;

export const SHOP_ITEM_IDS: readonly ShopItemId[] = SHOP_CATALOG.map((item) => item.id);

export function shopItemById(id: string): ShopItem | null {
  return SHOP_CATALOG.find((item) => item.id === id) ?? null;
}

export function isShopItemId(value: string): value is ShopItemId {
  return SHOP_ITEM_IDS.includes(value as ShopItemId);
}

export function flightLabelForShop(item: ShopItem): string | null {
  if (!item.stats) return null;
  const { speed, glide, turn, fade } = item.stats;
  return `${speed} ${glide} ${turn} ${fade}`;
}

export function defaultWallet(): ShopWallet {
  return { klirr: START_KLIRR, owned: [], bagSlots: START_BAG_SLOTS };
}

function uniqueOwned(ids: readonly string[]): ShopItemId[] {
  const out: ShopItemId[] = [];
  for (const id of ids) {
    if (!isShopItemId(id)) continue;
    if (!out.includes(id)) out.push(id);
  }
  return out;
}

export function normalizeWallet(
  input: { klirr?: number; owned?: readonly string[]; bagSlots?: number } | null | undefined,
): ShopWallet {
  const base = defaultWallet();
  if (!input) return base;
  const klirr =
    typeof input.klirr === "number" && Number.isFinite(input.klirr)
      ? Math.max(0, Math.min(99999, Math.floor(input.klirr)))
      : base.klirr;
  const bagSlots =
    typeof input.bagSlots === "number" && Number.isFinite(input.bagSlots)
      ? Math.max(START_BAG_SLOTS, Math.min(16, Math.floor(input.bagSlots)))
      : base.bagSlots;
  return { klirr, owned: uniqueOwned(input.owned ?? []), bagSlots };
}

/** Merge owned lists; keep the richer wallet when linking accounts. */
export function mergeWallets(left: ShopWallet, right: ShopWallet): ShopWallet {
  return {
    klirr: Math.max(left.klirr, right.klirr),
    owned: uniqueOwned([...left.owned, ...right.owned]),
    bagSlots: Math.max(left.bagSlots, right.bagSlots),
  };
}
