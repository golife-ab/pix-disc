export const PROFILE_KEY = "pixdisc.profile";

export type Profile = {
  profileId: string;
  name: string;
  shirt: number;
  hat: number;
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

function isProfile(value: unknown): value is Omit<Profile, "discSlot"> & { discSlot?: number } {
  if (!value || typeof value !== "object") return false;
  const profile = value as Partial<Profile>;
  return (
    typeof profile.profileId === "string" &&
    typeof profile.name === "string" &&
    typeof profile.shirt === "number" &&
    typeof profile.hat === "number" &&
    typeof profile.updatedAt === "string" &&
    (profile.discSlot === undefined || typeof profile.discSlot === "number")
  );
}

function withDiscSlot(profile: Omit<Profile, "discSlot"> & { discSlot?: number }): Profile {
  return {
    ...profile,
    discSlot: wrapDiscSlot(profile.discSlot ?? 2),
  };
}

export function loadProfile(store: ProfileStore, now: string, createId: () => string): Profile {
  const raw = store.getItem(PROFILE_KEY);
  if (raw) {
    try {
      const parsed: unknown = JSON.parse(raw);
      if (isProfile(parsed)) return withDiscSlot(parsed);
    } catch {
      // Skriv över en trasig profil.
    }
  }

  const profile: Profile = {
    profileId: createId(),
    name: "Spelare",
    shirt: 0,
    hat: 1,
    discSlot: 2,
    updatedAt: now,
  };
  store.setItem(PROFILE_KEY, JSON.stringify(profile));
  return profile;
}

export function saveProfile(store: ProfileStore, profile: Profile): void {
  store.setItem(PROFILE_KEY, JSON.stringify(profile));
}
