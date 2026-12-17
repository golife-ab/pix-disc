import { BEST_COURSE_IDS, type BestCourseId, type ProfileBests } from "@/profile/profile";
import {
  entryFromProfile,
  leaderboardRows,
  sortLeaderboard,
  type LeaderboardEntry,
  type LeaderboardRow,
} from "@/game/sim/leaderboard";
import { playerRating } from "@/game/sim/rating";

export const BULLETIN_COLLECTION = "bulletinBoard";

export type BulletinRecord = {
  uid: string;
  name: string;
  /** Latest round ratings (oldest → newest). Empty = ORANKAD. */
  roundRatings: number[];
  bests: ProfileBests;
  updatedAt: string;
};

export type BulletinPublishInput = {
  uid: string;
  name: string;
  roundRatings?: number[];
  bests?: ProfileBests;
  updatedAt: string;
};

const MAX_RATINGS = 16;

export function clampRoundRatings(raw: unknown): number[] {
  if (!Array.isArray(raw)) return [];
  const out: number[] = [];
  for (const value of raw) {
    if (typeof value !== "number" || !Number.isFinite(value)) continue;
    out.push(Math.round(Math.min(1100, Math.max(600, value))));
    if (out.length >= MAX_RATINGS) break;
  }
  return out;
}

export function parseBestsMap(raw: unknown): ProfileBests {
  if (!raw || typeof raw !== "object") return {};
  const bests: ProfileBests = {};
  for (const courseId of BEST_COURSE_IDS) {
    const item = (raw as Record<string, unknown>)[courseId];
    if (!item || typeof item !== "object") continue;
    const row = item as Record<string, unknown>;
    if (typeof row.total !== "number" || !Number.isFinite(row.total)) continue;
    if (typeof row.toPar !== "number" || !Number.isFinite(row.toPar)) continue;
    if (typeof row.finishedAt !== "string") continue;
    bests[courseId as BestCourseId] = {
      total: Math.floor(row.total),
      toPar: Math.floor(row.toPar),
      finishedAt: row.finishedAt,
    };
  }
  return bests;
}

export function normalizeBulletinRecord(
  uid: string,
  raw: Record<string, unknown>,
  fallbackAt: string,
): BulletinRecord {
  const name =
    typeof raw.name === "string" && raw.name.trim() ? raw.name.trim().slice(0, 24) : "SPELARE";
  return {
    uid,
    name,
    roundRatings: clampRoundRatings(raw.roundRatings),
    bests: parseBestsMap(raw.bests),
    updatedAt: typeof raw.updatedAt === "string" ? raw.updatedAt : fallbackAt,
  };
}

export function bulletinToEntry(record: BulletinRecord): LeaderboardEntry {
  return {
    uid: record.uid,
    name: record.name,
    rating: playerRating(record.roundRatings),
    bests: record.bests,
  };
}

export function bulletinRows(
  records: readonly BulletinRecord[],
  limit = 8,
): LeaderboardRow[] {
  return leaderboardRows(records.map(bulletinToEntry), limit);
}

/** Merge server rows with a local profile entry (local wins on same uid). */
export function mergeBulletinEntries(
  remote: readonly LeaderboardEntry[],
  local: LeaderboardEntry | null,
): LeaderboardEntry[] {
  if (!local) return sortLeaderboard(remote);
  const without = remote.filter((row) => row.uid !== local.uid);
  return sortLeaderboard([...without, local]);
}

export function localBulletinEntry(
  profile: { profileId: string; name: string; bests?: ProfileBests },
  roundRatings: number[] = [],
): LeaderboardEntry {
  return entryFromProfile(profile, roundRatings);
}
