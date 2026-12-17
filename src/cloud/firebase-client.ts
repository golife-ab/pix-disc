import { initializeApp, getApps, type FirebaseApp } from "firebase/app";
import { getAuth, signInAnonymously, type Auth } from "firebase/auth";
import { doc, getDoc, getFirestore, setDoc, type Firestore } from "firebase/firestore";
import { isFirebaseProfileConfigured, readFirebaseProfileConfig } from "@/cloud/config";
import { PROFILE_COLLECTION } from "@/cloud/firestore-paths";
import { hydrateProfile, pushProfileRemote, type ProfileRemote } from "@/cloud/profile-remote";
import { profileRecord } from "@/cloud/profile-sync";
import { saveProfile, type Profile, type ProfileStore } from "@/profile/profile";

type FirebaseHandles = {
  app: FirebaseApp;
  auth: Auth;
  firestore: Firestore;
};

let handles: FirebaseHandles | null = null;
let uidReady: Promise<string | null> | null = null;

function firebaseHandles(): FirebaseHandles | null {
  const config = readFirebaseProfileConfig();
  if (!config) return null;
  if (handles) return handles;
  const app =
    getApps()[0] ??
    initializeApp({
      apiKey: config.apiKey,
      authDomain: config.authDomain,
      projectId: config.projectId,
      appId: config.appId,
      ...(config.databaseURL ? { databaseURL: config.databaseURL } : {}),
    });
  handles = {
    app,
    auth: getAuth(app),
    firestore: getFirestore(app),
  };
  return handles;
}

function firestoreRemote(firestore: Firestore): ProfileRemote {
  return {
    async get(uid) {
      const snap = await getDoc(doc(firestore, PROFILE_COLLECTION, uid));
      return snap.exists() ? snap.data() : null;
    },
    async set(uid, value) {
      await setDoc(doc(firestore, PROFILE_COLLECTION, uid), profileRecord(value, uid));
    },
  };
}

export function ensureAnonymousUid(): Promise<string | null> {
  if (!isFirebaseProfileConfigured()) return Promise.resolve(null);
  uidReady ??= (async () => {
    const sdk = firebaseHandles();
    if (!sdk) return null;
    if (!sdk.auth.currentUser) {
      await signInAnonymously(sdk.auth);
    }
    return sdk.auth.currentUser?.uid ?? null;
  })().catch(() => {
    uidReady = null;
    return null;
  });
  return uidReady;
}

export async function hydrateCloudProfile(
  store: ProfileStore,
  now: string,
  createId: () => string,
): Promise<Profile> {
  const uid = await ensureAnonymousUid();
  const sdk = firebaseHandles();
  return hydrateProfile({
    store,
    remote: sdk ? firestoreRemote(sdk.firestore) : null,
    uid,
    now,
    createId,
  });
}

export async function pushProfile(profile: Profile): Promise<void> {
  const uid = await ensureAnonymousUid();
  const sdk = firebaseHandles();
  await pushProfileRemote(sdk ? firestoreRemote(sdk.firestore) : null, uid, profile);
}

export function persistProfile(store: ProfileStore, profile: Profile): void {
  saveProfile(store, profile);
  void pushProfile(profile);
}
