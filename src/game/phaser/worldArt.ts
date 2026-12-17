import { fairwayPath } from "@/content/courses/geometry";
import type { HoleDef } from "@/content/courses/types";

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
  tee: "#e8d490",
  teeEdge: "#b89850",
  teeHi: "#f4e8b0",
  teeSpeck: "#d0b46a",
  path: "#d4b070",
  pathEdge: "#a07a40",
  pathSpeck: "#c49858",
  water: "#4aa0d0",
  waterDeep: "#3478b0",
  waterHi: "#9ad4f0",
  waterSpark: "#d8f0fc",
  bank: "#d4c078",
  bankEdge: "#7a6438",
  ob: "#f4f0dc",
  obEdge: "#3a3428",
  obShadow: "#241e16",
} as const;

export const TREE_W = 16;
export const TREE_H = 24;
export const BASKET_W = 16;
export const BASKET_H = 24;
export const SHADOW_W = 10;
export const SHADOW_H = 5;
export const TILE = 16;
export const TREE_VARIANT_COUNT = 2;

const TREE_COLORS = {
  o: "#163820",
  d: "#2f7a38",
  g: "#3fa84a",
  l: "#6ed45c",
  h: "#b4ec80",
  t: "#a06030",
  k: "#5a3418",
  m: "#c07840",
  s: "#1a2818",
} as const;

const BASKET_COLORS = {
  o: "#e8e4d8",
  k: "#5a4030",
  r: "#d42828",
  c: "#c8c4b4",
  n: "#6a6860",
  s: "#1a2418",
} as const;

type Mark = { x: number; y: number; color: keyof typeof WORLD };

function row16(s: string): string {
  if (s.length !== 16) {
    throw new Error(`Spriterad ska vara 16 tecken, inte ${String(s.length)}: "${s}"`);
  }
  return s;
}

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

/** Clustered canopy + trunk, from Sculta tree study. Original, not Nintendo. */
const TREE_A = sheet(
  [
    row16("......oooo......"),
    row16("....oodddddo...."),
    row16("...odgggggddo..."),
    row16("..odghhggggddo.."),
    row16(".odghhhllggggdo."),
    row16(".odlhhhhllgggdo."),
    row16("odglllllllgggddo"),
    row16("odllllllllllggdo"),
    row16("odglllllllgggddo"),
    row16(".odlllllllgggdo."),
    row16(".odglllllggggdo."),
    row16("..odgggggggddo.."),
    row16("...odgggggddo..."),
    row16("....oodddddo...."),
    row16("......otko......"),
    row16("......otko......"),
    row16("......omko......"),
    row16("......otko......"),
    row16("......otko......"),
    row16(".....ootkko....."),
    row16(".....ssssss....."),
    row16("......ssss......"),
    row16("................"),
    row16("................"),
  ],
  TREE_W,
  TREE_H,
);

/** Lower-left clump variant so a row of trees does not clone. */
const TREE_B = sheet(
  [
    row16(".....ooooo......"),
    row16("...ooddddddo...."),
    row16("..odggggggddo..."),
    row16(".odglllggggddo.."),
    row16(".odllllllgggdo.."),
    row16("odgllllllllggdo."),
    row16("odlllllllllggddo"),
    row16("odgllllllhgggddo"),
    row16(".odllllllggggdo."),
    row16("oodlllllggggdo.."),
    row16("odgllllggggddo.."),
    row16(".odgggggggddo..."),
    row16("..odgggggddo...."),
    row16("...oodddddo....."),
    row16("......otko......"),
    row16("......otko......"),
    row16("......otko......"),
    row16("......omko......"),
    row16("......otko......"),
    row16(".....ootkko....."),
    row16(".....ssssss....."),
    row16("......ssss......"),
    row16("................"),
    row16("................"),
  ],
  TREE_W,
  TREE_H,
);

const TREES = [TREE_A, TREE_B] as const;

/** Pole, red band, chain cage, tray — from Sculta basket study. */
const BASKET = sheet(
  [
    row16("................"),
    row16(".....oooooo....."),
    row16("....o......o...."),
    row16(".....oooooo....."),
    row16(".......kk......."),
    row16(".....orrrro....."),
    row16("....orrrrrro...."),
    row16(".....orrrro....."),
    row16("....occcccco...."),
    row16("...oc.c.c.cco..."),
    row16("...ocnccccnco..."),
    row16("...oc.c.c.cco..."),
    row16("....occcccco...."),
    row16(".....oooooo....."),
    row16("....oo....oo...."),
    row16(".....oooooo....."),
    row16(".......kk......."),
    row16(".......kk......."),
    row16(".......kk......."),
    row16("......kkkk......"),
    row16(".....kkkkkk....."),
    row16("......ssss......"),
    row16("................"),
    row16("................"),
  ],
  BASKET_W,
  BASKET_H,
);

const SHADOW = sheet(
  ["..rrrrrr..", ".rccccccr.", "rccccccccr", ".rccccccr.", "..rrrrrr.."],
  SHADOW_W,
  SHADOW_H,
);

const ROUGH_MARKS: readonly (readonly Mark[])[] = [
  [
    { x: 3, y: 4, color: "grassTuft" },
    { x: 3, y: 5, color: "grassShade" },
    { x: 12, y: 11, color: "grassTuftMid" },
  ],
  [
    { x: 10, y: 3, color: "grassTuft" },
    { x: 10, y: 4, color: "grassShade" },
    { x: 4, y: 13, color: "grassB" },
  ],
  [
    { x: 6, y: 5, color: "grassTuft" },
    { x: 6, y: 6, color: "grassShade" },
    { x: 14, y: 10, color: "grassTuftMid" },
  ],
  [
    { x: 2, y: 8, color: "grassTuft" },
    { x: 2, y: 9, color: "grassShade" },
    { x: 11, y: 2, color: "grassB" },
  ],
];

const FAIRWAY_MARKS: readonly (readonly Mark[])[] = [
  [
    { x: 5, y: 7, color: "grassTuft" },
    { x: 5, y: 8, color: "fairwayEdge" },
  ],
  [
    { x: 12, y: 4, color: "grassTuftMid" },
    { x: 3, y: 13, color: "fairwayEdge" },
  ],
  [
    { x: 8, y: 11, color: "grassTuft" },
    { x: 8, y: 12, color: "fairwayEdge" },
  ],
  [
    { x: 2, y: 3, color: "grassTuftMid" },
    { x: 11, y: 9, color: "fairwayEdge" },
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
  ctx.fillStyle = WORLD.grassA;
  ctx.fillRect(0, 0, width, height);
  const tilesX = Math.ceil(width / TILE);
  const tilesY = Math.ceil(height / TILE);
  for (let ty = 0; ty < tilesY; ty += 1) {
    for (let tx = 0; tx < tilesX; tx += 1) {
      const variant = tileVariant(tx, ty);
      paintMarks(ctx, tx * TILE, ty * TILE, ROUGH_MARKS[variant] ?? ROUGH_MARKS[0]!);
    }
  }
}

function paintFairwayCorridor(
  ctx: CanvasRenderingContext2D,
  ax: number,
  ay: number,
  bx: number,
  by: number,
  halfW: number,
) {
  const minX = Math.floor(Math.min(ax, bx) - halfW - 1);
  const maxX = Math.ceil(Math.max(ax, bx) + halfW + 1);
  const minY = Math.floor(Math.min(ay, by) - halfW - 1);
  const maxY = Math.ceil(Math.max(ay, by) + halfW + 1);
  const inside = (x: number, y: number) => distToSegment(x + 0.5, y + 0.5, ax, ay, bx, by) < halfW - 1.15;
  for (let y = minY; y <= maxY; y += 1) {
    for (let x = minX; x <= maxX; x += 1) {
      const d = distToSegment(x + 0.5, y + 0.5, ax, ay, bx, by);
      if (d >= halfW) continue;
      if (d >= halfW - 1.15) {
        ctx.fillStyle = WORLD.fairwayEdge;
        ctx.fillRect(x, y, 1, 1);
        continue;
      }
      ctx.fillStyle = WORLD.fairwayA;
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
  ctx.fillStyle = WORLD.teeSpeck;
  ctx.fillRect(x + 4, y + 4, 1, 1);
  ctx.fillRect(x + 11, y + 7, 1, 1);
  ctx.fillRect(x + 15, y + 3, 1, 1);
  ctx.fillRect(x + 7, y + 9, 1, 1);
}

export function paintDirtPath(
  ctx: CanvasRenderingContext2D,
  ax: number,
  ay: number,
  bx: number,
  by: number,
) {
  const halfW = 2.4;
  const minX = Math.floor(Math.min(ax, bx) - 4);
  const maxX = Math.ceil(Math.max(ax, bx) + 4);
  const minY = Math.floor(Math.min(ay, by) - 4);
  const maxY = Math.ceil(Math.max(ay, by) + 4);
  for (let y = minY; y <= maxY; y += 1) {
    for (let x = minX; x <= maxX; x += 1) {
      const d = distToSegment(x + 0.5, y + 0.5, ax, ay, bx, by);
      if (d >= halfW) continue;
      if (d >= halfW - 1) {
        ctx.fillStyle = WORLD.pathEdge;
      } else if ((x * 7 + y * 13) % 11 === 0) {
        ctx.fillStyle = WORLD.pathSpeck;
      } else {
        ctx.fillStyle = WORLD.path;
      }
      ctx.fillRect(x, y, 1, 1);
    }
  }
}

export function paintWaterPond(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  const bank = 3;
  const r = Math.min(8, Math.floor(Math.min(w, h) / 3));
  const bankR = r + 1;
  for (let py = y - bank; py < y + h + bank; py += 1) {
    for (let px = x - bank; px < x + w + bank; px += 1) {
      const inWater = inRoundRect(px, py, x, y, w, h, r);
      const inBank = inRoundRect(px, py, x - bank, y - bank, w + bank * 2, h + bank * 2, bankR);
      if (inWater) {
        const inner = inRoundRect(px, py, x + 1, y + 1, w - 2, h - 2, Math.max(1, r - 1));
        const localY = py - y;
        if (!inner) ctx.fillStyle = WORLD.waterDeep;
        else if (localY <= 2) ctx.fillStyle = WORLD.waterHi;
        else if (localY >= h - 3) ctx.fillStyle = WORLD.waterDeep;
        else if (localY === 6) ctx.fillStyle = WORLD.waterHi;
        else ctx.fillStyle = WORLD.water;
        ctx.fillRect(px, py, 1, 1);
        continue;
      }
      if (!inBank) continue;
      const innerBank = inRoundRect(
        px,
        py,
        x - bank + 1,
        y - bank + 1,
        w + bank * 2 - 2,
        h + bank * 2 - 2,
        bankR,
      );
      ctx.fillStyle = innerBank ? WORLD.bank : WORLD.bankEdge;
      ctx.fillRect(px, py, 1, 1);
    }
  }
  ctx.fillStyle = WORLD.waterSpark;
  ctx.fillRect(x + 10, y + 7, 1, 1);
  ctx.fillRect(x + Math.max(6, w - 16), y + 11, 1, 1);
  ctx.fillRect(x + Math.floor(w / 2), y + 5, 2, 1);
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

export function paintBasket(ctx: CanvasRenderingContext2D) {
  blit(ctx, BASKET, BASKET_COLORS);
}

export function paintTree(ctx: CanvasRenderingContext2D, variant = 0) {
  const index = ((variant % TREE_VARIANT_COUNT) + TREE_VARIANT_COUNT) % TREE_VARIANT_COUNT;
  blit(ctx, TREES[index] ?? TREE_A, TREE_COLORS);
}

export function paintShadow(ctx: CanvasRenderingContext2D) {
  blit(ctx, SHADOW, {
    r: "#1a2818",
    c: "#0c1810",
  });
}

export function paintCourseTerrain(
  ctx: CanvasRenderingContext2D,
  holes: readonly HoleDef[],
  worldW: number,
  worldH: number,
) {
  paintGrass(ctx, worldW, worldH);
  for (const hole of holes) {
    const path = fairwayPath(hole.tee, hole.basket, hole.fairway);
    for (let i = 0; i < path.length - 1; i += 1) {
      const a = path[i]!;
      const b = path[i + 1]!;
      paintFairwayCorridor(ctx, a.x, a.y, b.x, b.y, 20);
    }
    for (let i = 0; i < hole.pathToNext.length - 1; i += 1) {
      const a = hole.pathToNext[i];
      const b = hole.pathToNext[i + 1];
      if (!a || !b) continue;
      paintDirtPath(ctx, a.x, a.y, b.x, b.y);
    }
    paintTeePad(ctx, hole.tee.x, hole.tee.y);
    for (const pond of hole.water) {
      paintWaterPond(ctx, pond.x, pond.y, pond.w, pond.h);
    }
    if (hole.obX !== null) {
      const y0 = Math.min(hole.tee.y, hole.basket.y) - 48;
      const y1 = Math.max(hole.tee.y, hole.basket.y) + 48;
      paintObStakes(ctx, hole.obX, y0, y1);
    }
  }
}

export function treeRows(variant = 0): string[] {
  const index = ((variant % TREE_VARIANT_COUNT) + TREE_VARIANT_COUNT) % TREE_VARIANT_COUNT;
  return TREES[index] ?? TREE_A;
}

export function basketRows(): string[] {
  return BASKET;
}
