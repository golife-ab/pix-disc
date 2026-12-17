import { lookFromProfile, type ClothesLook } from "@/profile/clothes";

export const PROFILE_KEY = "pixdisc.profile";

export type Profile = {
  profileId: string;
  name: string;
  shirt: number;
  hat: number;
  hair: number;
  pants: number;
  shoes: number;
  /** Senast valda disc i startväskan (0 putter, 1 mid, 2 fairway). */
  discSlot: number;
  updatedAt: string;
};

export type ProfileStore = {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
};

function wrapDiscSlot(slot: number): number {
  return ((slot % 3) + 3) % 3;
}

function isProfile(
  value: unknown,
): value is Omit<Profile, "discSlot" | "hair" | "pants" | "shoes"> & {
  discSlot?: number;
  hair?: number;
  pants?: number;
  shoes?: number;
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
    (profile.shoes === undefined || typeof profile.shoes === "number")
  );
}

function withDefaults(
  profile: Omit<Profile, "discSlot" | "hair" | "pants" | "shoes"> & {
    discSlot?: number;
    hair?: number;
    pants?: number;
    shoes?: number;
  },
): Profile {
  const look: ClothesLook = lookFromProfile(profile);
  return {
    ...profile,
    ...look,
    discSlot: wrapDiscSlot(profile.discSlot ?? 2),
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
    name: "Spelare",
    ...look,
    discSlot: 2,
    updatedAt: now,
  };
  store.setItem(PROFILE_KEY, JSON.stringify(profile));
  return profile;
}

export function saveProfile(store: ProfileStore, profile: Profile): void {
  store.setItem(PROFILE_KEY, JSON.stringify(withDefaults(profile)));
}
