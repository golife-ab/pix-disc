import { parseRemoteProfile, profileRecord, resolveCloudProfile } from "@/cloud/profile-sync";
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

export async function hydrateProfile(input: {
  store: ProfileStore;
  remote: ProfileRemote | null;
  uid: string | null;
  now: string;
  createId: () => string;
}): Promise<Profile> {
  if (!input.remote || !input.uid) {
    return loadProfile(input.store, input.now, input.createId);
  }

  const stored = readStoredProfile(input.store);
  let remoteDoc: Profile | null = null;
  try {
    remoteDoc = parseRemoteProfile(await input.remote.get(input.uid));
  } catch {
    return stored ?? loadProfile(input.store, input.now, input.createId);
  }

  const resolved = resolveCloudProfile(stored, remoteDoc, input.uid);
  const profile =
    resolved?.profile ??
    profileRecord(loadProfile(input.store, input.now, () => input.uid!), input.uid);
  saveProfile(input.store, profile);
  if (resolved?.push !== false) {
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
  await remote.set(uid, profileRecord(profile, uid));
}
