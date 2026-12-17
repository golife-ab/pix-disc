import { mergeProfiles } from "@/cloud/profile-merge";
import {
  absorbBests,
  bindProfileId,
  parseRemoteProfile,
  profileRecord,
  readBestsFromStore,
  resolveCloudProfile,
  writeBestsToStore,
} from "@/cloud/profile-sync";
import {
  loadProfile,
  readStoredProfile,
  saveProfile,
  type Profile,
  type ProfileStore,
} from "@/profile/profile";

/** Minimal Firestore surface. The Firebase JS SDK implements this in the browser. */
export type ProfileRemote = {
  get(uid: string): Promise<unknown>;
  set(uid: string, value: Profile): Promise<void>;
};

function persistLocal(store: ProfileStore, profile: Profile): void {
  saveProfile(store, profile);
  writeBestsToStore(store, profile.bests ?? {});
}

export async function hydrateProfile(input: {
  store: ProfileStore;
  remote: ProfileRemote | null;
  uid: string | null;
  now: string;
  createId: () => string;
}): Promise<Profile> {
  if (!input.remote || !input.uid) {
    const local = loadProfile(input.store, input.now, input.createId);
    const profile = absorbBests(local, readBestsFromStore(input.store));
    persistLocal(input.store, profile);
    return profile;
  }

  const stored = readStoredProfile(input.store);
  let remoteDoc: Profile | null = null;
  try {
    remoteDoc = parseRemoteProfile(await input.remote.get(input.uid));
  } catch {
    const fallback = absorbBests(
      stored ?? loadProfile(input.store, input.now, input.createId),
      readBestsFromStore(input.store),
    );
    persistLocal(input.store, fallback);
    return fallback;
  }

  const resolved = resolveCloudProfile(stored, remoteDoc, input.uid);
  let profile =
    resolved?.profile ??
    profileRecord(loadProfile(input.store, input.now, () => input.uid!), input.uid);
  const beforeBests = JSON.stringify(profile.bests ?? {});
  profile = absorbBests(profile, readBestsFromStore(input.store));
  persistLocal(input.store, profile);
  const bestsChanged = JSON.stringify(profile.bests ?? {}) !== beforeBests;
  if (resolved?.push !== false || bestsChanged) {
    try {
      await input.remote.set(input.uid, profile);
    } catch {
      // Keep the local cache; next save retries the cloud write.
    }
  }
  return profile;
}

export async function pushProfileRemote(
  remote: ProfileRemote | null,
  uid: string | null,
  profile: Profile,
): Promise<void> {
  if (!remote || !uid) return;
  // Remote.set writes clothes-only (merge). Bind uid; wallet fields are ignored by the client writer.
  await remote.set(uid, bindProfileId(profile, uid));
}

export async function switchHydrateProfile(input: {
  store: ProfileStore;
  remote: ProfileRemote;
  toUid: string;
  source: Profile;
  now: string;
}): Promise<Profile> {
  let dest: Profile | null = null;
  try {
    dest = parseRemoteProfile(await input.remote.get(input.toUid));
  } catch {
    dest = null;
  }
  const merged = absorbBests(
    mergeProfiles(input.source, dest, input.toUid),
    readBestsFromStore(input.store),
  );
  // Wallet is Admin-owned — do not bump updatedAt / clothes write for wallet-only drift.
  const changed =
    !dest ||
    dest.shirt !== merged.shirt ||
    dest.hat !== merged.hat ||
    dest.hair !== merged.hair ||
    dest.pants !== merged.pants ||
    dest.shoes !== merged.shoes ||
    dest.discSlot !== merged.discSlot ||
    dest.name !== merged.name ||
    JSON.stringify(dest.bests ?? {}) !== JSON.stringify(merged.bests ?? {});
  const profile = {
    ...merged,
    profileId: input.toUid,
    updatedAt: changed ? input.now : merged.updatedAt,
  };
  persistLocal(input.store, profile);
  await input.remote.set(input.toUid, profile);
  return profile;
}
