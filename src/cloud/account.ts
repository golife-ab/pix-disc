export type AccountKind = "offline" | "guest" | "google" | "email" | "linked";

export type AccountUser = {
  uid: string;
  isAnonymous: boolean;
  email: string | null;
  displayName: string | null;
  providerData: readonly { providerId: string }[];
};

export type AccountSnapshot = {
  uid: string | null;
  kind: AccountKind;
  durable: boolean;
  email: string | null;
  headline: string;
  hint: string;
};

export const GOOGLE_PROVIDER = "google.com";
export const PASSWORD_PROVIDER = "password";

export function hasProvider(user: AccountUser, providerId: string): boolean {
  return user.providerData.some((entry) => entry.providerId === providerId);
}

export function accountFromUser(user: AccountUser | null): AccountSnapshot {
  if (!user) {
    return {
      uid: null,
      kind: "offline",
      durable: false,
      email: null,
      headline: "LOKALT",
      hint: "ONLINE SAKNAS",
    };
  }
  const google = hasProvider(user, GOOGLE_PROVIDER);
  const email = hasProvider(user, PASSWORD_PROVIDER);
  let kind: AccountKind;
  if (google && email) kind = "linked";
  else if (google) kind = "google";
  else if (email) kind = "email";
  else if (user.isAnonymous) kind = "guest";
  else kind = "linked";
  const durable = kind !== "guest";
  return {
    uid: user.uid,
    kind,
    durable,
    email: user.email,
    headline: accountHeadline(kind, user),
    hint: durable ? "SAMMA KONTO ÖVERALLT" : "SPARA FÖR NY TELEFON",
  };
}

export function accountHeadline(kind: AccountKind, user?: AccountUser | null): string {
  switch (kind) {
    case "offline":
      return "LOKALT";
    case "guest":
      return "GÄST";
    case "google":
      return googleHeadline(user);
    case "email":
      return emailHeadline(user);
    case "linked":
      return emailHeadline(user) === "E-POST" ? googleHeadline(user) : emailHeadline(user);
    default: {
      const _exhaustive: never = kind;
      throw new Error(`Okänt konto: ${_exhaustive}`);
    }
  }
}

export function parseEmailForm(
  email: string,
  password: string,
): { ok: true; email: string; password: string } | { ok: false; message: string } {
  const trimmed = email.trim().toLowerCase();
  if (!trimmed.includes("@") || !trimmed.includes(".") || trimmed.length < 6) {
    return { ok: false, message: "FEL E-POST" };
  }
  if (password.length < 6) {
    return { ok: false, message: "LÖSEN KORT" };
  }
  return { ok: true, email: trimmed, password };
}

export function authErrorMessage(code: string): string {
  switch (code) {
    case "auth/popup-closed-by-user":
    case "auth/cancelled-popup-request":
      return "AVBRUTEN";
    case "auth/popup-blocked":
      return "POPUP STOPPAD";
    case "auth/wrong-password":
    case "auth/invalid-credential":
    case "auth/user-not-found":
      return "FEL LÖSEN";
    case "auth/invalid-email":
      return "FEL E-POST";
    case "auth/weak-password":
      return "LÖSEN KORT";
    case "auth/network-request-failed":
      return "NÄT FEL";
    case "auth/unauthorized-domain":
      return "DOMÄN EJ TILLÅTEN";
    case "auth/operation-not-allowed":
      return "AUTH AV";
    case "auth/too-many-requests":
      return "VÄNTA LITE";
    default:
      return "KONTO FEL";
  }
}

export function authCode(error: unknown): string {
  if (!error || typeof error !== "object") return "unknown";
  const code = (error as { code?: unknown }).code;
  return typeof code === "string" ? code : "unknown";
}

export function isAuthCode(error: unknown, ...codes: string[]): boolean {
  return codes.includes(authCode(error));
}

function googleHeadline(user?: AccountUser | null): string {
  const local = user?.email?.split("@")[0] ?? user?.displayName;
  if (local && local.trim()) return local.trim().slice(0, 18).toUpperCase();
  return "GOOGLE";
}

function emailHeadline(user?: AccountUser | null): string {
  const local = user?.email?.split("@")[0];
  if (local && local.trim()) return local.trim().slice(0, 18).toUpperCase();
  return "E-POST";
}
