import { describe, expect, test } from "vitest";
import { PRACTICE } from "@/content/courses/practice";
import { practiceCourse } from "@/content/courses/practice";
import {
  BASKET_H,
  BASKET_W,
  SHADOW_H,
  SHADOW_W,
  TILE,
  TREE_H,
  TREE_VARIANT_COUNT,
  TREE_W,
  WORLD,
  basketRows,
  paintBasket,
  paintCourseTerrain,
  paintGrass,
  paintObStakes,
  paintShadow,
  paintTeePad,
  paintTree,
  paintWaterPond,
  treeRows,
} from "@/game/phaser/worldArt";

const MUDDY = new Set(["#2f8a3c", "#27783a", "#2c6b33", "#3c9a48", "#2a6f9a", "#8a6b3a"]);

type PixelMap = Map<string, string>;

function capture(
  width: number,
  height: number,
  paint: (ctx: CanvasRenderingContext2D) => void,
): PixelMap {
  const pixels: PixelMap = new Map();
  let fillStyle = "";
  const ctx = {
    canvas: { width, height },
    clearRect(x: number, y: number, w: number, h: number) {
      for (let py = y; py < y + h; py += 1) {
        for (let px = x; px < x + w; px += 1) {
          pixels.delete(`${String(px)},${String(py)}`);
        }
      }
    },
    set fillStyle(value: string) {
      fillStyle = value;
    },
    get fillStyle() {
      return fillStyle;
    },
    fillRect(x: number, y: number, w: number, h: number) {
      for (let py = y; py < y + h; py += 1) {
        for (let px = x; px < x + w; px += 1) {
          if (px < 0 || py < 0 || px >= width || py >= height) continue;
          pixels.set(`${String(px)},${String(py)}`, fillStyle);
        }
      }
    },
  };
  paint(ctx as unknown as CanvasRenderingContext2D);
  return pixels;
}

function colorsOf(pixels: PixelMap): Set<string> {
  return new Set(pixels.values());
}

function countColor(pixels: PixelMap, color: string): number {
  let n = 0;
  for (const value of pixels.values()) {
    if (value === color) n += 1;
  }
  return n;
}

describe("världssprites", () => {
  test("träd är 16×24 med outline och tre gröna", () => {
    expect(TREE_VARIANT_COUNT).toBe(2);
    for (let variant = 0; variant < TREE_VARIANT_COUNT; variant += 1) {
      const rows = treeRows(variant);
      expect(rows).toHaveLength(TREE_H);
      for (const row of rows) expect(row).toHaveLength(TREE_W);
      expect(rows.some((row) => row.includes("o"))).toBe(true);
      expect(rows.some((row) => row.includes("l"))).toBe(true);
      expect(rows.some((row) => row.includes("d"))).toBe(true);
      expect(rows.some((row) => row.includes("t"))).toBe(true);
    }
    expect(treeRows(0).join("\n")).not.toBe(treeRows(1).join("\n"));
  });

  test("korg har rött band, kedjor och stolpe", () => {
    const rows = basketRows();
    expect(rows).toHaveLength(BASKET_H);
    expect(rows.some((row) => row.includes("r"))).toBe(true);
    expect(rows.some((row) => row.includes("c"))).toBe(true);
    expect(rows.some((row) => row.includes("k"))).toBe(true);
  });

  test("paintTree och paintBasket ritar krispa palettfärger, inte lera", () => {
    const tree = capture(TREE_W, TREE_H, (ctx) => paintTree(ctx, 0));
    const basket = capture(BASKET_W, BASKET_H, paintBasket);
    const treeColors = colorsOf(tree);
    const basketColors = colorsOf(basket);
    for (const muddy of MUDDY) {
      expect(treeColors.has(muddy)).toBe(false);
      expect(basketColors.has(muddy)).toBe(false);
    }
    expect(treeColors.has("#163820")).toBe(true);
    expect(treeColors.has("#6ed45c")).toBe(true);
    expect(basketColors.has("#d42828")).toBe(true);
    expect(countColor(tree, "#163820")).toBeGreaterThan(20);
  });

  test("skugga är tvåtonad oval 10×5", () => {
    const pixels = capture(SHADOW_W, SHADOW_H, paintShadow);
    const colors = colorsOf(pixels);
    expect(colors.has("#1a2818")).toBe(true);
    expect(colors.has("#0c1810")).toBe(true);
    expect(pixels.size).toBeGreaterThan(20);
  });
});

describe("fält-tiles", () => {
  test("gräs är mint med tufts, inte mörk skog", () => {
    const pixels = capture(32, 32, (ctx) => paintGrass(ctx, 32, 32));
    const colors = colorsOf(pixels);
    expect(colors.has(WORLD.grassA)).toBe(true);
    expect(colors.has(WORLD.grassB)).toBe(true);
    expect(colors.has(WORLD.grassTuft)).toBe(true);
    expect(colors.has(WORLD.grassShade)).toBe(true);
    for (const muddy of MUDDY) expect(colors.has(muddy)).toBe(false);
    expect(countColor(pixels, WORLD.grassTuft)).toBeGreaterThan(0);
    expect(countColor(pixels, WORLD.grassTuft)).toBeLessThan(32);
  });

  test("tilevarianter skiljer tuft-lägen", () => {
    const pixels = capture(32, 16, (ctx) => paintGrass(ctx, 32, 16));
    expect(pixels.get("3,4")).toBe(WORLD.grassTuft);
    expect(pixels.get("16,4")).not.toBe(WORLD.grassTuft);
  });

  test("tee har sandkant, vatten har bank och rundade hörn", () => {
    const tee = capture(40, 24, (ctx) => paintTeePad(ctx, 20, 12));
    expect(colorsOf(tee).has(WORLD.tee)).toBe(true);
    expect(colorsOf(tee).has(WORLD.teeEdge)).toBe(true);

    const pond = capture(50, 34, (ctx) => paintWaterPond(ctx, 6, 6, 32, 20));
    const pondColors = colorsOf(pond);
    expect(pondColors.has(WORLD.water)).toBe(true);
    expect(pondColors.has(WORLD.bank)).toBe(true);
    expect(pondColors.has(WORLD.bankEdge)).toBe(true);
    expect(pondColors.has(WORLD.waterHi)).toBe(true);
    expect(pond.get("6,6")).not.toBe(WORLD.water);
    expect(pond.get("22,16")).toBe(WORLD.water);
  });

  test("OB-pinnar är cream med mörk kontur", () => {
    const pixels = capture(12, 40, (ctx) => paintObStakes(ctx, 2, 0, 36));
    const colors = colorsOf(pixels);
    expect(colors.has(WORLD.ob)).toBe(true);
    expect(colors.has(WORLD.obEdge)).toBe(true);
  });

  test("övningshålet ritar fairwaykant, damm och OB", () => {
    const { w, h } = PRACTICE.world;
    const pixels = capture(w, h, (ctx) => paintCourseTerrain(ctx, practiceCourse().holes, w, h));
    const colors = colorsOf(pixels);
    expect(colors.has(WORLD.fairwayA)).toBe(true);
    expect(colors.has(WORLD.fairwayB)).toBe(false);
    expect(colors.has(WORLD.fairwayEdge)).toBe(true);
    expect(colors.has(WORLD.water)).toBe(true);
    expect(colors.has(WORLD.bankEdge)).toBe(true);
    expect(colors.has(WORLD.ob)).toBe(true);
    expect(colors.has(WORLD.tee)).toBe(true);
    expect(pixels.get(`${String(PRACTICE.tee.x)},${String(PRACTICE.tee.y)}`)).toBe(WORLD.tee);
    expect(pixels.get(`${String(PRACTICE.water.x + 20)},${String(PRACTICE.water.y + 20)}`)).toBe(
      WORLD.water,
    );
    expect(countColor(pixels, WORLD.grassTuft) + countColor(pixels, WORLD.grassTuftMid)).toBeGreaterThan(
      40,
    );
    expect(TILE).toBe(16);
  });

  test("dogleg-fairway ritar gräs längs böjen, inte bara tee→korg", () => {
    const hole = {
      number: 1,
      name: "TEST",
      par: 3,
      lengthM: 50,
      tee: { x: 40, y: 80 },
      basket: { x: 200, y: 80 },
      fairway: [{ x: 120, y: 140 }],
      trees: [],
      obX: null,
      water: [],
      pathToNext: [],
      notes: "",
    };
    const pixels = capture(240, 180, (ctx) => paintCourseTerrain(ctx, [hole], 240, 180));
    expect(pixels.get("120,140")).toBe(WORLD.fairwayA);
    expect(pixels.get("120,40")).not.toBe(WORLD.fairwayA);
  });
});
