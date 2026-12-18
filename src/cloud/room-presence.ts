import { isDiscId, type BagDisc } from "@/content/discs";
import { wrapLook, type ClothesLook } from "@/profile/clothes";

/** Pose / frame mirrors Phaser player sprites without importing Phaser. */
export type PresencePose = "front" | "back" | "side";
export type PresenceFrame = "idle" | "stepA" | "stepB" | "hold" | "windup" | "release";

type Equipment = {
  bagState?: "worn" | "open" | "ground";
  bagSlots?: number;
  discId?: BagDisc["id"];
};

/** Live seat body under `pixdisc/rooms/{code}/presence/{uid}`. */
export type RoomPresence = Equipment & {
  uid: string;
  x: number;
  y: number;
  pose: PresencePose;
  facingLeft: boolean;
  frame: PresenceFrame;
  clothes: ClothesLook;
  holding: boolean;
  /** Ground disc (cm) when known and not held. */
  lieX: number | null;
  lieY: number | null;
  discInBasket: boolean;
  at: string;
};

export type RoomPresenceDraft = Omit<RoomPresence, "at">;

/** Flat RTDB write shape (clothes indices at top level). */
export type RoomPresenceRecord = Equipment & {
  x: number;
  y: number;
  pose: PresencePose;
  facingLeft: boolean;
  frame: PresenceFrame;
  hat: number;
  hair: number;
  shirt: number;
  pants: number;
  shoes: number;
  holding: boolean;
  lieX: number | null;
  lieY: number | null;
  discInBasket: boolean;
  at: string;
};

const POSES: readonly PresencePose[] = ["front", "back", "side"];
const FRAMES: readonly PresenceFrame[] = ["idle", "stepA", "stepB", "hold", "windup", "release"];

function isPose(value: unknown): value is PresencePose {
  return typeof value === "string" && (POSES as readonly string[]).includes(value);
}

function isFrame(value: unknown): value is PresenceFrame {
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

function parseOptionalCoord(value: unknown): number | null {
  if (value === null || value === undefined) return null;
  if (typeof value === "number" && Number.isFinite(value)) return value;
  return null;
}

export function parseRoomPresence(uid: string, raw: unknown): RoomPresence | null {
  if (!raw || typeof raw !== "object") return null;
  const value = raw as Record<string, unknown>;
  if (typeof value.x !== "number" || !Number.isFinite(value.x)) return null;
  if (typeof value.y !== "number" || !Number.isFinite(value.y)) return null;
  if (!isPose(value.pose)) return null;
  if (typeof value.facingLeft !== "boolean") return null;
  if (!isFrame(value.frame)) return null;
  const clothes = parseClothes(value);
  if (!clothes) return null;
  if (typeof value.holding !== "boolean") return null;
  const discInBasket = typeof value.discInBasket === "boolean" ? value.discInBasket : false;
  const at = typeof value.at === "string" ? value.at : "";
  return {
    uid,
    bagState: value.bagState === "open" || value.bagState === "ground" ? value.bagState : "worn",
    bagSlots: value.bagSlots === 10 || value.bagSlots === 16 ? value.bagSlots : 5,
    discId: isDiscId(value.discId) ? value.discId : "fairway",
    x: value.x,
    y: value.y,
    pose: value.pose,
    facingLeft: value.facingLeft,
    frame: value.frame,
    clothes,
    holding: value.holding,
    lieX: parseOptionalCoord(value.lieX),
    lieY: parseOptionalCoord(value.lieY),
    discInBasket,
    at,
  };
}

export function parseRoomPresenceMap(raw: unknown): RoomPresence[] {
  if (!raw || typeof raw !== "object") return [];
  const seats: RoomPresence[] = [];
  for (const [uid, value] of Object.entries(raw as Record<string, unknown>)) {
    const parsed = parseRoomPresence(uid, value);
    if (parsed) seats.push(parsed);
  }
  return seats.sort((a, b) => a.uid.localeCompare(b.uid));
}

export function roomPresenceRecord(draft: RoomPresenceDraft, at: string): RoomPresenceRecord {
  const clothes = wrapLook(draft.clothes);
  return {
    bagState: draft.bagState ?? "worn",
    bagSlots: draft.bagSlots ?? 5,
    discId: draft.discId ?? "fairway",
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
    holding: draft.holding,
    lieX: draft.lieX,
    lieY: draft.lieY,
    discInBasket: draft.discInBasket,
    at,
  };
}

/** Fingerprint for publish throttle — skip RTDB write when unchanged. */
export function presenceFingerprint(draft: RoomPresenceDraft): string {
  const c = draft.clothes;
  return [
    Math.round(draft.x),
    Math.round(draft.y),
    draft.bagState,
    draft.bagSlots,
    draft.discId,
    draft.pose,
    draft.facingLeft ? "L" : "R",
    draft.frame,
    c.hat,
    c.hair,
    c.shirt,
    c.pants,
    c.shoes,
    draft.holding ? "1" : "0",
    draft.lieX === null ? "" : Math.round(draft.lieX),
    draft.lieY === null ? "" : Math.round(draft.lieY),
    draft.discInBasket ? "1" : "0",
  ].join(":");
}

/** Remotes only — drop self so the scene never doubles the local avatar. */
export function remotePresenceExcept(
  seats: readonly RoomPresence[],
  youUid: string | null,
): RoomPresence[] {
  if (!youUid) return [...seats];
  return seats.filter((seat) => seat.uid !== youUid);
}
