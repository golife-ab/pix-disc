import { describe, expect, test } from "vitest";
import { bagDiscs, SHOP_DISCS } from "@/content/discs";
import { starterBagState } from "@/game/sim/bag";
import { throwHudRows } from "@/game/phaser/throwHud";
import {
  UI,
  VIEW_W,
  courseSwitcherY,
  cursorPixels,
  drawBagPanel,
  bagSlotRect,
  hitBagSlot,
  drawLieMarker,
  drawNameplate,
  nameplateLabel,
  drawScorePlate,
  drawThrowFill,
  drawToast,
  drawWindow,
  hexColor,
  holeInfoLine,
  klirrChipLabel,
  prefersOnScreenDpad,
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
      klirr: 60,
    };
    const rows = scorePlateRows(multi);
    expect(rows.map((row) => row.text)).toEqual([
      "H1  PAR3  107M",
      "SLAG 0  FAIRWAY",
      "TUR GÄST",
      "12 (+3)",
      "60 KLIRR",
    ]);
    expect(rows.at(-1)?.color).toBe(UI.gold);
    expect(scorePlateSize(multi).h).toBe(10 + 5 * 11);
  });

  test("scorePlate döljer TUR/SPELARE i solo", () => {
    const rows = scorePlateRows({
      hole: "H1  PAR3  70M",
      strokes: "SLAG 0",
      active: "SPELARE",
      turn: null,
      round: null,
      disc: null,
      klirr: 50,
    });
    expect(rows.map((row) => row.text)).toEqual(["H1  PAR3  70M", "SLAG 0", "50 KLIRR"]);
    expect(rows.some((row) => row.text.includes("SPELARE") || row.text.startsWith("TUR "))).toBe(
      false,
    );
  });

  test("scorePlate döljer TUR-prefix när tur = aktiv", () => {
    const rows = scorePlateRows({
      hole: "H1  PAR3  70M",
      strokes: "SLAG 0",
      active: "SPELARE",
      turn: "TUR SPELARE",
      round: null,
      disc: "FAIRWAY",
      klirr: 60,
    });
    expect(rows.map((row) => row.text)).toEqual([
      "H1  PAR3  70M",
      "SLAG 0  FAIRWAY",
      "SPELARE",
      "60 KLIRR",
    ]);
    expect(rows.some((row) => row.text.startsWith("TUR "))).toBe(false);
  });

  test("scorePlate kompakterar Spelare-XXXX som världsplåtar", () => {
    const echo = scorePlateRows({
      hole: "H1  PAR3  70M",
      strokes: "SLAG 1",
      active: "Spelare-JXI2",
      turn: "TUR Spelare-JXI2",
      round: null,
      disc: null,
      klirr: 50,
    });
    expect(echo.map((row) => row.text)).toEqual(["H1  PAR3  70M", "SLAG 1", "S-JXI2", "50 KLIRR"]);

    const away = scorePlateRows({
      hole: "H1  PAR3  70M",
      strokes: "SLAG 1",
      active: "Spelare-JXI2",
      turn: "TUR Spelare-ABCD",
      round: null,
      disc: null,
      klirr: 50,
    });
    expect(away.map((row) => row.text)).toContain("TUR S-ABCD");
    expect(away.some((row) => row.text.includes("SPELARE-"))).toBe(false);
  });

  test("Klirr i scoreplåt — kursknappar under utan klipp", () => {
    const score = {
      hole: "H1  PAR3  70M",
      strokes: "SLAG 0",
      active: "SPELARE",
      turn: null,
      round: null,
      disc: "FAIRWAY",
      klirr: 60,
    };
    expect(klirrChipLabel(60)).toBe("60 KLIRR");
    expect(klirrChipLabel(-3.7)).toBe("0 KLIRR");
    const rows = scorePlateRows(score);
    expect(rows.at(-1)).toEqual({ text: "60 KLIRR", color: UI.gold });
    const switchY = courseSwitcherY(score);
    expect(switchY).toBe(4 + scorePlateSize(score).h + 2);
    const buttons = courseButtons("practice", switchY);
    expect(buttons.every((btn) => btn.y === switchY)).toBe(true);
    expect(switchY).toBeGreaterThan(4 + 20);

    const { gfx, rects } = mockGfx();
    drawScorePlate(gfx, score);
    const goldText = rects.filter((rect) => rect.color === UI.gold);
    expect(goldText.length).toBeGreaterThan(0);
    expect(goldText.every((rect) => rect.y < switchY)).toBe(true);
  });

  test("nameplate ritar ink-platta ovanför sprite", () => {
    const { gfx, rects } = mockGfx();
    drawNameplate(gfx, "Anton", 40, 80, { you: true });
    expect(rects.some((rect) => rect.color === UI.ink && rect.h === 13)).toBe(true);
    expect(rects.some((rect) => rect.color === UI.sky && rect.h === 1)).toBe(true);
    expect(rects.some((rect) => rect.color === UI.cream)).toBe(true);
  });

  test("nameplate behåller Spelare-XXXX-suffix och skiljer DU", () => {
    expect(nameplateLabel("Spelare-JXI2")).toBe("S-JXI2");
    expect(nameplateLabel("Spelare-ABCD")).toBe("S-ABCD");
    expect(nameplateLabel("Anton")).toBe("ANTON");
    const { gfx, rects } = mockGfx();
    drawNameplate(gfx, "Spelare-JXI2", 40, 80, { you: false });
    expect(rects.some((rect) => rect.color === UI.navy && rect.h === 1)).toBe(true);
  });

  test("d-pad bara på coarse pointer (touch), inte desktop-mus", () => {
    expect(prefersOnScreenDpad({ matches: true })).toBe(true);
    expect(prefersOnScreenDpad({ matches: false })).toBe(false);
    expect(prefersOnScreenDpad(null)).toBe(false);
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

  test("alla sju discar ryms över meddelanderaden och har egna klickytor", () => {
    const { gfx, rects } = mockGfx();
    const discs = bagDiscs(SHOP_DISCS.map((disc) => disc.id));
    drawBagPanel(gfx, starterBagState(6, discs), 10);
    expect(Math.max(...rects.map((r) => r.y + r.h))).toBeLessThanOrEqual(242);
    for (let i = 0; i < discs.length; i++) {
      const { x, y, w, h } = bagSlotRect(i, discs.length);
      expect(hitBagSlot(x + w / 2, y + h / 2, discs.length)).toBe(i);
      expect(hitBagSlot(x, y + h, discs.length)).toBeNull();
    }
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
