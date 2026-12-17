import { wrapLook, type ClothesLook } from "@/profile/clothes";

export type ShopPresencePose = "front" | "back" | "side";
export type ShopPresenceFrame = "idle" | "stepA" | "stepB";

/** Live body under `pixdisc/rooms/{code}/shopPresence/{uid}`. */
export type ShopPresence = {
  uid: string;
  x: number;
  y: number;
  pose: ShopPresencePose;
  facingLeft: boolean;
  frame: ShopPresenceFrame;
  clothes: ClothesLook;
  at: string;
};

export type ShopPresenceDraft = Omit<ShopPresence, "at">;

export type ShopPresenceRecord = {
  x: number;
  y: number;
  pose: ShopPresencePose;
  facingLeft: boolean;
  frame: ShopPresenceFrame;
  hat: number;
  hair: number;
  shirt: number;
  pants: number;
  shoes: number;
  at: string;
};

const POSES: readonly ShopPresencePose[] = ["front", "back", "side"];
const FRAMES: readonly ShopPresenceFrame[] = ["idle", "stepA", "stepB"];

function isPose(value: unknown): value is ShopPresencePose {
  return typeof value === "string" && (POSES as readonly string[]).includes(value);
}

function isFrame(value: unknown): value is ShopPresenceFrame {
  return typeof value === "string" && (FRAMES as readonly string[]).includes(value);
}

function parseClothes(raw: Record<string, unknown>): ClothesLook | null {
  const hat = typeof raw.hat === "number" ? raw.hat : null;
  const hair = typeof raw.hair === "number" ? raw.hair : null;
  const shirt = typeof raw.shirt === "number" ? raw.shirt : null;
  const pants = typeof raw.pants === "number" ? raw.pants : null;
  const shoes = typeof raw.shoes === "number" ? raw.shoes : null;
  if (hat === null || hair === null || shirt === null || pants === null || shoes === null) {
    return null;
  }
  return wrapLook({ hat, hair, shirt, pants, shoes });
}

export function parseShopPresence(uid: string, raw: unknown): ShopPresence | null {
  if (!raw || typeof raw !== "object") return null;
  const value = raw as Record<string, unknown>;
  if (typeof value.x !== "number" || !Number.isFinite(value.x)) return null;
  if (typeof value.y !== "number" || !Number.isFinite(value.y)) return null;
  if (!isPose(value.pose)) return null;
  if (typeof value.facingLeft !== "boolean") return null;
  if (!isFrame(value.frame)) return null;
  const clothes = parseClothes(value);
  if (!clothes) return null;
  const at = typeof value.at === "string" ? value.at : "";
  return {
    uid,
    x: value.x,
    y: value.y,
    pose: value.pose,
    facingLeft: value.facingLeft,
    frame: value.frame,
    clothes,
    at,
  };
}

export function parseShopPresenceMap(raw: unknown): ShopPresence[] {
  if (!raw || typeof raw !== "object") return [];
  const seats: ShopPresence[] = [];
  for (const [uid, value] of Object.entries(raw as Record<string, unknown>)) {
    const parsed = parseShopPresence(uid, value);
    if (parsed) seats.push(parsed);
  }
  return seats.sort((a, b) => a.uid.localeCompare(b.uid));
}

export function shopPresenceRecord(draft: ShopPresenceDraft, at: string): ShopPresenceRecord {
  const clothes = wrapLook(draft.clothes);
  return {
    x: draft.x,
    y: draft.y,
    pose: draft.pose,
    facingLeft: draft.facingLeft,
    frame: draft.frame,
    hat: clothes.hat,
    hair: clothes.hair,
    shirt: clothes.shirt,
    pants: clothes.pants,
    shoes: clothes.shoes,
    at,
  };
}

export function shopPresenceFingerprint(draft: ShopPresenceDraft): string {
  const c = draft.clothes;
  return [
    Math.round(draft.x),
    Math.round(draft.y),
    draft.pose,
    draft.facingLeft ? "L" : "R",
    draft.frame,
    c.hat,
    c.hair,
    c.shirt,
    c.pants,
    c.shoes,
  ].join(":");
}

export function remoteShopPresenceExcept(
  seats: readonly ShopPresence[],
  youUid: string | null,
): ShopPresence[] {
  if (!youUid) return [...seats];
  return seats.filter((seat) => seat.uid !== youUid);
}
