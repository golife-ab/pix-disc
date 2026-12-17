import { fairwayPath } from "@/content/courses/geometry";
import type { CourseScenery, HoleDef } from "@/content/courses/types";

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
  b: "#908870",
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

/** Irregular deciduous canopy — not a lollipop circle. Original art. */
const TREE_A = sheet(
  [
    row16("......ooooo....."),
    row16("....oodddddo...."),
    row16("...odgghhggdo..."),
    row16("..odghhhhllgdo.."),
    row16(".odghhlllllggdo."),
    row16(".odlhhhhlllggddo"),
    row16("odglllllllgggddo"),
    row16("odlllllllllgggdo"),
    row16("odgllllhhllggddo"),
    row16(".odlllllllgggdo."),
    row16(".oodlllllgggdo.."),
    row16("..odggggggddo..."),
    row16("...oodddddo....."),
    row16(".....ootko......"),
    row16(".....ootko......"),
    row16(".....oomko......"),
    row16(".....ootko......"),
    row16(".....ootko......"),
    row16("....oootkko....."),
    row16("....ootttkko...."),
    row16(".....ssssss....."),
    row16("......ssss......"),
    row16("................"),
    row16("................"),
  ],
  TREE_W,
  TREE_H,
);

/** Layered pine / conifer — triangular silhouette. */
const TREE_B = sheet(
  [
    row16(".......oo......."),
    row16("......oddo......"),
    row16(".....odggdo....."),
    row16("....odghhgdo...."),
    row16("...odgllllgdo..."),
    row16("..odgllllllgdo.."),
    row16("...ooddddddo...."),
    row16("....odggggdo...."),
    row16("...odghhllgdo..."),
    row16("..odgllllllgdo.."),
    row16(".odgllllllllgdo."),
    row16("..ooddddddddo..."),
    row16("...odggggggdo..."),
    row16("..odgllllllgdo.."),
    row16(".odgllllllllgdo."),
    row16("odgllllllllllgdo"),
    row16(".oodddddddddo..."),
    row16("......otko......"),
    row16("......otko......"),
    row16("......omko......"),
    row16(".....ootkko....."),
    row16(".....ssssss....."),
    row16("......ssss......"),
    row16("................"),
  ],
  TREE_W,
  TREE_H,
);

/** Low bush / shrub clump for fairway edges. */
const TREE_C = sheet(
  [
    row16("................"),
    row16("................"),
    row16("................"),
    row16("................"),
    row16("................"),
    row16("................"),
    row16("....oooooo......"),
    row16("...odggggdo....."),
    row16("..odghhllgdo...."),
    row16(".odgllllllgdo..."),
    row16("odgllllllllgddo."),
    row16("odlllllllllggdo."),
    row16(".odglllllgggdo.."),
    row16("..odggggggddo..."),
    row16("...oodddddo....."),
    row16(".....otko......."),
    row16(".....otko......."),
    row16(".....omko......."),
    row16("....ootkko......"),
    row16("....ssssss......"),
    row16(".....ssss......."),
    row16("................"),
    row16("................"),
    row16("................"),
  ],
  TREE_W,
  TREE_H,
);

const TREES = [TREE_A, TREE_B, TREE_C] as const;

/** Pole, red band, chain cage, tray — readable at 512×288. */
const BASKET = sheet(
  [
    row16("................"),
    row16("....oooooooo...."),
    row16("...o........o..."),
    row16("....oooooooo...."),
    row16(".......kk......."),
    row16(".....orrrro....."),
    row16("....orrrrrro...."),
    row16("...orrrrrrrro..."),
    row16("....orrrrrro...."),
    row16(".....orrrro....."),
    row16("....occcccco...."),
    row16("...oc.c.c.cco..."),
    row16("..ocnccccccnco.."),
    row16("...oc.c.c.cco..."),
    row16("....occcccco...."),
    row16(".....oooooo....."),
    row16("....oob..boo...."),
    row16(".....oooooo....."),
    row16(".......kk......."),
    row16(".......kk......."),
    row16("......kkkk......"),
    row16(".....kkkkkk....."),
    row16("......ssss......"),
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
      ctx.fillStyle = ((x >> 3) + (y >> 3)) & 1 ? WORLD.fairwayB : WORLD.fairwayA;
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

export function paintWaterPond(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  const bank = 5;
  const r = Math.min(8, Math.floor(Math.min(w, h) / 3));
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
        else if (localY === 6 || localY === 12) ctx.fillStyle = WORLD.waterHi;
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
  const thick = 6;
  const along = Math.max(thick, length);
  for (let i = 0; i < along; i += 1) {
    for (let t = 0; t < thick; t += 1) {
      const px = axis === "x" ? x + i : x + t;
      const py = axis === "y" ? y + i : y + t;
      const edge =
        t === 0 || t === thick - 1 || i === 0 || i === along - 1 || (i + t) % 7 === 0;
      if (edge && (t === 0 || t === thick - 1 || i === 0 || i === along - 1)) {
        ctx.fillStyle = WORLD.hedgeEdge;
      } else if (t <= 1) {
        ctx.fillStyle = WORLD.hedgeTop;
      } else if (t >= thick - 2) {
        ctx.fillStyle = WORLD.hedgeBase;
      } else {
        ctx.fillStyle = WORLD.hedgeMid;
      }
      ctx.fillRect(px, py, 1, 1);
    }
  }
}

function paintPixel(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  color: string,
  w = 1,
  h = 1,
) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

/** Clubhouse / shed / cabin — FireRed town readability, original silhouette. */
export function paintBuilding(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  kind: "clubhouse" | "shed" | "cabin",
) {
  if (kind === "clubhouse") {
    const x = cx - 20;
    const y = cy - 28;
    paintPixel(ctx, x + 2, y + 26, WORLD.wallEdge, 36, 2);
    paintPixel(ctx, x + 4, y + 10, WORLD.wallShade, 32, 16);
    paintPixel(ctx, x + 4, y + 10, WORLD.wall, 30, 14);
    paintPixel(ctx, x + 2, y + 4, WORLD.roofEdge, 36, 8);
    paintPixel(ctx, x + 4, y + 4, WORLD.roof, 32, 6);
    paintPixel(ctx, x + 6, y + 4, WORLD.roofHi, 28, 2);
    paintPixel(ctx, x + 6, y + 16, WORLD.awningB, 28, 3);
    for (let i = 0; i < 7; i += 1) {
      paintPixel(ctx, x + 6 + i * 4, y + 16, i % 2 === 0 ? WORLD.awningA : WORLD.awningB, 4, 3);
    }
    paintPixel(ctx, x + 10, y + 20, WORLD.door, 6, 6);
    paintPixel(ctx, x + 11, y + 21, WORLD.window, 2, 2);
    paintPixel(ctx, x + 24, y + 12, WORLD.window, 6, 4);
    paintPixel(ctx, x + 25, y + 13, WORLD.roofHi, 4, 2);
    paintPixel(ctx, x + 4, y + 10, WORLD.wallEdge, 30, 1);
    return;
  }
  if (kind === "shed") {
    const x = cx - 12;
    const y = cy - 20;
    paintPixel(ctx, x + 1, y + 18, WORLD.wallEdge, 22, 2);
    paintPixel(ctx, x + 2, y + 8, WORLD.woodShade, 20, 10);
    paintPixel(ctx, x + 2, y + 8, WORLD.wood, 18, 9);
    paintPixel(ctx, x + 1, y + 4, WORLD.roofEdge, 22, 5);
    paintPixel(ctx, x + 2, y + 4, WORLD.roof, 20, 4);
    paintPixel(ctx, x + 4, y + 4, WORLD.roofHi, 16, 1);
    paintPixel(ctx, x + 8, y + 12, WORLD.door, 6, 6);
    paintPixel(ctx, x + 14, y + 10, WORLD.window, 4, 3);
    return;
  }
  const x = cx - 14;
  const y = cy - 22;
  paintPixel(ctx, x + 1, y + 20, WORLD.wallEdge, 26, 2);
  paintPixel(ctx, x + 2, y + 10, WORLD.wallShade, 24, 10);
  paintPixel(ctx, x + 2, y + 10, WORLD.wall, 22, 9);
  paintPixel(ctx, x + 0, y + 4, WORLD.roofEdge, 28, 7);
  paintPixel(ctx, x + 2, y + 4, WORLD.roof, 24, 5);
  paintPixel(ctx, x + 4, y + 4, WORLD.roofHi, 20, 2);
  paintPixel(ctx, x + 8, y + 14, WORLD.door, 5, 6);
  paintPixel(ctx, x + 16, y + 12, WORLD.window, 5, 4);
}

export function paintBasket(ctx: CanvasRenderingContext2D) {
  blit(ctx, BASKET, BASKET_COLORS);
}

export function paintTree(ctx: CanvasRenderingContext2D, variant = 0) {
  const index = ((variant % TREE_VARIANT_COUNT) + TREE_VARIANT_COUNT) % TREE_VARIANT_COUNT;
  blit(ctx, TREES[index] ?? TREE_A, TREE_COLORS);
}

/** Draw a tree onto an existing world bake (foot at x,y). Does not clearRect. */
export function paintTreeAt(
  ctx: CanvasRenderingContext2D,
  footX: number,
  footY: number,
  variant = 0,
) {
  const index = ((variant % TREE_VARIANT_COUNT) + TREE_VARIANT_COUNT) % TREE_VARIANT_COUNT;
  const rows = TREES[index] ?? TREE_A;
  const ox = Math.round(footX - TREE_W / 2);
  const oy = Math.round(footY - TREE_H);
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x += 1) {
      const key = row[x] ?? "";
      const color =
        key in TREE_COLORS ? TREE_COLORS[key as keyof typeof TREE_COLORS] : undefined;
      if (!color) continue;
      paintPixel(ctx, ox + x, oy + y, color);
    }
  });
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
    { x: 96, y: 248, kind: "shed" },
    { x: 416, y: 248, kind: "cabin" },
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
    { ax: 96, ay: 236, bx: 96, by: 214 },
    { ax: 416, ay: 236, bx: 416, by: 214 },
    // Plaza ring under home menu (window ~120–392×64–172 stays clear).
    { ax: 168, ay: 186, bx: 344, by: 186 },
    { ax: 168, ay: 186, bx: 168, by: 214 },
    { ax: 344, ay: 186, bx: 344, by: 214 },
    { ax: 200, ay: 200, bx: 312, by: 200 },
  ],
};

/** Flank trees (menu window stays clear ~120–392 × 64–180). */
const LOBBY_TOWN_TREES: ReadonlyArray<{ x: number; y: number; variant: number }> = [
  { x: 24, y: 150, variant: 0 },
  { x: 44, y: 162, variant: 1 },
  { x: 468, y: 150, variant: 2 },
  { x: 488, y: 162, variant: 0 },
  { x: 72, y: 132, variant: 1 },
];

/** Mint grass + dirt plaza + town props for the 512×288 lobby viewport. */
export function paintLobbyTown(ctx: CanvasRenderingContext2D, width: number, height: number) {
  paintGrass(ctx, width, height);
  paintSceneryPaths(ctx, LOBBY_TOWN_SCENERY);
  paintSceneryProps(ctx, LOBBY_TOWN_SCENERY);
  for (const tree of LOBBY_TOWN_TREES) {
    paintTreeAt(ctx, tree.x, tree.y, tree.variant);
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
      paintFairwayCorridor(ctx, a.x, a.y, b.x, b.y, 20);
    }
    for (let i = 0; i < hole.pathToNext.length - 1; i += 1) {
      const a = hole.pathToNext[i];
      const b = hole.pathToNext[i + 1];
      if (!a || !b) continue;
      paintDirtPath(ctx, a.x, a.y, b.x, b.y);
    }
  }
  paintSceneryPaths(ctx, scenery);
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
  paintSceneryProps(ctx, scenery);
}

export function treeRows(variant = 0): string[] {
  const index = ((variant % TREE_VARIANT_COUNT) + TREE_VARIANT_COUNT) % TREE_VARIANT_COUNT;
  return TREES[index] ?? TREE_A;
}

export function basketRows(): string[] {
  return BASKET;
}
