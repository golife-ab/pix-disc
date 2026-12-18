import { isDiscId, type BagDisc } from "@/content/discs";

/** Append-only throw written under `pixdisc/rooms/{code}/throws/{id}`. */
export type RoomThrow = {
  id: string;
  /** Penalty event referencing the previous throw, no flight. */
  rethrow?: true;
  waterChoice?: "bank" | "previous";
  uid: string;
  holeIndex: number;
  x: number;
  y: number;
  aimDegrees: number;
  hyzer: number;
  nose: number;
  height?: number;
  power: number;
  discId: BagDisc["id"];
  at: string;
};

export type RoomThrowDraft = Omit<RoomThrow, "id" | "at">;

export { discById as discFromId } from "@/content/discs";

export function parseRoomThrow(id: string, raw: unknown): RoomThrow | null {
  if (!raw || typeof raw !== "object") return null;
  const value = raw as Record<string, unknown>;
  if (typeof value.uid !== "string" || !value.uid) return null;
  if (typeof value.holeIndex !== "number" || !Number.isFinite(value.holeIndex)) return null;
  if (typeof value.x !== "number" || typeof value.y !== "number") return null;
  if (typeof value.aimDegrees !== "number" || typeof value.power !== "number") return null;
  if (typeof value.hyzer !== "number") return null;
  if (!isDiscId(value.discId)) return null;
  const nose = typeof value.nose === "number" ? value.nose : 0;
  const at = typeof value.at === "string" ? value.at : "";
  return {
    id,
    ...(value.rethrow === true ? { rethrow: true as const } : {}),
    ...(value.waterChoice === "bank" || value.waterChoice === "previous" ? { waterChoice: value.waterChoice } : {}),
    uid: value.uid,
    holeIndex: Math.trunc(value.holeIndex),
    x: value.x,
    y: value.y,
    aimDegrees: value.aimDegrees,
    hyzer: value.hyzer,
    nose,
    height: typeof value.height === "number" && Number.isFinite(value.height) ? Math.min(1, Math.max(-1, value.height)) : 0,
    power: value.power,
    discId: value.discId,
    at,
  };
}

export function parseRoomThrows(raw: unknown): RoomThrow[] {
  if (!raw || typeof raw !== "object") return [];
  const throws: RoomThrow[] = [];
  for (const [id, value] of Object.entries(raw as Record<string, unknown>)) {
    const parsed = parseRoomThrow(id, value);
    if (parsed) throws.push(parsed);
  }
  return throws.sort((a, b) => a.at.localeCompare(b.at) || a.id.localeCompare(b.id));
}

export function roomThrowRecord(draft: RoomThrowDraft, at: string): Omit<RoomThrow, "id"> {
  return {
    ...(draft.rethrow ? { rethrow: true as const } : {}),
    ...(draft.waterChoice ? { waterChoice: draft.waterChoice } : {}),
    uid: draft.uid,
    holeIndex: draft.holeIndex,
    x: draft.x,
    y: draft.y,
    aimDegrees: draft.aimDegrees,
    hyzer: draft.hyzer,
    nose: draft.nose,
    height: draft.height ?? 0,
    power: draft.power,
    discId: draft.discId,
    at,
  };
}

export function makeThrowId(nowMs: number, random: () => number): string {
  const stamp = Math.max(0, Math.trunc(nowMs)).toString(36);
  const salt = Math.floor(random() * 1e9)
    .toString(36)
    .slice(0, 6);
  return `${stamp}_${salt}`;
}
