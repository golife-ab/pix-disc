import { describe, expect, test } from "vitest";
import {
  PANEL_FILL,
  PANEL_LIP,
  PANEL_NAVY,
  PANEL_SKY,
  paintPixelButton,
  paintPixelPanel,
  type PixelHud,
} from "@/game/phaser/pixelPanel";
import { UI } from "@/game/phaser/pixelUi";

function record(): { hud: PixelHud; at: (x: number, y: number) => number | undefined } {
  let color = 0;
  const pixels = new Map<string, number>();
  const hud: PixelHud = {
    fillStyle(next: number) {
      color = next;
    },
    fillRect(x: number, y: number, w: number, h: number) {
      for (let py = y; py < y + h; py += 1) {
        for (let px = x; px < x + w; px += 1) {
          pixels.set(`${String(px)},${String(py)}`, color);
        }
      }
    },
  };
  return {
    hud,
    at(x: number, y: number) {
      return pixels.get(`${String(x)},${String(y)}`);
    },
  };
}

describe("paintPixelPanel", () => {
  test("hoppar över rutor som är för små", () => {
    const { hud, at } = record();
    paintPixelPanel(hud, 0, 0, 4, 4);
    expect(at(0, 0)).toBeUndefined();
  });

  test("ritar FireRed-ram: ink, navy, sky, cream", () => {
    const { hud, at } = record();
    paintPixelPanel(hud, 10, 20, 24, 16);
    expect(at(10, 20)).toBe(PANEL_LIP);
    expect(at(11, 21)).toBe(PANEL_NAVY);
    expect(at(12, 22)).toBe(PANEL_SKY);
    expect(at(13, 23)).toBe(PANEL_FILL);
    expect(at(12, 22)).not.toBe(UI.well);
  });
});

describe("paintPixelButton", () => {
  test("aktiv knapp får guldram på pergament", () => {
    const { hud, at } = record();
    paintPixelButton(hud, 0, 0, 12, 8, true);
    expect(at(1, 0)).toBe(UI.gold);
    expect(at(2, 2)).toBe(UI.paper);
  });
});
