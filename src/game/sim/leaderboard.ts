import {
  BEST_COURSE_IDS,
  type BestCourseId,
  type Profile,
  type ProfileBests,
} from "@/profile/profile";
import { playerRating, type PlayerRating } from "@/game/sim/rating";

export type LeaderboardEntry = {
  uid: string;
  name: string;
  rating: PlayerRating;
  bests: ProfileBests;
};

export type LeaderboardRow = {
  rank: number;
  name: string;
  ratingLabel: string;
  bestLabel: string;
};

const COURSE_SHORT: Record<BestCourseId, string> = {
  practice: "ÖVN",
  "jarva-front9": "F9",
  skogsbana: "SKOG",
  "jarva-back18": "10-27",
};

/** Prefer Front9, then skog / back18, then practice. */
export function primaryBestCourse(bests: ProfileBests): BestCourseId | null {
  const prefer: BestCourseId[] = [
    "jarva-front9",
    "skogsbana",
    "jarva-back18",
    "practice",
  ];
  for (const id of prefer) {
    if (bests[id]) return id;
  }
  for (const id of BEST_COURSE_IDS) {
    if (bests[id]) return id;
  }
  return null;
}

export function formatRatingLabel(rating: PlayerRating): string {
  if (rating.status === "unranked") return "ORANKAD";
  return String(rating.rating);
}

export function formatBestLabel(bests: ProfileBests): string {
  const courseId = primaryBestCourse(bests);
  if (!courseId) return "—";
  const best = bests[courseId];
  if (!best) return "—";
  const short = COURSE_SHORT[courseId];
  const toPar = best.toPar === 0 ? "E" : best.toPar > 0 ? `+${best.toPar}` : String(best.toPar);
  return `${short} ${best.total} (${toPar})`;
}

/**
 * Rated players first (higher rating wins), then unranked.
 * Tie-break: better primary best total, then name.
 */
export function sortLeaderboard(entries: readonly LeaderboardEntry[]): LeaderboardEntry[] {
  return [...entries].sort((a, b) => {
    const aRated = a.rating.status === "rated" ? a.rating.rating : -1;
    const bRated = b.rating.status === "rated" ? b.rating.rating : -1;
    if (aRated !== bRated) return bRated - aRated;

    const aCourse = primaryBestCourse(a.bests);
    const bCourse = primaryBestCourse(b.bests);
    const aTotal = aCourse ? (a.bests[aCourse]?.total ?? Infinity) : Infinity;
    const bTotal = bCourse ? (b.bests[bCourse]?.total ?? Infinity) : Infinity;
    if (aTotal !== bTotal) return aTotal - bTotal;

    return a.name.localeCompare(b.name, "sv");
  });
}

export function leaderboardRows(
  entries: readonly LeaderboardEntry[],
  limit = 8,
): LeaderboardRow[] {
  return sortLeaderboard(entries)
    .slice(0, limit)
    .map((entry, index) => ({
      rank: index + 1,
      name: entry.name.trim() || "SPELARE",
      ratingLabel: formatRatingLabel(entry.rating),
      bestLabel: formatBestLabel(entry.bests),
    }));
}

/** Local board seed from the signed-in profile (batch 1 — no server board yet). */
export function entryFromProfile(
  profile: Pick<Profile, "profileId" | "name" | "bests">,
  recentRoundRatings: number[] = [],
): LeaderboardEntry {
  return {
    uid: profile.profileId,
    name: profile.name,
    rating: playerRating(recentRoundRatings),
    bests: profile.bests ?? {},
  };
}
