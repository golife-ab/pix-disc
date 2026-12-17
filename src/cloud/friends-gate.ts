/**
 * Friends two-browser CI gate — pure messages for Playwright + vitest.
 * Fail loudly when the lobby falls back to LOKALT RUM (per-tab Map fiction).
 */

export const FRIENDS_FIREBASE_RUM = "FIREBASE RUM";
export const FRIENDS_LOKALT_RUM = "LOKALT RUM";

type EnvLike = Record<string, string | undefined>;

/** True when this Playwright run is the merge-gate CI job. */
export function isFriendsCiGate(env: EnvLike = process.env): boolean {
  return Boolean(env.CI);
}

/**
 * Message when Firebase public env is missing so the Next build would ship LOKALT RUM.
 * Returns null when configured.
 */
export function friendsFirebaseMissingMessage(
  configured: boolean,
  env: EnvLike = process.env,
): string | null {
  if (configured) return null;
  if (isFriendsCiGate(env)) {
    return (
      "Friends CI gate FAILED: NEXT_PUBLIC_FIREBASE_* missing — e2e would show LOKALT RUM " +
      "(local Map fiction; host cannot see joiner across browsers). " +
      "pix-disc-pr must copy .env.example → .env.local before e2e."
    );
  }
  return (
    "NEXT_PUBLIC_FIREBASE_* missing — copy .env.example → .env.local " +
    "(or set CI/Vercel env) for FIREBASE RUM"
  );
}

/**
 * Clear failure when lobby footer is not FIREBASE RUM.
 * LOKALT RUM is the critical friends regression (shared seats/throws are fiction).
 */
export function friendsRumGateMessage(label: string, who: string): string | null {
  if (label === FRIENDS_FIREBASE_RUM) return null;
  if (label === FRIENDS_LOKALT_RUM) {
    return (
      `Friends gate FAILED (${who}): lobby shows LOKALT RUM — local Map fiction; ` +
      "seats/throws will not sync across browsers. Need FIREBASE RUM " +
      "(NEXT_PUBLIC_FIREBASE_* inlined in the Next build)."
    );
  }
  return (
    `Friends gate FAILED (${who}): expected ${FRIENDS_FIREBASE_RUM}, got ${JSON.stringify(label)}.`
  );
}

/** Room must be on RTDB — never the local backend. */
export function friendsRoomNetworkGateMessage(
  roomNetwork: string | null,
  who: string,
): string | null {
  if (roomNetwork === "rtdb") return null;
  if (roomNetwork === "local" || roomNetwork === null) {
    return (
      `Friends gate FAILED (${who}): roomNetwork=${JSON.stringify(roomNetwork)} — ` +
      "expected rtdb. LOKALT RUM / local Map cannot host real friends play."
    );
  }
  return (
    `Friends gate FAILED (${who}): roomNetwork=${JSON.stringify(roomNetwork)} — expected rtdb.`
  );
}

export function assertFriendsFirebaseRum(label: string, who: string): void {
  const msg = friendsRumGateMessage(label, who);
  if (msg) throw new Error(msg);
}

export function assertFriendsRoomNetwork(roomNetwork: string | null, who: string): void {
  const msg = friendsRoomNetworkGateMessage(roomNetwork, who);
  if (msg) throw new Error(msg);
}
