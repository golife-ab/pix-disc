import { describe, expect, test } from "vitest";
import { listBulletin, publishBulletin } from "@/server/bulletin/service";
import { memoryBulletinStore } from "@/server/bulletin/store";

describe("bulletin service", () => {
  test("utan store: tom stub", async () => {
    const result = await listBulletin(null);
    expect(result).toEqual({ ok: true, rows: [], stub: true });
  });

  test("publish + list", async () => {
    const store = memoryBulletinStore();
    const published = await publishBulletin(
      store,
      "u1",
      {
        name: "Ada",
        roundRatings: [900, 916, 884],
        bests: {
          "jarva-front9": { total: 27, toPar: 0, finishedAt: "2026-12-17T10:00:00.000Z" },
        },
      },
      "2026-12-17T22:00:00.000Z",
    );
    expect(published.ok).toBe(true);
    if (!published.ok) return;
    expect(published.row.ratingLabel).toBe("900");

    const listed = await listBulletin(store, 8);
    expect(listed.stub).toBe(false);
    expect(listed.rows).toHaveLength(1);
    expect(listed.rows[0]?.name).toBe("Ada");
  });

  test("publish kräver namn", async () => {
    const store = memoryBulletinStore();
    const bad = await publishBulletin(store, "u1", { roundRatings: [] }, "t");
    expect(bad).toMatchObject({ ok: false, error: "bad_name" });
  });
});
