import { START_BAG_SLOTS, START_KLIRR, normalizeWallet, type ShopWallet } from "@/content/shop";

export type WalletSeedInput = {
  klirr?: unknown;
  owned?: unknown;
  bagSlots?: unknown;
};

/**
 * Start package (PLAN Fas 4): 60 Klirr, 5 bag slots, empty owned list.
 * Never lowers an existing balance or bag capacity — only fills missing defaults.
 */
export function ensureStartPackage(existing: WalletSeedInput | null | undefined): {
  wallet: ShopWallet;
  seeded: boolean;
} {
  const hadKlirr = typeof existing?.klirr === "number" && Number.isFinite(existing.klirr);
  const hadBag = typeof existing?.bagSlots === "number" && Number.isFinite(existing.bagSlots);
  const hadOwned = Array.isArray(existing?.owned);
  const seeded = !existing || !hadKlirr || !hadBag || !hadOwned;

  const wallet = normalizeWallet({
    klirr: hadKlirr ? (existing!.klirr as number) : START_KLIRR,
    bagSlots: hadBag ? (existing!.bagSlots as number) : START_BAG_SLOTS,
    owned: hadOwned ? (existing!.owned as string[]) : [],
  });

  return { wallet, seeded };
}
