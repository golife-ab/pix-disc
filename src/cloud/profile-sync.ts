import { mergeWallets, normalizeWallet, type ShopItemId } from "@/content/shop";
import { bagDiscs, wrapDiscSlot } from "@/content/discs";
import { lookFromProfile } from "@/profile/clothes";
import { BEST_PREFIX } from "@/game/sim/scorecard";
import { normalizeDisplayName } from "@/profile/display-name";
import {
  BEST_COURSE_IDS,
  walletFromProfile,
  type Profile,
  type ProfileBest,
  type ProfileBests,
  type ProfileStore,
} from "@/profile/profile";

export const BEST_STORAGE_PREFIX = BEST_PREFIX;

export function bindProfileId(profile: Profile, uid: string): Profile {
  if (profile.profileId === uid) return profile;
  return { ...profile, profileId: uid };
}

export function pickNewerProfile(local: Profile, remote: Profile): Profile {
  return remote.updatedAt >= local.updatedAt ? remote : local;
}

export function parseBest(value: unknown): ProfileBest | null {
  if (!value || typeof value !== "object") return null;
  const data = value as Partial<ProfileBest>;
  if (
    typeof data.total !== "number" ||
    !Number.isInteger(data.total) ||
    data.total < 1 ||
    data.total > 200 ||
    typeof data.toPar !== "number" ||
    !Number.isInteger(data.toPar) ||
    data.toPar < -50 ||
    data.toPar > 100 ||
    typeof data.finishedAt !== "string" ||
    data.finishedAt.length < 20 ||
    data.finishedAt.length > 40
  ) {
    return null;
  }
  return { total: data.total, toPar: data.toPar, finishedAt: data.finishedAt };
}

export function parseBests(value: unknown): ProfileBests {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const data = value as Record<string, unknown>;
  const out: ProfileBests = {};
  for (const courseId of BEST_COURSE_IDS) {
    const parsed = parseBest(data[courseId]);
    if (parsed) out[courseId] = parsed;
  }
  return out;
}

export function mergeBests(left?: ProfileBests, right?: ProfileBests): ProfileBests {
  const out: ProfileBests = { ...left };
  for (const courseId of BEST_COURSE_IDS) {
    const a = left?.[courseId];
    const b = right?.[courseId];
    if (!a) {
      if (b) out[courseId] = b;
      continue;
    }
    if (!b) {
      out[courseId] = a;
      continue;
    }
    out[courseId] = b.total < a.total ? b : a;
  }
  return out;
}

export function readBestsFromStore(store: ProfileStore): ProfileBests {
  const out: ProfileBests = {};
  for (const courseId of BEST_COURSE_IDS) {
    const raw = store.getItem(`${BEST_STORAGE_PREFIX}${courseId}`);
    if (!raw) continue;
    try {
      const parsed = JSON.parse(raw) as { courseId?: string } & Partial<ProfileBest>;
      const best = parseBest(parsed);
      if (best) out[courseId] = best;
    } catch {
      // Trasig personbästa-cache räknas som saknad.
    }
  }
  return out;
}

export function writeBestsToStore(store: ProfileStore, bests: ProfileBests): void {
  for (const courseId of BEST_COURSE_IDS) {
    const best = bests[courseId];
    if (!best) continue;
    store.setItem(
      `${BEST_STORAGE_PREFIX}${courseId}`,
      JSON.stringify({
        courseId,
        total: best.total,
        toPar: best.toPar,
        finishedAt: best.finishedAt,
      }),
    );
  }
}

export function absorbBests(profile: Profile, extra?: ProfileBests): Profile {
  const bests = mergeBests(profile.bests, extra);
  return { ...profile, bests };
}

/**
 * Clothes / name / bests only — what the client may write to Firestore (Fas 4).
 * Wallet fields are Admin-only (`/api/wallet/*`).
 */
export type ProfileClothesWrite = {
  profileId: string;
  name: string;
  hat: number;
  hair: number;
  shirt: number;
  pants: number;
  shoes: number;
  discSlot: number;
  updatedAt: string;
  bests?: ProfileBests;
};

export function resolveCloudProfile(
  stored: Profile | null,
  remote: Profile | null,
  uid: string,
): { profile: Profile; push: boolean } | null {
  if (remote && stored) {
    const bound = bindProfileId(stored, uid);
    const clothes =
      remote.updatedAt >= bound.updatedAt ? bindProfileId(remote, uid) : bound;
    const bests = mergeBests(bound.bests, remote.bests);
    // Keep local∪remote wallet in the cache for UX; never push wallet (rules lock it).
    const wallet = mergeWallets(walletFromProfile(bound), walletFromProfile(remote));
    const profile = {
      ...clothes,
      bests,
      klirr: wallet.klirr,
      owned: [...wallet.owned],
      bagSlots: wallet.bagSlots,
    };
    const bestsChanged = JSON.stringify(bests) !== JSON.stringify(remote.bests ?? {});
    const push =
      clothes.updatedAt > remote.updatedAt ||
      profile.profileId !== remote.profileId ||
      bestsChanged;
    return { profile, push };
  }
  if (remote) {
    const profile = bindProfileId(remote, uid);
    return { profile, push: profile.profileId !== remote.profileId };
  }
  if (stored) return { profile: bindProfileId(stored, uid), push: true };
  return null;
}

/** Full profile record (parse / Admin). Prefer `profileClothesRecord` for client writes. */
export function profileRecord(profile: Profile, uid: string): Profile {
  const look = lookFromProfile(profile);
  const wallet = normalizeWallet({
    klirr: profile.klirr,
    owned: profile.owned,
    bagSlots: profile.bagSlots,
  });
  return {
    profileId: uid,
    name: normalizeDisplayName(profile.name),
    ...look,
    discSlot: wrapDiscSlot(profile.discSlot, bagDiscs(wallet.owned)),
    klirr: wallet.klirr,
    owned: [...wallet.owned],
    bagSlots: wallet.bagSlots,
    updatedAt: profile.updatedAt,
    bests: parseBests(profile.bests ?? {}),
  };
}

/** Client Firestore write payload — omits klirr / owned / bagSlots. */
export function profileClothesRecord(profile: Profile, uid: string): ProfileClothesWrite {
  const look = lookFromProfile(profile);
  const bests = parseBests(profile.bests ?? {});
  const record: ProfileClothesWrite = {
    profileId: uid,
    name: normalizeDisplayName(profile.name),
    ...look,
    discSlot: wrapDiscSlot(profile.discSlot, bagDiscs(profile.owned)),
    updatedAt: profile.updatedAt,
  };
  if (Object.keys(bests).length > 0) record.bests = bests;
  return record;
}

function parseOwned(value: unknown): ShopItemId[] {
  if (!Array.isArray(value)) return [];
  return [...normalizeWallet({ owned: value.map(String) }).owned];
}

export function parseRemoteProfile(value: unknown): Profile | null {
  if (!value || typeof value !== "object") return null;
  const data = value as Partial<Profile> & { bests?: unknown; owned?: unknown };
  if (
    typeof data.profileId !== "string" ||
    typeof data.name !== "string" ||
    typeof data.shirt !== "number" ||
    typeof data.hat !== "number" ||
    typeof data.updatedAt !== "string"
  ) {
    return null;
  }
  const wallet = normalizeWallet({
    klirr: typeof data.klirr === "number" ? data.klirr : undefined,
    owned: parseOwned(data.owned),
    bagSlots: typeof data.bagSlots === "number" ? data.bagSlots : undefined,
  });
  return profileRecord(
    {
      profileId: data.profileId,
      name: data.name,
      shirt: data.shirt,
      hat: data.hat,
      hair: typeof data.hair === "number" ? data.hair : 0,
      pants: typeof data.pants === "number" ? data.pants : 0,
      shoes: typeof data.shoes === "number" ? data.shoes : 0,
      discSlot: typeof data.discSlot === "number" ? data.discSlot : 2,
      klirr: wallet.klirr,
      owned: [...wallet.owned],
      bagSlots: wallet.bagSlots,
      updatedAt: data.updatedAt,
      bests: parseBests(data.bests),
    },
    data.profileId,
  );
}
