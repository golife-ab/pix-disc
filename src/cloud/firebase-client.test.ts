import { expect, test, vi } from "vitest";
import { loadProfile, readStoredProfile } from "@/profile/profile";
import { connectEmail, connectGoogle, ensureAnonymousUid, peekAccount, watchAccount } from "./firebase-client";

const { auth, signInAnonymously, onIdTokenChanged } = vi.hoisted(() => ({
  auth: { currentUser: null as null | { uid: string }, authStateReady: vi.fn() },
  signInAnonymously: vi.fn(),
  onIdTokenChanged: vi.fn(),
}));

vi.mock("./config", () => ({
  isFirebaseProfileConfigured: () => true,
  readFirebaseProfileConfig: () => ({}),
}));
vi.mock("firebase/app", () => ({ getApps: () => [{}] }));
const { signIn, deleteUser, setDoc } = vi.hoisted(() => ({
  signIn: vi.fn(),
  deleteUser: vi.fn(),
  setDoc: vi.fn(),
}));

vi.mock("firebase/auth", () => ({
  getAuth: () => auth, signInAnonymously, onIdTokenChanged, deleteUser,
  EmailAuthProvider: { credential: vi.fn() },
  GoogleAuthProvider: class {
    setCustomParameters() {}
    static credentialFromError() { return {}; }
  },
  linkWithPopup: vi.fn().mockRejectedValue({ code: "auth/credential-already-in-use" }),
  linkWithCredential: vi.fn().mockRejectedValue({ code: "auth/email-already-in-use" }),
  signInWithCredential: signIn,
  signInWithEmailAndPassword: signIn,
}));
vi.mock("firebase/firestore", () => ({ getFirestore: () => ({}), doc: vi.fn(), getDoc: async () => ({ exists: () => false }), setDoc }));

test("återställ sparat konto före gästinloggning och följ kontobyten", async () => {
  const user = {
    uid: "saved",
    isAnonymous: false,
    email: "sara@example.org",
    displayName: "Sara",
    providerData: [{ providerId: "password" }],
  };
  auth.authStateReady.mockImplementationOnce(async () => { auth.currentUser = user; });
  expect(await Promise.all([ensureAnonymousUid(), ensureAnonymousUid()])).toEqual(["saved", "saved"]);
  expect(signInAnonymously).not.toHaveBeenCalled();
  expect(peekAccount().kind).toBe("email");

  const listener = vi.fn();
  const unsubscribe = vi.fn();
  onIdTokenChanged.mockReturnValue(unsubscribe);
  const stop = watchAccount(listener);
  auth.currentUser = { ...user, uid: "other" };
  onIdTokenChanged.mock.calls[0]![1](auth.currentUser);
  expect(listener).toHaveBeenCalledWith(expect.objectContaining({ uid: "other", durable: true }));
  expect(await ensureAnonymousUid()).toBe("other");
  stop();
  expect(unsubscribe).toHaveBeenCalledOnce();
});

test.each(["google", "email"] as const)("befintligt %s-konto förblir inloggat efter byte från gäst", async kind => {
  const values = new Map<string, string>();
  const store = {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => { values.set(key, value); },
  };
  const now = "2026-12-18T10:00:00.000Z";
  loadProfile(store, now, () => "guest");
  const guest = { uid: "guest", isAnonymous: true, providerData: [] };
  auth.currentUser = guest;
  const member = {
    uid: "member", isAnonymous: false, email: "sara@example.org",
    providerData: [{ providerId: kind === "google" ? "google.com" : "password" }],
  };
  signIn.mockImplementationOnce(async () => { auth.currentUser = member; });
  // Firebase User.delete() signs out the entire Auth instance, even for an old user.
  deleteUser.mockImplementation(async () => { auth.currentUser = null; });
  const result = kind === "google"
    ? await connectGoogle(store, now)
    : await connectEmail(store, now, member.email, "test-only");
  expect(result.account).toMatchObject({ kind, uid: "member", durable: true });
  expect(readStoredProfile(store)?.profileId).toBe("member");
  expect(await ensureAnonymousUid()).toBe("member");
  expect(deleteUser).not.toHaveBeenCalled();
});
