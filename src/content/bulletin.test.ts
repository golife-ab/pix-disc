import { describe, expect, test } from "vitest";
import {
  bulletinRows,
  clampRoundRatings,
  localBulletinEntry,
  mergeBulletinEntries,
  normalizeBulletinRecord,
} from "@/content/bulletin";

describe("bulletin", () => {
  test("clampRoundRatings klämmer 600–1100", () => {
    expect(clampRoundRatings([500, 900, 1200, "x", 916])).toEqual([600, 900, 1100, 916]);
  });

  test("normalize + rows", () => {
    const record = normalizeBulletinRecord(
      "u1",
      {
        name: "Kim",
        roundRatings: [900, 916, 884],
        bests: {
          "jarva-front9": { total: 27, toPar: 0, finishedAt: "2026-12-17T10:00:00.000Z" },
        },
      },
      "now",
    );
    expect(bulletinRows([record])).toEqual([
      {
        rank: 1,
        name: "Kim",
        ratingLabel: "900",
        bestLabel: "JÄRVA 27 (E)",
      },
    ]);
  });

  test("merge behåller lokal rad på samma uid", () => {
    const local = localBulletinEntry({ profileId: "u1", name: "Du" }, [900, 900, 900]);
    const remote = [
      {
        uid: "u1",
        name: "Gammalt",
        rating: { status: "unranked" as const },
        bests: {},
      },
      {
        uid: "u2",
        name: "Bo",
        rating: { status: "rated" as const, rating: 880 },
        bests: {},
      },
    ];
    const merged = mergeBulletinEntries(remote, local);
    expect(merged[0]?.uid).toBe("u1");
    expect(merged[0]?.name).toBe("Du");
    expect(merged[0]?.rating).toEqual({ status: "rated", rating: 900 });
  });
});
