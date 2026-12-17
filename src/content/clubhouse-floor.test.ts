import { describe, expect, test } from "vitest";
import {
  CLUB_REACH_PX,
  CLUB_SPAWN,
  CLUB_WORLD,
  clubHotspots,
  hotspotCenter,
  nearestHotspot,
} from "@/content/clubhouse-floor";

describe("clubhouse-floor", () => {
  test("värld och spawn passar 512×288-skärmen", () => {
    expect(CLUB_WORLD).toEqual({ w: 512, h: 288 });
    expect(CLUB_SPAWN.x).toBeGreaterThan(0);
    expect(CLUB_SPAWN.x).toBeLessThan(CLUB_WORLD.w);
    expect(CLUB_SPAWN.y).toBeGreaterThan(80);
    expect(CLUB_SPAWN.y).toBeLessThan(CLUB_WORLD.h);
  });

  test("hotspots: anslag, butiksdörr, redo-yta", () => {
    const spots = clubHotspots();
    expect(spots.map((s) => s.id)).toEqual(["board", "shopDoor", "ready"]);
    for (const spot of spots) {
      expect(spot.w).toBeGreaterThan(0);
      expect(spot.h).toBeGreaterThan(0);
      expect(spot.x + spot.w).toBeLessThanOrEqual(CLUB_WORLD.w);
      expect(spot.y + spot.h).toBeLessThanOrEqual(CLUB_WORLD.h);
    }
  });

  test("nearestHotspot kräver räckvidd", () => {
    const board = clubHotspots().find((s) => s.id === "board")!;
    const c = hotspotCenter(board);
    expect(nearestHotspot(c.x, c.y)?.id).toBe("board");
    expect(nearestHotspot(c.x, c.y + CLUB_REACH_PX + 8)).toBeNull();
    expect(nearestHotspot(CLUB_SPAWN.x, CLUB_SPAWN.y)).toBeNull();
  });
});
