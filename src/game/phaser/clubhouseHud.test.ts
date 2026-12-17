import { describe, expect, test } from "vitest";
import { clubHotspots } from "@/content/clubhouse-floor";
import {
  clubhouseActionButtons,
  paintClubHotspot,
  paintClubhouseRoom,
} from "@/game/phaser/clubhouseHud";
import { hitHudButton } from "@/game/phaser/hudButtons";
import type { PixelGfx } from "@/game/phaser/pixelUi";

function fakeGfx(): PixelGfx & { rects: number } {
  const g = {
    rects: 0,
    fillStyle() {},
    fillRect() {
      g.rects += 1;
    },
  };
  return g;
}

describe("clubhouseHud", () => {
  test("action buttons: GÅ utan hotspot, ANSLAG vid tavla, STÄNG när öppen", () => {
    const idle = clubhouseActionButtons({
      atHotspot: false,
      boardOpen: false,
      hotspotLabel: null,
    });
    expect(idle[0]?.id).toBe("club:space");
    expect(idle[0]?.label).toBe("GÅ");
    expect(idle[0]?.enabled).toBe(false);
    // Disabled SPACE is not hittable; LÄMNA still is.
    expect(hitHudButton(idle, 10, 276)).toBeNull();
    expect(hitHudButton(idle, 160, 276)).toBe("club:leave");

    const atBoard = clubhouseActionButtons({
      atHotspot: true,
      boardOpen: false,
      hotspotLabel: "ANSLAG",
    });
    expect(atBoard[0]?.label).toBe("ANSLAG");
    expect(atBoard[0]?.enabled).toBe(true);

    const open = clubhouseActionButtons({
      atHotspot: true,
      boardOpen: true,
      hotspotLabel: "ANSLAG",
    });
    expect(open[0]?.label).toBe("STÄNG");
    expect(open[2]?.label).toBe("STÄNG TAVLA");
  });

  test("paint room + hotspots ritar pixlar", () => {
    const g = fakeGfx();
    paintClubhouseRoom(g, 512, 288);
    expect(g.rects).toBeGreaterThan(10);
    for (const spot of clubHotspots()) {
      const before = g.rects;
      paintClubHotspot(g, spot);
      expect(g.rects).toBeGreaterThan(before);
    }
  });
});
