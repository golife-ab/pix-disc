import { describe, expect, test } from "vitest";
import { starterBagState } from "@/game/sim/bag";
import { throwHudRows } from "@/game/phaser/throwHud";
import {
  UI,
  VIEW_W,
  courseSwitcherY,
  cursorPixels,
  drawBagPanel,
  drawKlirrChip,
  drawLieMarker,
  drawNameplate,
  drawThrowFill,
  drawToast,
  drawWindow,
  hexColor,
  holeInfoLine,
  klirrChipLabel,
  klirrChipY,
  scorePlateRows,
  scorePlateSize,
  windowNineSlicePixels,
} from "@/game/phaser/pixelUi";
import { courseButtons } from "@/game/phaser/hudButtons";

type Rect = { color: number; x: number; y: number; w: number; h: number };

function mockGfx() {
  const rects: Rect[] = [];
  let color = 0;
  const gfx = {
    fillStyle: (next: number) => {
      color = next;
    },
    fillRect: (x: number, y: number, w: number, h: number) => {
      rects.push({ color, x, y, w, h });
    },
  };
  return { gfx, rects };
}

describe("pixel-UI", () => {
  test("hexColor läser palett", () => {
    expect(hexColor("#c43028")).toBe(UI.rust);
    expect(hexColor("f7eed4")).toBe(UI.cream);
  });

  test("drawWindow är ink/navy/sky/cream med skugga", () => {
    const { gfx, rects } = mockGfx();
    drawWindow(gfx, 10, 20, 40, 30);
    expect(rects[0]).toEqual({ color: UI.shadow, x: 12, y: 22, w: 40, h: 30 });
    expect(rects[1]).toEqual({ color: UI.ink, x: 10, y: 20, w: 40, h: 30 });
    expect(rects[2]).toEqual({ color: UI.navy, x: 11, y: 21, w: 38, h: 28 });
    expect(rects[3]).toEqual({ color: UI.sky, x: 12, y: 22, w: 36, h: 26 });
    expect(rects[4]).toEqual({ color: UI.cream, x: 13, y: 23, w: 34, h: 24 });
  });

  test("scorePlate rymmer svenska namn och hålinfo", () => {
    expect(holeInfoLine({ number: 1, par: 3, lengthM: 107 })).toBe("H1  PAR3  107M");
    const multi = {
      hole: holeInfoLine({ number: 1, par: 3, lengthM: 107 }),
      strokes: "SLAG 0",
      active: "SPELARE",
      turn: "TUR GÄST",
      round: "12 (+3)",
      disc: "FAIRWAY",
    };
    const rows = scorePlateRows(multi);
    expect(rows.map((row) => row.text)).toEqual([
      "H1  PAR3  107M",
      "SLAG 0  FAIRWAY",
      "TUR GÄST",
      "12 (+3)",
    ]);
    expect(scorePlateSize(multi).h).toBe(10 + 4 * 11);
  });

  test("scorePlate döljer TUR-eko i solo", () => {
    const rows = scorePlateRows({
      hole: "H1  PAR3  70M",
      strokes: "SLAG 0",
      active: "SPELARE",
      turn: "TUR SPELARE",
      round: null,
      disc: null,
    });
    expect(rows.map((row) => row.text)).toEqual(["H1  PAR3  70M", "SLAG 0", "SPELARE"]);
    expect(rows.some((row) => row.text.startsWith("TUR "))).toBe(false);
  });

  test("Klirr-chip syns under scoreplåt utan att kursknappar klipper", () => {
    const score = {
      hole: "H1  PAR3  70M",
      strokes: "SLAG 0",
      active: "SPELARE",
      turn: null,
      round: null,
      disc: "FAIRWAY",
    };
    expect(klirrChipLabel(60)).toBe("60 KLIRR");
    expect(klirrChipLabel(-3.7)).toBe("0 KLIRR");
    const chipY = klirrChipY(score);
    expect(chipY).toBe(4 + scorePlateSize(score).h + 2);
    const switchY = courseSwitcherY(score);
    expect(switchY).toBe(chipY + 16 + 2);
    const buttons = courseButtons("practice", switchY);
    expect(buttons.every((btn) => btn.y === switchY)).toBe(true);
    expect(switchY).toBeGreaterThan(chipY + 15);

    const { gfx, rects } = mockGfx();
    drawKlirrChip(gfx, 60, score);
    expect(rects.some((rect) => rect.color === UI.gold && rect.y === chipY + 5)).toBe(true);
    expect(rects.some((rect) => rect.color === UI.cream && rect.y === chipY + 3)).toBe(true);
  });

  test("nameplate ritar ink-platta ovanför sprite", () => {
    const { gfx, rects } = mockGfx();
    drawNameplate(gfx, "Anton", 40, 80);
    expect(rects.some((rect) => rect.color === UI.ink && rect.h === 11)).toBe(true);
    expect(rects.some((rect) => rect.color === UI.cream)).toBe(true);
  });

  test("hårdhetsmätare fyller innermått", () => {
    const { gfx, rects } = mockGfx();
    const row = throwHudRows({
      mode: "power",
      aimDegrees: 0,
      hyzer: 0,
      nose: 0,
      power: 50,
    }).find((item) => item.kind === "power")!;
    drawThrowFill(gfx, 0, 0, 82, 7, row);
    const fill = rects.find((rect) => rect.color === UI.meterHot);
    expect(fill?.w).toBe(40);
    expect(fill?.x).toBe(1);
  });

  test("väska ritar pergamentruta", () => {
    const { gfx, rects } = mockGfx();
    drawBagPanel(gfx, starterBagState(2));
    expect(rects.some((rect) => rect.color === UI.cream && rect.w === 154)).toBe(true);
    expect(rects.some((rect) => rect.color === UI.ink && rect.w === 160)).toBe(true);
  });

  test("9-slice har ink-kant och cream-mitt", () => {
    const pixels = windowNineSlicePixels();
    expect(pixels[0]).toBe(UI.ink);
    expect(pixels[8 * 16 + 8]).toBe(UI.cream);
    expect(pixels[1 * 16 + 1]).toBe(UI.navy);
    expect(pixels[2 * 16 + 2]).toBe(UI.sky);
  });

  test("markör har rust-pixlar", () => {
    const pixels = cursorPixels();
    expect(pixels.some((px) => px === UI.rust)).toBe(true);
    expect(pixels.filter((px) => px === 0).length).toBeGreaterThan(10);
  });

  test("liggmarkering ritar guldmini och LÄGE på ink-platta ovanför sprite", () => {
    const { gfx, rects } = mockGfx();
    drawLieMarker(gfx, 40, 80);
    expect(rects.some((rect) => rect.color === UI.gold && rect.x === 38)).toBe(true);
    const plate = rects.find((rect) => rect.color === UI.ink && rect.w === 28 && rect.h === 11);
    expect(plate).toEqual({ color: UI.ink, x: 26, y: 56, w: 28, h: 11 });
    expect(rects.some((rect) => rect.color === UI.cream && rect.y === 58)).toBe(true);
    expect(rects.some((rect) => rect.color === UI.navy && rect.y === 57)).toBe(true);
  });

  test("liggmarkering döljer LÄGE när spelaren står vid läget", () => {
    const { gfx, rects } = mockGfx();
    drawLieMarker(gfx, 40, 80, { atLie: true });
    expect(rects.some((rect) => rect.color === UI.gold)).toBe(true);
    expect(rects.some((rect) => rect.color === UI.cream)).toBe(false);
    expect(rects.some((rect) => rect.color === UI.ink && rect.h === 11)).toBe(false);
  });

  test("toast sitter uppe till höger, inte mitt i vyn", () => {
    const { gfx, rects } = mockGfx();
    drawToast(gfx, "HALET KLART  2 SLAG");
    const frame = rects.find((rect) => rect.color === UI.ink);
    expect(frame).toBeDefined();
    expect(frame!.y).toBe(4);
    expect(frame!.x).toBeGreaterThan(VIEW_W / 2);
    expect(frame!.x + frame!.w).toBe(VIEW_W - 4);
  });
});
