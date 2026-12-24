import { trunkRadiusCm } from "@/game/sim/trees";
import { paintCanvasModel } from "./models";
import models from "./modelSprites.json";
import { fairwayPath } from "@/content/courses/geometry";
import { walkBoundsFromWorld, type WalkBounds } from "@/game/sim/walkbounds";
import type { CourseDef, CourseScenery, HoleDef } from "@/content/courses/types";

/** GBA-readable course palette. Mint grass, sand path, not muddy forest greens. */
export const WORLD = {
  grassA: "#7ed36a",
  grassB: "#74cb62",
  grassShade: "#4fa84a",
  grassTuft: "#d4e878",
  grassTuftMid: "#b8d45c",
  fairwayA: "#8edc72",
  fairwayB: "#86d66c",
  fairwayEdge: "#4fa84a",
  firstCutA: "#7dcc64",
  firstCutB: "#76c65e",
  greenA: "#9ae878",
  greenB: "#8adc6e",
  greenEdge: "#4fa84a",
  tee: "#e8d490",
  teeEdge: "#b89850",
  teeHi: "#f4e8b0",
  teeSpeck: "#d0b46a",
  path: "#e0c878",
  pathEdge: "#a07a40",
  pathSpeck: "#c49858",
  pathHi: "#f0dca0",
  water: "#4aa0d0",
  waterDeep: "#3478b0",
  waterHi: "#9ad4f0",
  waterSpark: "#d8f0fc",
  bank: "#e0d090",
  bankEdge: "#7a6438",
  bankSpeck: "#c8b068",
  ob: "#f4f0dc",
  obEdge: "#3a3428",
  obShadow: "#241e16",
  fence: "#f0ece0",
  fenceRail: "#e0dcd0",
  fenceEdge: "#3a3830",
  hedgeTop: "#6ed45c",
  hedgeMid: "#3fa84a",
  hedgeBase: "#2f7a38",
  hedgeEdge: "#163820",
  wall: "#d8c8a8",
  wallShade: "#b8a078",
  wallEdge: "#5a4830",
  roof: "#5a90c8",
  roofHi: "#8ab8e0",
  roofEdge: "#2a4868",
  door: "#4070a8",
  window: "#90c8e8",
  awningA: "#e8b050",
  awningB: "#d07040",
  wood: "#c09050",
  woodShade: "#8a6030",
} as const;

export const TREE_W = 16;
export const TREE_H = 24;
export const BASKET_W = 16;
export const BASKET_H = 24;
export const SHADOW_W = 10;
export const SHADOW_H = 5;
export const TILE = 16;
export const TREE_VARIANT_COUNT = 3;

const TREES = ["oak", "spruce", "birch"] as const;

type Mark = { x: number; y: number; color: keyof typeof WORLD };

function sheet(rows: string[], width: number, height: number): string[] {
  if (rows.length !== height) {
    throw new Error(`Sprite ska vara ${String(height)} rader, inte ${String(rows.length)}.`);
  }
  for (const row of rows) {
    if (row.length !== width) {
      throw new Error(`Sprite ska vara ${String(width)} px bred: "${row}"`);
    }
  }
  return rows;
}

function blit(ctx: CanvasRenderingContext2D, rows: string[], colors: Record<string, string>) {
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x += 1) {
      const color = colors[row[x] ?? ""];
      if (!color) continue;
      ctx.fillStyle = color;
      ctx.fillRect(x, y, 1, 1);
    }
  });
}

const SHADOW = sheet(
  ["..rrrrrr..", ".rccccccr.", "rccccccccr", ".rccccccr.", "..rrrrrr.."],
  SHADOW_W,
  SHADOW_H,
);

/** FireRed-style V-tufts: tip + two base pixels, not mint dots. */
const ROUGH_MARKS: readonly (readonly Mark[])[] = [
  [
    { x: 4, y: 3, color: "grassTuft" },
    { x: 3, y: 4, color: "grassShade" },
    { x: 5, y: 4, color: "grassShade" },
    { x: 11, y: 10, color: "grassTuftMid" },
    { x: 10, y: 11, color: "grassShade" },
    { x: 12, y: 11, color: "grassShade" },
  ],
  [
    { x: 9, y: 2, color: "grassTuft" },
    { x: 8, y: 3, color: "grassShade" },
    { x: 10, y: 3, color: "grassShade" },
    { x: 3, y: 12, color: "grassTuftMid" },
    { x: 2, y: 13, color: "grassShade" },
    { x: 4, y: 13, color: "grassShade" },
  ],
  [
    { x: 6, y: 5, color: "grassTuft" },
    { x: 5, y: 6, color: "grassShade" },
    { x: 7, y: 6, color: "grassShade" },
    { x: 13, y: 9, color: "grassTuftMid" },
    { x: 12, y: 10, color: "grassShade" },
    { x: 14, y: 10, color: "grassShade" },
  ],
  [
    { x: 2, y: 7, color: "grassTuft" },
    { x: 1, y: 8, color: "grassShade" },
    { x: 3, y: 8, color: "grassShade" },
    { x: 12, y: 4, color: "grassTuftMid" },
    { x: 11, y: 5, color: "grassShade" },
    { x: 13, y: 5, color: "grassShade" },
  ],
];

const FAIRWAY_MARKS: readonly (readonly Mark[])[] = [
  [
    { x: 5, y: 6, color: "grassTuft" },
    { x: 4, y: 7, color: "fairwayEdge" },
    { x: 6, y: 7, color: "fairwayEdge" },
  ],
  [
    { x: 11, y: 3, color: "grassTuftMid" },
    { x: 10, y: 4, color: "fairwayEdge" },
    { x: 12, y: 4, color: "fairwayEdge" },
  ],
  [
    { x: 8, y: 10, color: "grassTuft" },
    { x: 7, y: 11, color: "fairwayEdge" },
    { x: 9, y: 11, color: "fairwayEdge" },
  ],
  [
    { x: 2, y: 4, color: "grassTuftMid" },
    { x: 1, y: 5, color: "fairwayEdge" },
    { x: 3, y: 5, color: "fairwayEdge" },
  ],
];

function tileVariant(tx: number, ty: number): number {
  return (tx * 3 + ty * 7) & 3;
}

function distToSegment(px: number, py: number, ax: number, ay: number, bx: number, by: number): number {
  const dx = bx - ax;
  const dy = by - ay;
  const len2 = dx * dx + dy * dy;
  if (len2 === 0) return Math.hypot(px - ax, py - ay);
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / len2));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

function inRoundRect(px: number, py: number, x: number, y: number, w: number, h: number, r: number): boolean {
  if (px < x || py < y || px >= x + w || py >= y + h) return false;
  const rr = Math.max(1, r);
  const lx = px - x;
  const ly = py - y;
  const right = w - rr;
  const bottom = h - rr;
  if (lx < rr && ly < rr) {
    const dx = lx - rr + 0.5;
    const dy = ly - rr + 0.5;
    return dx * dx + dy * dy <= rr * rr;
  }
  if (lx >= right && ly < rr) {
    const dx = lx - right + 0.5;
    const dy = ly - rr + 0.5;
    return dx * dx + dy * dy <= rr * rr;
  }
  if (lx < rr && ly >= bottom) {
    const dx = lx - rr + 0.5;
    const dy = ly - bottom + 0.5;
    return dx * dx + dy * dy <= rr * rr;
  }
  if (lx >= right && ly >= bottom) {
    const dx = lx - right + 0.5;
    const dy = ly - bottom + 0.5;
    return dx * dx + dy * dy <= rr * rr;
  }
  return true;
}

function paintMarks(
  ctx: CanvasRenderingContext2D,
  ox: number,
  oy: number,
  marks: readonly Mark[],
  clip?: (x: number, y: number) => boolean,
) {
  for (const mark of marks) {
    const x = ox + mark.x;
    const y = oy + mark.y;
    if (clip && !clip(x, y)) continue;
    ctx.fillStyle = WORLD[mark.color];
    ctx.fillRect(x, y, 1, 1);
  }
}

export function paintGrass(ctx: CanvasRenderingContext2D, width: number, height: number) {
  const tilesX = Math.ceil(width / TILE);
  const tilesY = Math.ceil(height / TILE);
  for (let ty = 0; ty < tilesY; ty += 1) {
    for (let tx = 0; tx < tilesX; tx += 1) {
      const ox = tx * TILE;
      const oy = ty * TILE;
      const checker = (tx + ty) & 1;
      ctx.fillStyle = checker ? WORLD.grassB : WORLD.grassA;
      ctx.fillRect(ox, oy, TILE, TILE);
      const variant = tileVariant(tx, ty);
      paintMarks(ctx, ox, oy, ROUGH_MARKS[variant] ?? ROUGH_MARKS[0]!);
      if ((tx * 37 + ty * 17 + tx * ty) % 31 === 7) {
        flowers(ctx, ox + 3, oy + 5, ty % 2 ? "#fff3ba" : "#ff8463");
      }
    }
  }
}

function alongSegment(px: number, py: number, ax: number, ay: number, bx: number, by: number): number {
  const dx = bx - ax;
  const dy = by - ay;
  const len2 = dx * dx + dy * dy;
  if (len2 === 0) return 0;
  return Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / len2)) * Math.sqrt(len2);
}

function paintFairwayCorridor(
  ctx: CanvasRenderingContext2D,
  ax: number,
  ay: number,
  bx: number,
  by: number,
  halfW: number,
) {
  const roughW = halfW + 8;
  const minX = Math.floor(Math.min(ax, bx) - roughW - 1);
  const maxX = Math.ceil(Math.max(ax, bx) + roughW + 1);
  const minY = Math.floor(Math.min(ay, by) - roughW - 1);
  const maxY = Math.ceil(Math.max(ay, by) + roughW + 1);
  const inside = (x: number, y: number) => distToSegment(x + 0.5, y + 0.5, ax, ay, bx, by) < halfW - 1.15;
  for (let y = minY; y <= maxY; y += 1) {
    for (let x = minX; x <= maxX; x += 1) {
      const d = distToSegment(x + 0.5, y + 0.5, ax, ay, bx, by);
      if (d >= roughW) continue;
      if (d >= halfW) {
        ctx.fillStyle = ((x >> 3) + (y >> 3)) & 1 ? WORLD.firstCutB : WORLD.firstCutA;
        ctx.fillRect(x, y, 1, 1);
        continue;
      }
      if (d >= halfW - 1.15) {
        ctx.fillStyle = WORLD.fairwayEdge;
        ctx.fillRect(x, y, 1, 1);
        continue;
      }
      const stripe = Math.floor(alongSegment(x + 0.5, y + 0.5, ax, ay, bx, by) / 10) & 1;
      ctx.fillStyle = stripe ? WORLD.fairwayB : WORLD.fairwayA;
      ctx.fillRect(x, y, 1, 1);
    }
  }
  const tileMinX = Math.floor(minX / TILE);
  const tileMaxX = Math.floor(maxX / TILE);
  const tileMinY = Math.floor(minY / TILE);
  const tileMaxY = Math.floor(maxY / TILE);
  for (let ty = tileMinY; ty <= tileMaxY; ty += 1) {
    for (let tx = tileMinX; tx <= tileMaxX; tx += 1) {
      const variant = tileVariant(tx, ty);
      paintMarks(ctx, tx * TILE, ty * TILE, FAIRWAY_MARKS[variant] ?? FAIRWAY_MARKS[0]!, inside);
    }
  }
}

export function paintTeePad(ctx: CanvasRenderingContext2D, cx: number, cy: number) {
  const x = cx - 10;
  const y = cy - 6;
  const w = 20;
  const h = 12;
  ctx.fillStyle = WORLD.teeEdge;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = WORLD.tee;
  ctx.fillRect(x + 1, y + 1, w - 2, h - 2);
  ctx.fillStyle = WORLD.teeHi;
  ctx.fillRect(x + 1, y + 1, w - 2, 1);
  ctx.fillStyle = WORLD.pathHi;
  ctx.fillRect(x + 2, y + 2, 1, 1);
  ctx.fillStyle = WORLD.teeSpeck;
  ctx.fillRect(x + 4, y + 4, 1, 1);
  ctx.fillRect(x + 11, y + 7, 1, 1);
  ctx.fillRect(x + 15, y + 3, 1, 1);
  ctx.fillRect(x + 7, y + 9, 1, 1);
  ctx.fillRect(x + 14, y + 8, 1, 1);
}

export function paintDirtPath(
  ctx: CanvasRenderingContext2D,
  ax: number,
  ay: number,
  bx: number,
  by: number,
  halfW = 4.2,
) {
  const minX = Math.floor(Math.min(ax, bx) - halfW - 2);
  const maxX = Math.ceil(Math.max(ax, bx) + halfW + 2);
  const minY = Math.floor(Math.min(ay, by) - halfW - 2);
  const maxY = Math.ceil(Math.max(ay, by) + halfW + 2);
  for (let y = minY; y <= maxY; y += 1) {
    for (let x = minX; x <= maxX; x += 1) {
      const d = distToSegment(x + 0.5, y + 0.5, ax, ay, bx, by);
      if (d >= halfW) continue;
      if (d >= halfW - 1.2) {
        ctx.fillStyle = WORLD.pathEdge;
      } else if ((x * 7 + y * 13) % 9 === 0) {
        ctx.fillStyle = WORLD.pathSpeck;
      } else if ((x * 5 + y * 11) % 17 === 0) {
        ctx.fillStyle = WORLD.pathHi;
      } else {
        ctx.fillStyle = WORLD.path;
      }
      ctx.fillRect(x, y, 1, 1);
    }
  }
}

export function paintBasketGreen(ctx: CanvasRenderingContext2D, cx: number, cy: number) {
  const r = 14;
  for (let y = cy - r; y <= cy + r; y += 1) {
    for (let x = cx - r; x <= cx + r; x += 1) {
      const dx = x + 0.5 - cx;
      const dy = y + 0.5 - cy;
      const d = Math.hypot(dx, dy);
      if (d > r) continue;
      if (d > r - 1.2) {
        ctx.fillStyle = WORLD.greenEdge;
      } else {
        ctx.fillStyle = ((x >> 2) + (y >> 2)) & 1 ? WORLD.greenB : WORLD.greenA;
      }
      ctx.fillRect(x, y, 1, 1);
    }
  }
}

export function courseWalkBounds(course: CourseDef): WalkBounds {
  const cm = (px: number) => Math.round(px * 100 / course.pxPerMeter);
  const buildings = course.scenery?.buildings?.map(({ x, y, kind }) => {
    const rows = models[kind].rows;
    const halfWidth = rows[0]!.length / 2;
    return {
      minX: cm(x - halfWidth), maxX: cm(x + halfWidth),
      minY: cm(y - rows.length), maxY: cm(y + 2),
    };
  });
  // Block the trunk at the sprite's feet, leaving the crown walkable.
  const trunks = course.holes.flatMap(h => h.trees.map(t => {
    const x = cm(t.x), y = cm(t.y);
    const r = trunkRadiusCm(t.rCm) + 60;
    return { minX: x - r, maxX: x + r, minY: y - r, maxY: y + r };
  }));
  const fences = (course.scenery?.fences ?? []).map(({ x, y, axis, length, kind }) => ({
    minX: cm(x - 2), minY: cm(y),
    maxX: cm(x + (axis === "x" ? length + 4 : kind === "hedge" ? 11 : 5)),
    maxY: cm(y + (axis === "y" ? length + 5 : 11)),
  }));
  return {
    ...walkBoundsFromWorld(course.world, course.pxPerMeter),
    buildings: [...(buildings ?? []), ...trunks, ...fences],
  };
}

function pondRadius(w: number, h: number) {
  return Math.min(8, Math.floor(Math.min(w, h) / 3));
}

export function inPond(px: number, py: number, ponds: HoleDef["water"]) {
  return ponds.some(({ x, y, w, h }) => inRoundRect(px, py, x, y, w, h, pondRadius(w, h)));
}

export function paintWaterPond(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  const bank = 5;
  const r = pondRadius(w, h);
  const bankR = r + 2;
  for (let py = y - bank; py < y + h + bank; py += 1) {
    for (let px = x - bank; px < x + w + bank; px += 1) {
      const inWater = inRoundRect(px, py, x, y, w, h, r);
      const inBank = inRoundRect(px, py, x - bank, y - bank, w + bank * 2, h + bank * 2, bankR);
      if (inWater) {
        const inner = inRoundRect(px, py, x + 2, y + 2, w - 4, h - 4, Math.max(1, r - 2));
        const rim = inRoundRect(px, py, x + 1, y + 1, w - 2, h - 2, Math.max(1, r - 1));
        const localY = py - y;
        if (!rim) ctx.fillStyle = WORLD.waterDeep;
        else if (!inner) ctx.fillStyle = WORLD.waterDeep;
        else if (localY <= 2) ctx.fillStyle = WORLD.waterHi;
        else if (localY >= h - 3) ctx.fillStyle = WORLD.waterDeep;
        else if ((localY === 6 || localY === 12) && (px + localY * 2) % 23 < 10) ctx.fillStyle = WORLD.waterHi;
        else if (localY > 13 && (localY + ((px - x) >> 3) * 7) % 19 === 2) ctx.fillStyle = "#68bce0";
        else ctx.fillStyle = WORLD.water;
        ctx.fillRect(px, py, 1, 1);
        continue;
      }
      if (!inBank) continue;
      const outer = !inRoundRect(
        px,
        py,
        x - bank + 1,
        y - bank + 1,
        w + bank * 2 - 2,
        h + bank * 2 - 2,
        bankR,
      );
      if (outer) {
        ctx.fillStyle = WORLD.bankEdge;
      } else if ((px * 5 + py * 9) % 13 === 0) {
        ctx.fillStyle = WORLD.bankSpeck;
      } else {
        ctx.fillStyle = WORLD.bank;
      }
      ctx.fillRect(px, py, 1, 1);
    }
  }
  if (w >= 40 && h >= 24) {
    paintCanvasModel(ctx, "reeds", x - 4, y + h - 15);
    paintCanvasModel(ctx, "reeds", x + w - 9, y - 7);
  }
  ctx.fillStyle = WORLD.waterSpark;
  ctx.fillRect(x + 10, y + 7, 1, 1);
  ctx.fillRect(x + Math.max(6, w - 16), y + 11, 1, 1);
  ctx.fillRect(x + Math.floor(w / 2), y + 5, 2, 1);
  ctx.fillRect(x + 8, y + Math.floor(h / 2), 1, 1);
}

export function paintObStakes(ctx: CanvasRenderingContext2D, x: number, y0: number, y1: number) {
  const top = Math.min(y0, y1);
  const bot = Math.max(y0, y1);
  for (let y = top; y < bot; y += 10) {
    ctx.fillStyle = WORLD.ob;
    ctx.fillRect(x, y, 2, 7);
    ctx.fillStyle = WORLD.obEdge;
    ctx.fillRect(x + 2, y + 1, 1, 6);
    ctx.fillRect(x, y + 7, 3, 1);
    ctx.fillStyle = WORLD.obShadow;
    ctx.fillRect(x + 1, y + 8, 2, 1);
  }
}

export function paintRailFence(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  length: number,
  axis: "x" | "y",
) {
  const step = 8;
  const posts = Math.max(2, Math.floor(length / step) + 1);
  for (let i = 0; i < posts; i += 1) {
    const px = axis === "x" ? x + i * step : x;
    const py = axis === "y" ? y + i * step : y;
    ctx.fillStyle = WORLD.fenceEdge;
    ctx.fillRect(px, py, 3, 8);
    ctx.fillStyle = WORLD.fence;
    ctx.fillRect(px, py, 2, 7);
    ctx.fillStyle = WORLD.fenceRail;
    ctx.fillRect(px, py + 1, 2, 1);
    ctx.fillRect(px, py + 4, 2, 1);
  }
  for (let i = 0; i < posts - 1; i += 1) {
    const ax = axis === "x" ? x + i * step + 2 : x;
    const ay = axis === "y" ? y + i * step + 2 : y + 2;
    const span = step - 2;
    ctx.fillStyle = WORLD.fenceEdge;
    if (axis === "x") {
      ctx.fillRect(ax, ay, span, 1);
      ctx.fillRect(ax, ay + 3, span, 1);
      ctx.fillStyle = WORLD.fenceRail;
      ctx.fillRect(ax, ay - 1, span, 1);
      ctx.fillRect(ax, ay + 2, span, 1);
    } else {
      ctx.fillRect(ax + 1, ay, 1, span);
      ctx.fillStyle = WORLD.fenceRail;
      ctx.fillRect(ax, ay, 1, span);
      ctx.fillRect(ax, ay + 3, 1, span);
    }
  }
}

export function paintHedge(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  length: number,
  axis: "x" | "y",
) {
  const horizontal = axis === "x";
  const along = Math.max(8, length);
  for (let i = 0; i < along; i++) {
    const local = i % 8;
    const inset = local === 0 || local === 7 ? 2 : local === 1 || local === 6 ? 1 : 0;
    for (let t = inset; t < 9 - inset; t++) {
      const px = horizontal ? x + i : x + t;
      const py = horizontal ? y + t : y + i;
      const edge = t === inset || t === 8 - inset || !i || i === along - 1;
      const height = horizontal ? t : local;
      const light = (height < 3 && t < 6) || (local === 2 && t === 4);
      ctx.fillStyle = edge ? WORLD.hedgeEdge : light ? WORLD.hedgeTop :
        height > 5 || t > 5 || local === 7 ? WORLD.hedgeBase : WORLD.hedgeMid;
      ctx.fillRect(px, py, 1, 1);
    }
  }
}

function groundShadow(ctx: CanvasRenderingContext2D, cx: number, y: number, w: number) {
  ctx.fillStyle = "#459854";
  ctx.fillRect(cx - (w >> 1), y - 2, w, 3);
  ctx.fillRect(cx - (w >> 1) + 2, y + 1, w - 4, 1);
}

export function paintBuilding(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  kind: "clubhouse" | "shed" | "cabin",
) {
  const rows = models[kind].rows;
  const w = rows[0]!.length;
  groundShadow(ctx, cx + 2, cy, w);
  paintCanvasModel(ctx, kind, cx - w / 2, cy - rows.length, {
    roof: 0x5a90c8, roofEdge: 0x2a4868, wood: 0xc09050, wallEdge: 0x5a4830, door: 0x4070a8,
  });
}

export function paintBasket(ctx: CanvasRenderingContext2D) {
  ctx.clearRect(0, 0, BASKET_W, BASKET_H);
  paintCanvasModel(ctx, "target", 0, 0);
}

function treeModel(variant: number) {
  return TREES[((variant % TREES.length) + TREES.length) % TREES.length]!;
}

export function paintTree(ctx: CanvasRenderingContext2D, variant = 0) {
  ctx.clearRect(0, 0, TREE_W, TREE_H);
  paintCanvasModel(ctx, treeModel(variant), 0, 0);
}

export function paintTreeAt(ctx: CanvasRenderingContext2D, x: number, y: number, variant = 0) {
  groundShadow(ctx, x + 1, y - 1, 13);
  paintCanvasModel(ctx, treeModel(variant), x - TREE_W / 2, y - TREE_H);
}

export function paintShadow(ctx: CanvasRenderingContext2D) {
  blit(ctx, SHADOW, {
    r: "#1a2818",
    c: "#0c1810",
  });
}

function paintSceneryPaths(ctx: CanvasRenderingContext2D, scenery: CourseScenery | undefined) {
  if (!scenery) return;
  for (const path of scenery.paths ?? []) {
    paintDirtPath(ctx, path.ax, path.ay, path.bx, path.by);
  }
}

function paintSceneryProps(ctx: CanvasRenderingContext2D, scenery: CourseScenery | undefined) {
  if (!scenery) return;
  for (const fence of scenery.fences ?? []) {
    if (fence.kind === "hedge") paintHedge(ctx, fence.x, fence.y, fence.length, fence.axis);
    else paintRailFence(ctx, fence.x, fence.y, fence.length, fence.axis);
  }
  for (const building of scenery.buildings ?? []) {
    paintBuilding(ctx, building.x, building.y, building.kind);
  }
}

/** Lobby plaza — same clubhouse/path language as the course, original silhouettes. */
export const LOBBY_TOWN_SCENERY: CourseScenery = {
  buildings: [
    { x: 52, y: 186, kind: "clubhouse" },
    { x: 460, y: 186, kind: "cabin" },
    { x: 256, y: 252, kind: "shed" },
  ],
  fences: [
    { x: 8, y: 168, length: 56, axis: "y", kind: "hedge" },
    { x: 8, y: 168, length: 40, axis: "x", kind: "hedge" },
    { x: 448, y: 168, length: 56, axis: "x", kind: "rail" },
    { x: 492, y: 168, length: 56, axis: "y", kind: "rail" },
    { x: 16, y: 268, length: 120, axis: "x", kind: "hedge" },
    { x: 376, y: 268, length: 120, axis: "x", kind: "hedge" },
  ],
  paths: [
    { ax: 20, ay: 214, bx: 492, by: 214 },
    { ax: 52, ay: 190, bx: 52, by: 214 },
    { ax: 460, ay: 190, bx: 460, by: 214 },
    { ax: 256, ay: 214, bx: 256, by: 186 },
    { ax: 256, ay: 256, bx: 256, by: 214 },
    // Plaza ring under home menu (window ~120–392×64–172 stays clear).
    { ax: 168, ay: 186, bx: 344, by: 186 },
    { ax: 168, ay: 186, bx: 168, by: 214 },
    { ax: 344, ay: 186, bx: 344, by: 214 },
    { ax: 200, ay: 200, bx: 312, by: 200 },
  ],
};

function flowers(ctx: CanvasRenderingContext2D, x: number, y: number, petals: string) {
  for (const [dx, dy] of [[0, 1], [6, -2], [9, 3]] as const) {
    ctx.fillStyle = "#34804b";
    ctx.fillRect(x + dx, y + dy + 1, 2, 3);
    ctx.fillRect(x + dx - 1, y + dy + 2, 4, 1);
    ctx.fillStyle = petals;
    ctx.fillRect(x + dx - 1, y + dy, 4, 2);
    ctx.fillRect(x + dx, y + dy - 1, 2, 4);
    ctx.fillStyle = "#ffb12b";
    ctx.fillRect(x + dx, y + dy, 2, 2);
  }
}

/** Layered lake vista behind the town. Baked once at lobby creation. */
function lake(ctx: CanvasRenderingContext2D, width: number) {
  const rect = (x: number, y: number, w: number, h: number, color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  };
  rect(0, 0, width, 66, "#66bff0");
  rect(0, 22, width, 44, "#84d7fa");
  rect(0, 42, width, 24, "#b8ebfc");
  for (let y = -14; y <= 14; y++) {
    const radius = Math.round(Math.sqrt(210 - y * y));
    rect(423 - radius, 27 + y, radius * 2, 1, "#ffed99");
  }
  for (const [x, y] of [[-18, 30], [73, 14], [120, 35], [337, 21], [398, 35], [482, 9]] as const) {
    rect(x, y, 56, 4, "#d4f4ff");
    rect(x + 5, y - 4, 45, 6, "#fffceb");
    rect(x + 13, y - 8, 24, 6, "#fffceb");
    rect(x + 19, y - 11, 12, 4, "#fffceb");
    rect(x + 59, y + 2, 9, 2, "#fffceb");
  }
  for (let x = 0; x < width; x += 2) {
    const ridge = Math.round(44 + Math.sin(x / 23) * 7 + Math.sin(x / 13) * 5 + Math.cos(x / 5) * 1.5);
    rect(x, ridge, 2, 78 - ridge, "#6da6ba");
    const hill = Math.round(55 + Math.cos(x / 18) * 6 + Math.sin(x / 8) * 2);
    rect(x, hill, 2, 78 - hill, "#448e91");
  }
  for (let x = 0; x < width; x += 4) {
    const h = 6 + ((x * 7) % 11);
    for (let y = 0; y < h; y++) {
      const r = Math.floor(y / 4);
      rect(x - r, 72 - h + y, 2 * r + 1, 1, "#236762");
    }
  }
  rect(0, 72, width, 40, "#4399ca");
  rect(0, 76, width, 31, "#5dc1dc");
  for (let i = 0; i < 96; i++) {
    rect((i * 73) % width, 73 + (i * 11) % 30, 3 + (i % 13), 1, i % 3 ? "#96e4eb" : "#e6ffff");
  }
  for (let x = 0; x < width; x += 2) {
    const y = 102 + Math.round(5 * Math.sin(x / 26) + 2 * Math.cos(x / 9));
    rect(x, y, 2, 4, "#ddf7f0");
    rect(x, y + 2, 2, 7, WORLD.bank);
    rect(x, y + 7, 2, 2, WORLD.bankEdge);
    rect(x, y + 9, 2, 12, WORLD.grassB);
  }
}

export function paintLobbyTown(ctx: CanvasRenderingContext2D, width: number, height: number) {
  paintGrass(ctx, width, height);
  lake(ctx, width);
  paintSceneryPaths(ctx, LOBBY_TOWN_SCENERY);
  paintSceneryProps(ctx, { fences: LOBBY_TOWN_SCENERY.fences });

  for (const x of [3, 32, 90, 106, 391, 427, 474, 501]) {
    const y = 122 + (x * 7) % 16;
    paintCanvasModel(ctx, "fir", x - 17, y - 54);
  }
  for (const {x, y, kind} of LOBBY_TOWN_SCENERY.buildings ?? []) {
    if (kind === "clubhouse") {
      groundShadow(ctx, x + 3, y + 1, 80);
      paintCanvasModel(ctx, "lodge", x - 44, y - 65, { roof: 0x5a90c8, door: 0x4070a8 });
    } else if (kind === "cabin") {
      groundShadow(ctx, x + 1, y + 1, 56);
      paintCanvasModel(ctx, "boathouse", x - 31, y - 53);
    } else {
      paintBuilding(ctx, x, y, kind);
    }
  }
  for (const x of [102, 403]) {
    paintCanvasModel(ctx, "pennant", x, 146);
    groundShadow(ctx, x + 2, 178, 8);
  }
  for (const x of [16, 69, 432, 475]) {
    flowers(ctx, x, 189, "#fff8d4");
    flowers(ctx, x + 10, 191, "#ff7460");
  }
  for (const x of [20, 82, 149, 320, 382, 467]) {
    paintTreeAt(ctx, x, 254 + x % 8, x % 3);
  }
  for (const x of [1, 114, 364, 471]) {
    groundShadow(ctx, x + 22, 281, 37);
    paintCanvasModel(ctx, "maple", x, 223);
  }
  for (const x of [47, 166, 331, 439]) {
    flowers(ctx, x, 245, "#fff8d4");
    flowers(ctx, x + 12, 247, "#ff7460");
  }
  for (const x of [206, 306]) {
    paintBasketGreen(ctx, x, 244);
    paintCanvasModel(ctx, "target", x - 8, 220);
  }
}

export function paintCourseTerrain(
  ctx: CanvasRenderingContext2D,
  holes: readonly HoleDef[],
  worldW: number,
  worldH: number,
  scenery?: CourseScenery,
) {
  paintGrass(ctx, worldW, worldH);
  for (const hole of holes) {
    const path = fairwayPath(hole.tee, hole.basket, hole.fairway);
    for (let i = 0; i < path.length - 1; i += 1) {
      const a = path[i]!;
      const b = path[i + 1]!;
      paintFairwayCorridor(ctx, a.x, a.y, b.x, b.y, 22);
    }
    for (let i = 0; i < hole.pathToNext.length - 1; i += 1) {
      const a = hole.pathToNext[i];
      const b = hole.pathToNext[i + 1];
      if (!a || !b) continue;
      paintDirtPath(ctx, a.x, a.y, b.x, b.y);
    }
  }
  paintSceneryPaths(ctx, scenery);
  paintSceneryProps(ctx, scenery);
  for (const hole of holes) {
    paintBasketGreen(ctx, hole.basket.x, hole.basket.y);
    paintTeePad(ctx, hole.tee.x, hole.tee.y);
    for (const pond of hole.water) {
      paintWaterPond(ctx, pond.x, pond.y, pond.w, pond.h);
    }
    if (hole.obX !== null) {
      const ys = [hole.tee.y, hole.basket.y, ...hole.fairway.map((p) => p.y)];
      const y0 = Math.min(...ys) - 48;
      const y1 = Math.max(...ys) + 48;
      paintObStakes(ctx, hole.obX, y0, y1);
    }
  }
}
