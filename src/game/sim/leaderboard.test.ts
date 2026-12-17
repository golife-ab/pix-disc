import { describe, expect, test } from "vitest";
import {
  entryFromProfile,
  formatBestLabel,
  formatRatingLabel,
  leaderboardRows,
  primaryBestCourse,
  sortLeaderboard,
  type LeaderboardEntry,
} from "@/game/sim/leaderboard";

function entry(
  partial: Partial<LeaderboardEntry> & Pick<LeaderboardEntry, "uid" | "name">,
): LeaderboardEntry {
  return {
    rating: { status: "unranked" },
    bests: {},
    ...partial,
  };
}

describe("leaderboard", () => {
  test("ORANKAD under tre rundor, annars snitt", () => {
    expect(formatRatingLabel({ status: "unranked" })).toBe("ORANKAD");
    expect(formatRatingLabel({ status: "rated", rating: 916 })).toBe("916");
    expect(entryFromProfile({ profileId: "a", name: "Kim" }).rating).toEqual({
      status: "unranked",
    });
    expect(
      entryFromProfile({ profileId: "a", name: "Kim" }, [900, 916, 884]).rating,
    ).toEqual({ status: "rated", rating: 900 });
  });

  test("bästa runda: Järva före övning", () => {
    expect(primaryBestCourse({})).toBeNull();
    expect(
      primaryBestCourse({
        practice: { total: 18, toPar: -3, finishedAt: "2026-01-01T00:00:00.000Z" },
      }),
    ).toBe("practice");
    expect(
      formatBestLabel({
        practice: { total: 18, toPar: -3, finishedAt: "2026-01-01T00:00:00.000Z" },
        "jarva-front9": { total: 30, toPar: 3, finishedAt: "2026-01-02T00:00:00.000Z" },
      }),
    ).toBe("JÄRVA 30 (+3)");
    expect(
      formatBestLabel({
        practice: { total: 16, toPar: 0, finishedAt: "2026-01-01T00:00:00.000Z" },
      }),
    ).toBe("ÖVN 16 (E)");
  });

  test("sorterar rating först, sedan lägre slag", () => {
    const rows = sortLeaderboard([
      entry({
        uid: "u1",
        name: "Bo",
        rating: { status: "rated", rating: 884 },
        bests: { "jarva-front9": { total: 28, toPar: 1, finishedAt: "a" } },
      }),
      entry({
        uid: "u2",
        name: "Ada",
        rating: { status: "rated", rating: 916 },
        bests: { "jarva-front9": { total: 32, toPar: 5, finishedAt: "b" } },
      }),
      entry({
        uid: "u3",
        name: "Zoe",
        bests: { practice: { total: 12, toPar: -9, finishedAt: "c" } },
      }),
    ]);
    expect(rows.map((r) => r.uid)).toEqual(["u2", "u1", "u3"]);
  });

  test("leaderboardRows ger rank + etiketter", () => {
    const rows = leaderboardRows([
      entry({
        uid: "u1",
        name: "Kim",
        rating: { status: "rated", rating: 900 },
        bests: { "jarva-front9": { total: 27, toPar: 0, finishedAt: "a" } },
      }),
    ]);
    expect(rows).toEqual([
      {
        rank: 1,
        name: "Kim",
        ratingLabel: "900",
        bestLabel: "JÄRVA 27 (E)",
      },
    ]);
  });
});
