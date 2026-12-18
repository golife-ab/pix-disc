import { expect, test, vi } from "vitest";
import { ensureAnonymousUid, peekAccount, watchAccount } from "./firebase-client";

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
vi.mock("firebase/auth", () => ({ getAuth: () => auth, signInAnonymously, onIdTokenChanged }));
vi.mock("firebase/firestore", () => ({ getFirestore: () => ({}) }));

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
