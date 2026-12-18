import { expect, test } from "vitest";
import {
  accountFromUser,
  authErrorMessage,
  hasProvider,
  parseEmailForm,
  type AccountUser,
} from "@/cloud/account";

const guest: AccountUser = {
  uid: "anon-1",
  isAnonymous: true,
  email: null,
  displayName: null,
  providerData: [],
};

test("gäst är inte hållbar", () => {
  const snap = accountFromUser(guest);
  expect(snap.kind).toBe("guest");
  expect(snap.durable).toBe(false);
  expect(snap.headline).toBe("GÄST");
  expect(snap.hint).toContain("TELEFON");
});

test("google-konto visar lokal del av e-post", () => {
  const user = {
    uid: "g-1",
    isAnonymous: false,
    email: "anton@golife.se",
    displayName: "Anton",
    providerData: [{ providerId: "google.com" }],
  };
  const snap = accountFromUser(user);
  expect(snap.kind).toBe("google");
  expect(snap.durable).toBe(true);
  expect(snap.headline).toBe("ANTON");
  expect(hasProvider(user, "google.com")).toBe(true);
});

test("e-post plus google räknas som linked", () => {
  const snap = accountFromUser({
    uid: "g-2",
    isAnonymous: false,
    email: "kim@example.com",
    displayName: null,
    providerData: [{ providerId: "google.com" }, { providerId: "password" }],
  });
  expect(snap.kind).toBe("linked");
  expect(snap.headline).toBe("KIM");
});

test("offline utan user", () => {
  expect(accountFromUser(null)).toMatchObject({ kind: "offline", durable: false, headline: "LOKALT" });
});

test("e-postformulär kräver @ och minst 6 tecken lösen", () => {
  expect(parseEmailForm("anton@golife.se", "hemligt").ok).toBe(true);
  expect(parseEmailForm("  ANTON@GOLIFE.SE ", "hemligt")).toEqual({
    ok: true,
    email: "anton@golife.se",
    password: "hemligt",
  });
  expect(parseEmailForm("anton", "hemligt").ok).toBe(false);
  expect(parseEmailForm("anton@golife.se", "kort").ok).toBe(false);
});

test("auth-fel blir korta svenska rader", () => {
  expect(authErrorMessage("auth/popup-closed-by-user")).toBe("AVBRUTEN");
  expect(authErrorMessage("auth/wrong-password")).toBe("FEL LÖSEN");
  expect(authErrorMessage("auth/popup-blocked")).toBe("POPUP STOPPAD");
  expect(authErrorMessage("auth/nope")).toBe("KONTO FEL");
});

test("sparad inloggning visas även innan leverantörslistan har laddats", () => {
  const account = accountFromUser({ ...guest, isAnonymous: false, email: "anton@example.org" });
  expect(account.durable).toBe(true);
  expect(account.headline).toBe("ANTON");
});

test("länkad Google-inloggning har företräde framför en gammal gästflagga", () => {
  const account = accountFromUser({ ...guest, providerData: [{ providerId: "google.com" }] });
  expect(account.kind).toBe("google");
  expect(account.durable).toBe(true);
});
