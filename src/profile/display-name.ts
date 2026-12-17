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
