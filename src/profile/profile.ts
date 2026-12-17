export const PROFILE_KEY = "pixdisc.profile";

export type Profile = {
  profileId: string;
  name: string;
  shirt: number;
  hat: number;
  updatedAt: string;
};

export type ProfileStore = {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
};

function isProfile(value: unknown): value is Profile {
  if (!value || typeof value !== "object") return false;
  const profile = value as Partial<Profile>;
  return (
    typeof profile.profileId === "string" &&
    typeof profile.name === "string" &&
    typeof profile.shirt === "number" &&
    typeof profile.hat === "number" &&
    typeof profile.updatedAt === "string"
  );
}

export function loadProfile(store: ProfileStore, now: string, createId: () => string): Profile {
  const raw = store.getItem(PROFILE_KEY);
  if (raw) {
    try {
      const parsed: unknown = JSON.parse(raw);
      if (isProfile(parsed)) return parsed;
    } catch {
      // Skriv över en trasig profil.
    }
  }

  const profile: Profile = {
    profileId: createId(),
    name: "Spelare",
    shirt: 0,
    hat: 1,
    updatedAt: now,
  };
  store.setItem(PROFILE_KEY, JSON.stringify(profile));
  return profile;
}

export function saveProfile(store: ProfileStore, profile: Profile): void {
  store.setItem(PROFILE_KEY, JSON.stringify(profile));
}
