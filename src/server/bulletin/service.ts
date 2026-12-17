import {
  bulletinRows,
  clampRoundRatings,
  parseBestsMap,
  type BulletinRecord,
} from "@/content/bulletin";
import type { LeaderboardRow } from "@/game/sim/leaderboard";
import type { BulletinStore } from "@/server/bulletin/store";

export type BulletinListResult = {
  ok: true;
  rows: LeaderboardRow[];
  stub: boolean;
};

export type BulletinPublishResult =
  | { ok: true; row: LeaderboardRow; record: BulletinRecord }
  | { ok: false; error: string; status: number; message?: string };

export async function listBulletin(
  store: BulletinStore | null,
  limit = 8,
): Promise<BulletinListResult> {
  if (!store) {
    return { ok: true, rows: [], stub: true };
  }
  const records = await store.list(Math.max(limit, 32));
  return { ok: true, rows: bulletinRows(records, limit), stub: false };
}

export async function publishBulletin(
  store: BulletinStore,
  uid: string,
  body: unknown,
  now: string,
): Promise<BulletinPublishResult> {
  if (!body || typeof body !== "object") {
    return { ok: false, error: "bad_body", status: 400 };
  }
  const raw = body as Record<string, unknown>;
  const name =
    typeof raw.name === "string" && raw.name.trim() ? raw.name.trim().slice(0, 24) : null;
  if (!name) {
    return { ok: false, error: "bad_name", status: 400, message: "NAMN SAKNAS" };
  }
  const record = await store.publish({
    uid,
    name,
    roundRatings: clampRoundRatings(raw.roundRatings),
    bests: parseBestsMap(raw.bests),
    updatedAt: now,
  });
  const row = bulletinRows([record], 1)[0];
  if (!row) {
    return { ok: false, error: "bad_row", status: 500 };
  }
  return { ok: true, row, record };
}
