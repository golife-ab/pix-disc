import { initializeApp, getApps, type FirebaseApp } from "firebase/app";
import {
  EmailAuthProvider,
  GoogleAuthProvider,
  connectAuthEmulator,
  getAuth,
  linkWithCredential,
  linkWithPopup,
  onIdTokenChanged,
  signInAnonymously,
  signInWithCredential,
  signInWithEmailAndPassword,
  signInWithPopup,
  type Auth,
  type AuthError,
  type User,
} from "firebase/auth";
import {
  connectDatabaseEmulator,
  getDatabase,
  runTransaction,
  ref,
  get,
  set,
  update,
  onValue,
  onDisconnect,
  type Database,
} from "firebase/database";
import {
  connectFirestoreEmulator,
  doc,
  getDoc,
  getFirestore,
  setDoc,
  type Firestore,
} from "firebase/firestore";
import {
  accountFromUser,
  authCode,
  authErrorMessage,
  hasProvider,
  isAuthCode,
  parseEmailForm,
  type AccountSnapshot,
  type AccountUser,
} from "@/cloud/account";
import {
  isFirebaseConfigured,
  isFirebaseProfileConfigured,
  readFirebaseProfileConfig,
} from "@/cloud/config";
import {
  EMULATOR_HOST,
  EMULATOR_PORTS,
  emulatorProjectId,
  emulatorsEnabled,
} from "@/cloud/emulators";
import { PROFILE_COLLECTION } from "@/cloud/firestore-paths";
import type { RtdbClient } from "@/cloud/lobby-rtdb";
import {
  hydrateProfile,
  pushProfileRemote,
  switchHydrateProfile,
  type ProfileRemote,
} from "@/cloud/profile-remote";
import { profileClothesRecord, writeBestsToStore } from "@/cloud/profile-sync";
import { ensureServerWallet } from "@/cloud/wallet-api";
import {
  readStoredProfile,
  saveProfile,
  withWallet,
  type Profile,
  type ProfileStore,
} from "@/profile/profile";

type FirebaseHandles = {
  app: FirebaseApp;
  auth: Auth;
  firestore: Firestore;
  database: Database | null;
};

export type AccountActionResult = {
  profile: Profile;
  account: AccountSnapshot;
  message: string;
};

let handles: FirebaseHandles | null = null;
let uidReady: Promise<string | null> | null = null;

function firebaseHandles(): FirebaseHandles | null {
  const config = readFirebaseProfileConfig();
  if (!config) return null;
  if (handles) return handles;
  const useEmulators = emulatorsEnabled();
  const projectId = useEmulators ? emulatorProjectId(config.projectId) : config.projectId;
  const app =
    getApps()[0] ??
    initializeApp({
      apiKey: config.apiKey,
      authDomain: config.authDomain,
      projectId,
      appId: config.appId,
      ...(config.databaseURL
        ? {
            databaseURL: useEmulators
              ? `http://${EMULATOR_HOST}:${EMULATOR_PORTS.database}?ns=${projectId}`
              : config.databaseURL,
          }
        : {}),
    });
  handles = {
    app,
    auth: getAuth(app),
    firestore: getFirestore(app),
    database: config.databaseURL ? getDatabase(app) : null,
  };
  if (useEmulators) {
    connectAuthEmulator(handles.auth, `http://${EMULATOR_HOST}:${EMULATOR_PORTS.auth}`, {
      disableWarnings: true,
    });
    connectFirestoreEmulator(handles.firestore, EMULATOR_HOST, EMULATOR_PORTS.firestore);
    if (handles.database) {
      connectDatabaseEmulator(handles.database, EMULATOR_HOST, EMULATOR_PORTS.database);
    }
  }
  return handles;
}

function firestoreRemote(firestore: Firestore): ProfileRemote {
  return {
    async get(uid) {
      const snap = await getDoc(doc(firestore, PROFILE_COLLECTION, uid));
      return snap.exists() ? snap.data() : null;
    },
    async set(uid, value) {
      // Fas 4: merge clothes only — wallet is Admin-owned and must stay intact.
      await setDoc(doc(firestore, PROFILE_COLLECTION, uid), profileClothesRecord(value, uid), {
        merge: true,
      });
    },
  };
}

function asAccountUser(user: User | null): AccountUser | null {
  if (!user) return null;
  return {
    uid: user.uid,
    isAnonymous: user.isAnonymous,
    email: user.email,
    displayName: user.displayName,
    providerData: user.providerData.map((entry) => ({ providerId: entry.providerId })),
  };
}

export function watchAccount(listener: (account: AccountSnapshot) => void): () => void {
  const sdk = firebaseHandles();
  if (!sdk) return () => {};
  return onIdTokenChanged(sdk.auth, user => listener(accountFromUser(asAccountUser(user))));
}

export function rtdbClient(): RtdbClient | null {
  if (!isFirebaseConfigured()) return null;
  const sdk = firebaseHandles();
  if (!sdk?.database) return null;
  const database = sdk.database;
  return {
    async get(path) {
      const snap = await get(ref(database, path));
      return snap.exists() ? snap.val() : null;
    },
    async transact(path, change) {
      const result = await runTransaction(ref(database, path), change, { applyLocally: false });
      return result.committed;
    },
    async update(path, changes) {
      await update(ref(database, path), changes);
    },
    async set(path, value) {
      await set(ref(database, path), value);
    },
    on(path, cb, onError) {
      return onValue(ref(database, path), (snap) => {
        cb(snap.exists() ? snap.val() : null);
      }, onError);
    },
    async onDisconnectClear(path) {
      await onDisconnect(ref(database, path)).set(null);
    },
  };
}

export function peekAccount(): AccountSnapshot {
  const sdk = firebaseHandles();
  return accountFromUser(asAccountUser(sdk?.auth.currentUser ?? null));
}

export function ensureAnonymousUid(): Promise<string | null> {
  if (!isFirebaseProfileConfigured()) return Promise.resolve(null);
  uidReady ??= (async () => {
    const sdk = firebaseHandles();
    if (!sdk) return null;
    // Let Firebase restore the existing account before creating a guest.
    await sdk.auth.authStateReady();
    if (!sdk.auth.currentUser) {
      await signInAnonymously(sdk.auth);
    }
    return sdk.auth.currentUser?.uid ?? null;
  })().catch(() => null).finally(() => {
    // Share only the pending sign-in. A later account change can replace the uid.
    uidReady = null;
  });
  return uidReady;
}

/** Firebase ID token for wallet Route Handlers. Null offline / unsigned. */
export async function getIdToken(): Promise<string | null> {
  const sdk = firebaseHandles();
  const user = sdk?.auth.currentUser;
  if (!user) return null;
  try {
    return await user.getIdToken();
  } catch {
    return null;
  }
}

export async function hydrateCloudProfile(
  store: ProfileStore,
  now: string,
  createId: () => string,
): Promise<Profile> {
  const uid = await ensureAnonymousUid();
  const sdk = firebaseHandles();
  let profile = await hydrateProfile({
    store,
    remote: sdk ? firestoreRemote(sdk.firestore) : null,
    uid,
    now,
    createId,
  });

  // Fas 4: seed start package on the server when Admin is configured.
  if (uid && sdk) {
    const ensured = await ensureServerWallet(getIdToken);
    if (ensured.ok) {
      profile = withWallet(profile, ensured.wallet);
      persistProfile(store, profile);
    }
  }

  return profile;
}

export async function pushProfile(profile: Profile): Promise<void> {
  try {
    const uid = await ensureAnonymousUid();
    const sdk = firebaseHandles();
    await pushProfileRemote(sdk ? firestoreRemote(sdk.firestore) : null, uid, profile);
  } catch {
    // Background save — local cache already written; next hydrate/save retries.
  }
}

export function persistProfile(store: ProfileStore, profile: Profile): void {
  saveProfile(store, profile);
  writeBestsToStore(store, profile.bests ?? {});
  void pushProfile(profile);
}

export async function connectGoogle(
  store: ProfileStore,
  now: string,
): Promise<AccountActionResult> {
  return connectDurable(store, now, { type: "google" });
}

export async function connectEmail(
  store: ProfileStore,
  now: string,
  email: string,
  password: string,
): Promise<AccountActionResult> {
  const parsed = parseEmailForm(email, password);
  if (!parsed.ok) {
    const profile = readStoredProfile(store);
    if (!profile) throw new Error(parsed.message);
    return { profile, account: peekAccount(), message: parsed.message };
  }
  return connectDurable(store, now, { type: "email", email: parsed.email, password: parsed.password });
}

type DurableMethod =
  | { type: "google" }
  | { type: "email"; email: string; password: string };

async function connectDurable(
  store: ProfileStore,
  now: string,
  method: DurableMethod,
): Promise<AccountActionResult> {
  const sdk = firebaseHandles();
  if (!sdk) {
    const profile = readStoredProfile(store);
    if (!profile) throw new Error("ONLINE SAKNAS");
    return { profile, account: peekAccount(), message: "ONLINE SAKNAS" };
  }
  await ensureAnonymousUid();
  const prev = sdk.auth.currentUser;
  if (!prev) {
    const profile = readStoredProfile(store);
    if (!profile) throw new Error("ONLINE SAKNAS");
    return { profile, account: peekAccount(), message: "ONLINE SAKNAS" };
  }
  const source =
    readStoredProfile(store) ??
    (await hydrateCloudProfile(store, now, () => prev.uid));
  try {
    await attachMethod(sdk.auth, prev, method);
  } catch (error) {
    const profile = readStoredProfile(store) ?? source;
    return { profile, account: peekAccount(), message: authErrorMessage(authCode(error)) };
  }
  const next = sdk.auth.currentUser;
  if (!next) {
    return { profile: source, account: peekAccount(), message: "KONTO FEL" };
  }
  const named =
    source.name === "Spelare" && next.displayName
      ? { ...source, name: next.displayName.slice(0, 24) }
      : source;
  const profile = await switchHydrateProfile({
    store,
    remote: firestoreRemote(sdk.firestore),
    toUid: next.uid,
    source: named,
    now,
  });
  // Never delete the old guest here. Firebase User.delete() signs out the
  // shared Auth instance, which now holds the newly signed-in account.
  const account = peekAccount();
  const message = prev.uid === next.uid ? "SPARAD" : account.durable ? "HÄMTAD" : "SPARAD";
  return { profile, account, message };
}

async function attachMethod(auth: Auth, user: User, method: DurableMethod): Promise<void> {
  if (method.type === "google") {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: "select_account" });
    try {
      if (user.isAnonymous || !hasProvider(asAccountUser(user)!, "google.com")) {
        await linkWithPopup(user, provider);
        return;
      }
      await signInWithPopup(auth, provider);
      return;
    } catch (error) {
      if (
        isAuthCode(
          error,
          "auth/credential-already-in-use",
          "auth/email-already-in-use",
          "auth/account-exists-with-different-credential",
        )
      ) {
        const cred = GoogleAuthProvider.credentialFromError(error as AuthError);
        if (cred) {
          await signInWithCredential(auth, cred);
          return;
        }
        await signInWithPopup(auth, provider);
        return;
      }
      if (isAuthCode(error, "auth/provider-already-linked")) return;
      throw error;
    }
  }

  const credential = EmailAuthProvider.credential(method.email, method.password);
  try {
    if (user.isAnonymous || !hasProvider(asAccountUser(user)!, "password")) {
      await linkWithCredential(user, credential);
      return;
    }
    await signInWithEmailAndPassword(auth, method.email, method.password);
  } catch (error) {
    if (
      isAuthCode(
        error,
        "auth/credential-already-in-use",
        "auth/email-already-in-use",
        "auth/account-exists-with-different-credential",
      )
    ) {
      await signInWithEmailAndPassword(auth, method.email, method.password);
      return;
    }
    if (isAuthCode(error, "auth/provider-already-linked")) return;
    throw error;
  }
}
