import {
  START_BAG_SLOTS,
  START_KLIRR,
  normalizeWallet,
  type ShopItemId,
  type ShopWallet,
} from "@/content/shop";
import { lookFromProfile, type ClothesLook } from "@/profile/clothes";
import { bagDiscs, wrapDiscSlot } from "@/content/discs";

export const PROFILE_KEY = "pixdisc.profile";
export const DEFAULT_PROFILE_NAME = "Spelare";
export const BEST_COURSE_IDS = ["practice", "jarva-front9", "skogsbana", "jarva-back18"] as const;
export type BestCourseId = (typeof BEST_COURSE_IDS)[number];

export type ProfileBest = {
  total: number;
  toPar: number;
  finishedAt: string;
};

export type ProfileBests = Partial<Record<BestCourseId, ProfileBest>>;

export type Profile = {
  profileId: string;
  name: string;
  shirt: number;
  hat: number;
  hair: number;
  pants: number;
  shoes: number;
  /** Senast valda disc. Startdiscar 0–2, därefter köpta discar i köpordning. */
  discSlot: number;
  /** Klirr-saldo. Saknas på gamla dokument → START_KLIRR. */
  klirr: number;
  /** Köpta butiksvaror (discar, väskor, kosmetik). */
  owned: ShopItemId[];
  /** Väskans kapacitet (5 / 10 / 16). */
  bagSlots: number;
  updatedAt: string;
  /** Personbästa per bana. Saknas på gamla dokument. */
  bests?: ProfileBests;
};

export type ProfileStore = {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
};

function isProfile(
  value: unknown,
): value is Omit<Profile, "discSlot" | "hair" | "pants" | "shoes" | "klirr" | "owned" | "bagSlots"> & {
  discSlot?: number;
  hair?: number;
  pants?: number;
  shoes?: number;
  klirr?: number;
  owned?: string[];
  bagSlots?: number;
} {
  if (!value || typeof value !== "object") return false;
  const profile = value as Partial<Profile>;
  return (
    typeof profile.profileId === "string" &&
    typeof profile.name === "string" &&
    typeof profile.shirt === "number" &&
    typeof profile.hat === "number" &&
    typeof profile.updatedAt === "string" &&
    (profile.discSlot === undefined || typeof profile.discSlot === "number") &&
    (profile.hair === undefined || typeof profile.hair === "number") &&
    (profile.pants === undefined || typeof profile.pants === "number") &&
    (profile.shoes === undefined || typeof profile.shoes === "number") &&
    (profile.klirr === undefined || typeof profile.klirr === "number") &&
    (profile.owned === undefined || Array.isArray(profile.owned)) &&
    (profile.bagSlots === undefined || typeof profile.bagSlots === "number")
  );
}

function withDefaults(
  profile: Omit<Profile, "discSlot" | "hair" | "pants" | "shoes" | "klirr" | "owned" | "bagSlots"> & {
    discSlot?: number;
    hair?: number;
    pants?: number;
    shoes?: number;
    klirr?: number;
    owned?: string[];
    bagSlots?: number;
  },
): Profile {
  const look: ClothesLook = lookFromProfile(profile);
  const wallet = normalizeWallet({
    klirr: profile.klirr,
    owned: profile.owned,
    bagSlots: profile.bagSlots,
  });
  return {
    ...profile,
    ...look,
    discSlot: wrapDiscSlot(profile.discSlot ?? 2, bagDiscs(wallet.owned)),
    klirr: wallet.klirr,
    owned: [...wallet.owned],
    bagSlots: wallet.bagSlots,
  };
}

export function walletFromProfile(profile: Pick<Profile, "klirr" | "owned" | "bagSlots">): ShopWallet {
  return normalizeWallet({
    klirr: profile.klirr,
    owned: profile.owned,
    bagSlots: profile.bagSlots,
  });
}

export function withWallet(profile: Profile, wallet: ShopWallet): Profile {
  const next = normalizeWallet(wallet);
  return {
    ...profile,
    klirr: next.klirr,
    owned: [...next.owned],
    bagSlots: next.bagSlots,
  };
}

export function readStoredProfile(store: ProfileStore): Profile | null {
  const raw = store.getItem(PROFILE_KEY);
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (isProfile(parsed)) return withDefaults(parsed);
  } catch {
    // Trasig cache räknas som saknad.
  }
  return null;
}

export function loadProfile(store: ProfileStore, now: string, createId: () => string): Profile {
  const stored = readStoredProfile(store);
  if (stored) return stored;

  const look = lookFromProfile({ shirt: 0, hat: 1 });
  const profile: Profile = {
    profileId: createId(),
    name: DEFAULT_PROFILE_NAME,
    ...look,
    discSlot: 2,
    klirr: START_KLIRR,
    owned: [],
    bagSlots: START_BAG_SLOTS,
    updatedAt: now,
  };
  store.setItem(PROFILE_KEY, JSON.stringify(profile));
  return profile;
}

export function saveProfile(store: ProfileStore, profile: Profile): void {
  store.setItem(PROFILE_KEY, JSON.stringify(withDefaults(profile)));
}
