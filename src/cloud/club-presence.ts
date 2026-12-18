import { wrapLook, type ClothesLook } from "@/profile/clothes";

export type ClubPresencePose = "front" | "back" | "side";
export type ClubPresenceFrame = "idle" | "stepA" | "stepB";

/** Live body under `pixdisc/rooms/{code}/clubPresence/{uid}`. */
export type ClubPresence = {
  uid: string;
  name: string;
  x: number;
  y: number;
  pose: ClubPresencePose;
  facingLeft: boolean;
  frame: ClubPresenceFrame;
  clothes: ClothesLook;
  bagSlots: number;
  ready: boolean;
  at: string;
};

export type ClubPresenceDraft = Omit<ClubPresence, "at"> & { courseId?: string };

export type ClubPresenceRecord = {
  courseId?: string;
  name: string;
  x: number;
  y: number;
  pose: ClubPresencePose;
  facingLeft: boolean;
  frame: ClubPresenceFrame;
  hat: number;
  hair: number;
  shirt: number;
  pants: number;
  shoes: number;
  bagSlots: number;
  ready: boolean;
  at: string;
};

const POSES: readonly ClubPresencePose[] = ["front", "back", "side"];
const FRAMES: readonly ClubPresenceFrame[] = ["idle", "stepA", "stepB"];

function isPose(value: unknown): value is ClubPresencePose {
  return typeof value === "string" && (POSES as readonly string[]).includes(value);
}

function isFrame(value: unknown): value is ClubPresenceFrame {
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

export function parseClubPresence(uid: string, raw: unknown): ClubPresence | null {
  if (!raw || typeof raw !== "object") return null;
  const value = raw as Record<string, unknown>;
  if (typeof value.x !== "number" || !Number.isFinite(value.x)) return null;
  if (typeof value.y !== "number" || !Number.isFinite(value.y)) return null;
  if (!isPose(value.pose)) return null;
  if (typeof value.facingLeft !== "boolean") return null;
  if (!isFrame(value.frame)) return null;
  const clothes = parseClothes(value);
  if (!clothes) return null;
  const name = typeof value.name === "string" && value.name.trim() ? value.name.trim() : "SPELARE";
  const bagSlots =
    typeof value.bagSlots === "number" && Number.isFinite(value.bagSlots)
      ? Math.max(1, Math.floor(value.bagSlots))
      : 5;
  const ready = value.ready === true;
  const at = typeof value.at === "string" ? value.at : "";
  return {
    uid,
    name,
    x: value.x,
    y: value.y,
    pose: value.pose,
    facingLeft: value.facingLeft,
    frame: value.frame,
    clothes,
    bagSlots,
    ready,
    at,
  };
}

export function parseClubPresenceMap(raw: unknown): ClubPresence[] {
  if (!raw || typeof raw !== "object") return [];
  const seats: ClubPresence[] = [];
  for (const [uid, value] of Object.entries(raw as Record<string, unknown>)) {
    const parsed = parseClubPresence(uid, value);
    if (parsed) seats.push(parsed);
  }
  return seats.sort((a, b) => a.uid.localeCompare(b.uid));
}

export function clubPresenceRecord(draft: ClubPresenceDraft, at: string): ClubPresenceRecord {
  const clothes = wrapLook(draft.clothes);
  return {
    name: draft.name.trim() || "SPELARE",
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
    bagSlots: Math.max(1, Math.floor(draft.bagSlots)),
    ...(draft.courseId ? { courseId: draft.courseId } : {}),
    ready: draft.ready === true,
    at,
  };
}

export function clubPresenceFingerprint(draft: ClubPresenceDraft): string {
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
    draft.name.trim(),
    draft.bagSlots,
    draft.courseId,
    draft.ready ? "1" : "0",
  ].join(":");
}

export function remoteClubPresenceExcept(
  seats: readonly ClubPresence[],
  youUid: string | null,
): ClubPresence[] {
  if (!youUid) return [...seats];
  return seats.filter((seat) => seat.uid !== youUid);
}
