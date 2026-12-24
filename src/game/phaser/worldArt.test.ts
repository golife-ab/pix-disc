import { courseWalkBounds, inPond } from "./worldArt";
import { clampToWalkBounds, walkTo } from "@/game/sim/walkbounds";
import { JARVA_BACK18 } from "@/content/courses/jarva-back18";
import { SKOGSBANA } from "@/content/courses/skogsbana";
import sheet from "./modelSprites.json";
import { describe, expect, test } from "vitest";
import { PRACTICE } from "@/content/courses/practice";
import { practiceCourse } from "@/content/courses/practice";
import { JARVA_FRONT9 } from "@/content/courses/jarva-front9";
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
  paintBasket,
  paintBuilding,
  paintCourseTerrain,
  paintDirtPath,
  paintGrass,
  paintHedge,
  paintLobbyTown,
  paintObStakes,
  paintRailFence,
  paintShadow,
  paintTeePad,
  paintTree,
  paintWaterPond,
  LOBBY_TOWN_SCENERY,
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

function visibleMaterials(rows: string[], materials: string[]) {
  return [...new Set(rows.join(""))].filter(key => key !== ".").map(key => materials[key.charCodeAt(0) - 65]);
}

describe("världssprites", () => {
  test("träd är 16×24 med outline och tre varianter", () => {
    expect(TREE_VARIANT_COUNT).toBe(3);
    const variants = [sheet.oak, sheet.spruce, sheet.birch];
    for (const { rows, materials } of variants) {
      expect(rows).toHaveLength(TREE_H);
      for (const row of rows) expect(row).toHaveLength(TREE_W);
      expect(visibleMaterials(rows, materials)).toEqual(
        expect.arrayContaining(["outline", "tips", "deep", "bark"]),
      );
    }
    expect(new Set(variants.map(({ rows }) => rows.join())).size).toBe(TREE_VARIANT_COUNT);
  });

  test("korg har rött band, kedjor och stolpe", () => {
    const { rows, materials } = sheet.target;
    expect(rows).toHaveLength(BASKET_H);
    expect(visibleMaterials(rows, materials)).toEqual(
      expect.arrayContaining(["band", "chain", "post"]),
    );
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
  test("gräs är mint med V-tufts och checker-tiles", () => {
    const pixels = capture(32, 32, (ctx) => paintGrass(ctx, 32, 32));
    const colors = colorsOf(pixels);
    expect(colors.has(WORLD.grassA)).toBe(true);
    expect(colors.has(WORLD.grassB)).toBe(true);
    expect(colors.has(WORLD.grassTuft)).toBe(true);
    expect(colors.has(WORLD.grassShade)).toBe(true);
    for (const muddy of MUDDY) expect(colors.has(muddy)).toBe(false);
    expect(countColor(pixels, WORLD.grassTuft)).toBeGreaterThan(0);
    expect(countColor(pixels, WORLD.grassTuft)).toBeLessThan(48);
    // V-tuft: tip + two shade feet
    expect(pixels.get("4,3")).toBe(WORLD.grassTuft);
    expect(pixels.get("3,4")).toBe(WORLD.grassShade);
    expect(pixels.get("5,4")).toBe(WORLD.grassShade);
  });

  test("tilevarianter skiljer tuft-lägen", () => {
    const pixels = capture(32, 16, (ctx) => paintGrass(ctx, 32, 16));
    expect(pixels.get("4,3")).toBe(WORLD.grassTuft);
    expect(pixels.get("20,3")).not.toBe(WORLD.grassTuft);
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
    expect(countColor(pond, WORLD.bank) + countColor(pond, WORLD.bankEdge)).toBeGreaterThan(80);
  });

  test("dirt path är bred med kant och speck", () => {
    const pixels = capture(40, 20, (ctx) => paintDirtPath(ctx, 4, 10, 36, 10));
    const colors = colorsOf(pixels);
    expect(colors.has(WORLD.path)).toBe(true);
    expect(colors.has(WORLD.pathEdge)).toBe(true);
    expect(countColor(pixels, WORLD.path)).toBeGreaterThan(40);
  });

  test("staket och häck använder FireRed-läsbara färger", () => {
    const rail = capture(48, 16, (ctx) => paintRailFence(ctx, 2, 2, 40, "x"));
    expect(colorsOf(rail).has(WORLD.fence)).toBe(true);
    expect(colorsOf(rail).has(WORLD.fenceEdge)).toBe(true);

    const hedge = capture(48, 12, (ctx) => paintHedge(ctx, 2, 2, 40, "x"));
    expect(colorsOf(hedge).has(WORLD.hedgeTop)).toBe(true);
    expect(colorsOf(hedge).has(WORLD.hedgeMid)).toBe(true);
    expect(colorsOf(hedge).has(WORLD.hedgeEdge)).toBe(true);
  });

  test("byggnader har tak, vägg och dörr", () => {
    for (const kind of ["clubhouse", "shed", "cabin"] as const) {
      const pixels = capture(64, 48, (ctx) => paintBuilding(ctx, 32, 40, kind));
      const colors = colorsOf(pixels);
      expect(colors.has(WORLD.roof) || colors.has(WORLD.wood)).toBe(true);
      expect(colors.has(WORLD.door)).toBe(true);
      expect(colors.has(WORLD.wallEdge) || colors.has(WORLD.roofEdge)).toBe(true);
    }
  });

  test("OB-pinnar är cream med mörk kontur", () => {
    const pixels = capture(12, 40, (ctx) => paintObStakes(ctx, 2, 0, 36));
    const colors = colorsOf(pixels);
    expect(colors.has(WORLD.ob)).toBe(true);
    expect(colors.has(WORLD.obEdge)).toBe(true);
  });

  test("rak fairway har klippkant och first cut", () => {
    const hole = {
      number: 1,
      name: "TEST",
      par: 3,
      lengthM: 50,
      tee: { x: 40, y: 80 },
      basket: { x: 200, y: 80 },
      fairway: [],
      trees: [],
      obX: null,
      water: [],
      pathToNext: [],
      notes: "",
    };
    const pixels = capture(240, 160, (ctx) => paintCourseTerrain(ctx, [hole], 240, 160));
    expect([WORLD.fairwayA, WORLD.fairwayB]).toContain(pixels.get("120,80"));
    expect([WORLD.firstCutA, WORLD.firstCutB]).toContain(pixels.get("120,106"));
  });

  test("övningshålet ritar fairway, damm, OB, path, staket och hus", () => {
    const course = practiceCourse();
    const { w, h } = PRACTICE.world;
    const pixels = capture(w, h, (ctx) =>
      paintCourseTerrain(ctx, course.holes, w, h, course.scenery),
    );
    const colors = colorsOf(pixels);
    expect(colors.has(WORLD.fairwayA)).toBe(true);
    expect(colors.has(WORLD.fairwayB)).toBe(true);
    expect(colors.has(WORLD.fairwayEdge)).toBe(true);
    expect(colors.has(WORLD.water)).toBe(true);
    expect(colors.has(WORLD.bankEdge)).toBe(true);
    expect(colors.has(WORLD.ob)).toBe(true);
    expect(colors.has(WORLD.tee)).toBe(true);
    expect(colors.has(WORLD.path)).toBe(true);
    expect(colors.has(WORLD.fence) || colors.has(WORLD.hedgeMid)).toBe(true);
    expect(colors.has(WORLD.roof) || colors.has(WORLD.wall)).toBe(true);
    expect(colors.has(WORLD.greenA)).toBe(true);
    expect(pixels.get(`${String(PRACTICE.tee.x)},${String(PRACTICE.tee.y)}`)).toBe(WORLD.tee);
    expect(pixels.get(`${String(PRACTICE.water.x + 20)},${String(PRACTICE.water.y + 20)}`)).toBe(
      WORLD.water,
    );
    expect(countColor(pixels, WORLD.grassTuft) + countColor(pixels, WORLD.grassTuftMid)).toBeGreaterThan(
      40,
    );
    expect(TILE).toBe(16);
    expect(course.scenery?.buildings?.length).toBeGreaterThan(0);
    expect(course.scenery?.fences?.length).toBeGreaterThan(0);
    expect(course.scenery?.paths?.length).toBeGreaterThan(0);
  });

  test("Front9 har parksceneri", () => {
    expect(JARVA_FRONT9.scenery?.buildings?.length).toBeGreaterThan(0);
    expect(JARVA_FRONT9.scenery?.fences?.length).toBeGreaterThan(0);
    const { w, h } = JARVA_FRONT9.world;
    const pixels = capture(Math.min(w, 400), Math.min(h, 300), (ctx) =>
      paintCourseTerrain(
        ctx,
        JARVA_FRONT9.holes.slice(0, 2),
        Math.min(w, 400),
        Math.min(h, 300),
        JARVA_FRONT9.scenery,
      ),
    );
    const colors = colorsOf(pixels);
    expect(colors.has(WORLD.path)).toBe(true);
    expect(colors.has(WORLD.grassA)).toBe(true);
  });

  test("lobbytorg använder samma FireRed-path/hus som banan", () => {
    expect(LOBBY_TOWN_SCENERY.buildings?.length).toBeGreaterThanOrEqual(3);
    expect(LOBBY_TOWN_SCENERY.fences?.length).toBeGreaterThan(0);
    expect(LOBBY_TOWN_SCENERY.paths?.length).toBeGreaterThanOrEqual(8);
    const plaza = LOBBY_TOWN_SCENERY.paths ?? [];
    expect(plaza.some((p) => p.ay === 186 && p.by === 186 && p.ax < 200 && p.bx > 300)).toBe(true);
    const pixels = capture(512, 288, (ctx) => paintLobbyTown(ctx, 512, 288));
    const colors = colorsOf(pixels);
    expect(colors.has(WORLD.grassA)).toBe(true);
    expect(colors.has(WORLD.path)).toBe(true);
    expect(colors.has(WORLD.pathEdge)).toBe(true);
    expect(colors.has(WORLD.roof) || colors.has(WORLD.wall)).toBe(true);
    expect(colors.has(WORLD.door)).toBe(true);
    expect(colors.has(WORLD.fence) || colors.has(WORLD.hedgeMid)).toBe(true);
    expect(colors.has("#6b4428")).toBe(false);
    expect(colors.has("#6ed45c") || colors.has("#3fa84a")).toBe(true); // flank trees
    expect(countColor(pixels, WORLD.grassTuft) + countColor(pixels, WORLD.grassTuftMid)).toBeGreaterThan(
      20,
    );
    // Dirt under the home menu (center band y≈186–200) — not empty mint.
    const pathColors: ReadonlySet<string> = new Set([
      WORLD.path,
      WORLD.pathEdge,
      WORLD.pathHi,
      WORLD.pathSpeck,
    ]);
    let pathUnderMenu = 0;
    for (let y = 184; y <= 202; y += 1) {
      for (let x = 180; x <= 332; x += 1) {
        const hex = pixels.get(`${String(x)},${String(y)}`);
        if (hex && pathColors.has(hex)) pathUnderMenu += 1;
      }
    }
    expect(pathUnderMenu).toBeGreaterThan(80);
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
    expect([WORLD.fairwayA, WORLD.fairwayB]).toContain(pixels.get("120,140"));
    expect(pixels.get("120,40")).not.toBe(WORLD.fairwayA);
    expect(pixels.get("120,40")).not.toBe(WORLD.fairwayB);
  });
});

describe("terräng för spelare", () => {
  test("stannar vid klubbhuset även i ett långt steg och glider längs väggen", () => {
    const bounds = courseWalkBounds(practiceCourse());
    const from = { x: 104 * 25, y: 320 * 25 };
    const stop = walkTo(from, { x: from.x, y: 210 * 25 }, bounds);
    expect(stop.y).toBe(286 * 25);
    expect(walkTo(stop, { x: from.x + 50, y: 270 * 25 }, bounds))
      .toEqual({ x: from.x + 50, y: stop.y });
    expect(clampToWalkBounds({ x: from.x, y: 280 * 25 }, bounds)).toEqual(stop);
  });

  test("tees och korgar ligger utanför husen", () => {
    for (const course of [practiceCourse(), JARVA_FRONT9, JARVA_BACK18, SKOGSBANA]) {
      const bounds = courseWalkBounds(course);
      for (const hole of course.holes) {
        for (const p of [hole.tee, hole.basket]) {
          const point = { x: Math.round(p.x * 100 / course.pxPerMeter), y: Math.round(p.y * 100 / course.pxPerMeter) };
          expect(clampToWalkBounds(point, bounds)).toEqual(point);
        }
      }
    }
  });

  test("simning börjar i vattnet och lämnar de rundade hörnen torra", () => {
    const water = practiceCourse().holes[0]!.water;
    expect(inPond(220, 360, water)).toBe(false);
    expect(inPond(260, 360, water)).toBe(true);
    expect(inPond(260, 416, water)).toBe(false);
  });
});

test("även senare håls träd stoppar långa steg från båda håll", () => {
  const course = JARVA_FRONT9;
  const bounds = courseWalkBounds(course);
  for (const hole of course.holes) {
    for (const tree of hole.trees) {
      const x = Math.round(tree.x * 100 / course.pxPerMeter);
      const y = Math.round(tree.y * 100 / course.pxPerMeter);
      expect(walkTo({ x: x - 300, y }, { x: x + 300, y }, bounds).x).toBeLessThan(x);
      expect(walkTo({ x, y: y + 300 }, { x, y: y - 300 }, bounds).y).toBeGreaterThan(y);
    }
  }
});

test("övningsbanans staket stoppar spelaren men öppningen leder till anslagstavlan", () => {
  const bounds = courseWalkBounds(practiceCourse());
  const cross = (y: number) => walkTo({ x: 440 * 25, y: y * 25 }, { x: 536 * 25, y: y * 25 }, bounds);
  expect(cross(300).x).toBeLessThan(462 * 25);
  expect(cross(320).x).toBe(536 * 25);
});
