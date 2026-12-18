import type { HomeItem } from "@/game/sim/lobby";
import { DEFAULT_PROFILE_NAME } from "@/profile/profile";

export const MAX_DISPLAY_NAME_LEN = 24;

/** Letters the pixel HUD can draw (plus space). */
const NAME_CHAR = /^[A-Za-zÅÄÖåäö0-9 ._\-]$/;

export function normalizeDisplayName(raw: string): string {
  const trimmed = raw.replace(/\s+/g, " ").trim().slice(0, MAX_DISPLAY_NAME_LEN);
  return trimmed || DEFAULT_PROFILE_NAME;
}

/** True when friends would all look identical in the room seat list. */
export function needsFriendsDisplayName(name: string): boolean {
  return normalizeDisplayName(name) === DEFAULT_PROFILE_NAME;
}

/**
 * Distinct seat label when still on the default Spelare.
 * Used on SKAPA RUM / GÅ MED so lobby keys never wait on the NAMN modal (breaks e2e/CI).
 */
export function friendsFallbackName(uid: string): string {
  const tail = uid.replace(/[^a-zA-Z0-9]/g, "").slice(-4).toUpperCase() || "GAST";
  return normalizeDisplayName(`${DEFAULT_PROFILE_NAME}-${tail}`);
}

/**
 * Compact HUD form so Spelare-XXXX keeps its seat id when truncated
 * (otherwise SPELARE-JXI2 → SPELARE. and two guests look identical).
 */
export function compactDisplayName(name: string): string {
  const raw = normalizeDisplayName(name).toUpperCase();
  const m = /^SPELARE-([A-Z0-9]{2,8})$/.exec(raw);
  if (m) return `S-${m[1]}`;
  return raw;
}

/**
 * When SKAPA RUM / join-submit should auto-assign friendsFallbackName.
 * Opening GÅ MED (home→join) stays free so key `3` reaches the join screen.
 */
export function friendsConfirmNeedsDisplayName(
  screen: "home" | "play" | "join" | "room",
  homeItem: HomeItem | null,
  name: string,
): boolean {
  if (!needsFriendsDisplayName(name)) return false;
  if (screen === "join") return true;
  if (screen === "home") return homeItem === "create";
  return false;
}

export function parseDisplayName(
  raw: string,
): { ok: true; name: string } | { ok: false; message: string } {
  const trimmed = raw.replace(/\s+/g, " ").trim();
  if (!trimmed) return { ok: false, message: "TOM T NAMN" };
  if (trimmed.length > MAX_DISPLAY_NAME_LEN) return { ok: false, message: "MAX 24" };
  for (const char of trimmed) {
    if (!NAME_CHAR.test(char)) return { ok: false, message: "BARA BOKSTÄVER" };
  }
  return { ok: true, name: trimmed };
}
