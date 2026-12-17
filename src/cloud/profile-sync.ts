import { lookFromProfile } from "@/profile/clothes";
import type { Profile } from "@/profile/profile";

export function bindProfileId(profile: Profile, uid: string): Profile {
  if (profile.profileId === uid) return profile;
  return { ...profile, profileId: uid };
}

export function pickNewerProfile(local: Profile, remote: Profile): Profile {
  return remote.updatedAt >= local.updatedAt ? remote : local;
}

export function resolveCloudProfile(
  stored: Profile | null,
  remote: Profile | null,
  uid: string,
): { profile: Profile; push: boolean } | null {
  if (remote && stored) {
    const bound = bindProfileId(stored, uid);
    if (remote.updatedAt >= bound.updatedAt) {
      const profile = bindProfileId(remote, uid);
      return { profile, push: profile.profileId !== remote.profileId };
    }
    return { profile: bound, push: true };
  }
  if (remote) {
    const profile = bindProfileId(remote, uid);
    return { profile, push: profile.profileId !== remote.profileId };
  }
  if (stored) return { profile: bindProfileId(stored, uid), push: true };
  return null;
}

export function profileRecord(profile: Profile, uid: string): Profile {
  const look = lookFromProfile(profile);
  return {
    profileId: uid,
    name: profile.name.slice(0, 24) || "Spelare",
    ...look,
    discSlot: ((profile.discSlot % 3) + 3) % 3,
    updatedAt: profile.updatedAt,
  };
}

export function parseRemoteProfile(value: unknown): Profile | null {
  if (!value || typeof value !== "object") return null;
  const data = value as Partial<Profile>;
  if (
    typeof data.profileId !== "string" ||
    typeof data.name !== "string" ||
    typeof data.shirt !== "number" ||
    typeof data.hat !== "number" ||
    typeof data.updatedAt !== "string"
  ) {
    return null;
  }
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
      updatedAt: data.updatedAt,
    },
    data.profileId,
  );
}
