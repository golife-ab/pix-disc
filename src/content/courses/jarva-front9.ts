import { dressCourse } from "@/content/courses/dress";
import { holeLengthM, pointAtBearing } from "@/content/courses/geometry";
import type { CourseDef, HoleDef, HoleTree, WorldPoint } from "@/content/courses/types";

const PX = 4;

/**
 * Järva Front9 — original pixelgeometri.
 *
 * Längder och hålkaraktär från UDisc Front9 short tees (green target) +
 * klubbens designprinciper (mando på hål 8, ö-hål 4). Ingen UDisc-karta
 * eller OSM-tiles kopieras — bara avstånd/form som referens.
 *
 * Banan slingrar som en parkslinga (tee→nästa tee nära Villa-känsla),
 * inte en enda rak +x-fairway.
 */
function ftToM(ft: number): number {
  return Math.round(ft * 0.3048);
}

function hole(
  number: number,
  lengthFt: number,
  tee: WorldPoint,
  basketBearingDeg: number,
  notes: string,
  opts: {
    fairway?: ReadonlyArray<WorldPoint>;
    trees?: ReadonlyArray<HoleTree>;
    obX?: number | null;
    water?: HoleDef["water"];
    pathToNext?: HoleDef["pathToNext"];
  } = {},
): HoleDef {
  const targetM = ftToM(lengthFt);
  const basket = pointAtBearing(tee, targetM, basketBearingDeg, PX);
  return {
    number,
    name: `HÅL ${number}`,
    par: 3,
    lengthM: holeLengthM(tee, basket, PX),
    tee,
    basket,
    fairway: opts.fairway ?? [],
    trees: opts.trees ?? [],
    obX: opts.obX ?? null,
    water: opts.water ?? [],
    pathToNext: opts.pathToNext ?? [],
    notes,
  };
}

/** Doglegpunkt ungefär `frac` längs tee→korg, plus lateral offset i meter. */
function dogleg(
  tee: WorldPoint,
  basket: WorldPoint,
  frac: number,
  offsetM: number,
  offsetBearingDeg: number,
): WorldPoint {
  const along: WorldPoint = {
    x: Math.round(tee.x + (basket.x - tee.x) * frac),
    y: Math.round(tee.y + (basket.y - tee.y) * frac),
  };
  return pointAtBearing(along, offsetM, offsetBearingDeg, PX);
}

// --- Front9 layout (UDisc short-tee ft) ---
// H1 352 · drop efter korg — lätt vänsterböj
const T1 = { x: 96, y: 200 };
const H1 = hole(1, 352, T1, 12, "Brant drop efter korgen.", {
  fairway: [dogleg(T1, pointAtBearing(T1, ftToM(352), 12, PX), 0.48, 14, 12 - 90)],
  trees: [
    { x: T1.x + 160, y: T1.y - 28, rCm: 140 },
    { x: T1.x + 250, y: T1.y + 36, rCm: 150 },
  ],
});

// H2 307 · OB runt korg — lätt högerböj
const T2 = { x: H1.basket.x + 48, y: H1.basket.y + 72 };
const H2 = hole(2, 307, T2, 28, "Korgen omgiven av OB.", {
  fairway: [dogleg(T2, pointAtBearing(T2, ftToM(307), 28, PX), 0.55, 12, 28 + 90)],
  obX: pointAtBearing(T2, ftToM(307), 28, PX).x + 36,
  trees: [{ x: T2.x + 140, y: T2.y + 40, rCm: 145 }],
});

// H3 282 · tunnel nedåt/uppåt, väg-OB höger — S-kurva
const T3 = { x: H2.basket.x + 40, y: H2.basket.y - 56 };
const B3 = pointAtBearing(T3, ftToM(282), 8, PX);
const H3 = hole(3, 282, T3, 8, "Låg tunnel, väg-OB till höger.", {
  fairway: [
    dogleg(T3, B3, 0.35, 16, 8 + 90),
    dogleg(T3, B3, 0.7, 10, 8 - 90),
  ],
  obX: B3.x + 28,
  trees: [
    { x: T3.x + 120, y: T3.y - 8, rCm: 130 },
    { x: T3.x + 200, y: T3.y + 30, rCm: 140 },
    { x: T3.x + 280, y: T3.y - 6, rCm: 130 },
  ],
});

// H4 237 · ö-hål
const T4 = { x: H3.basket.x + 44, y: H3.basket.y + 64 };
const B4 = pointAtBearing(T4, ftToM(237), 20, PX);
const H4 = hole(4, 237, T4, 20, "Ö-hål med hazard och dropzone.", {
  water: [
    {
      x: Math.min(T4.x, B4.x) + 40,
      y: Math.min(T4.y, B4.y) + 8,
      w: 170,
      h: 52,
    },
  ],
  trees: [{ x: B4.x - 24, y: B4.y + 20, rCm: 120 }],
});

// H5 467 · långt nedför, OB sidor, tight gap — kraftig dogleg höger in i skog
const T5 = { x: H4.basket.x + 52, y: H4.basket.y - 40 };
const B5 = pointAtBearing(T5, ftToM(467), 5, PX);
const H5 = hole(5, 467, T5, 5, "Långt nedför, OB på båda sidor, tight lucka.", {
  fairway: [dogleg(T5, B5, 0.58, 22, 5 + 90)],
  trees: [
    { x: T5.x + 200, y: T5.y - 36, rCm: 160 },
    { x: T5.x + 320, y: T5.y + 48, rCm: 160 },
    { x: T5.x + 460, y: T5.y - 20, rCm: 145 },
    { x: T5.x + 540, y: T5.y + 28, rCm: 150 },
  ],
});

// H6 330 · rakt uppför till skogskorg
const T6 = { x: H5.basket.x + 36, y: H5.basket.y + 96 };
const H6 = hole(6, 330, T6, 350, "Rakt uppför till skogskorg.", {
  trees: [
    { x: T6.x + 180, y: T6.y - 40, rCm: 140 },
    { x: T6.x + 260, y: T6.y + 36, rCm: 145 },
    { x: T6.x + 340, y: T6.y - 28, rCm: 140 },
  ],
});

// H7 247 · törnbuskar — lätt vänster
const T7 = { x: H6.basket.x + 40, y: H6.basket.y - 48 };
const B7 = pointAtBearing(T7, ftToM(247), 340, PX);
const H7 = hole(7, 247, T7, 340, "Törnbuskar, casual relief.", {
  fairway: [dogleg(T7, B7, 0.5, 11, 340 - 90)],
  trees: [
    { x: T7.x + 100, y: T7.y - 24, rCm: 120 },
    { x: T7.x + 160, y: T7.y + 28, rCm: 120 },
  ],
});

// H8 281 · öppet → tunnel + MANDO (klubbens designprinciper)
const T8 = { x: H7.basket.x + 44, y: H7.basket.y + 68 };
const B8 = pointAtBearing(T8, ftToM(281), 18, PX);
const mandoPoint = dogleg(T8, B8, 0.62, 0, 18);
const H8 = hole(8, 281, T8, 18, "Öppet sedan tunnel nedåt. Mando till höger om trädet.", {
  fairway: [dogleg(T8, B8, 0.45, 14, 18 + 90), mandoPoint],
  trees: [
    { x: T8.x + 140, y: T8.y - 20, rCm: 140 },
    {
      x: mandoPoint.x - 18,
      y: mandoPoint.y - 6,
      rCm: 170,
      mando: "right",
    },
    { x: mandoPoint.x + 36, y: mandoPoint.y + 22, rCm: 140 },
    { x: B8.x - 40, y: B8.y - 16, rCm: 130 },
  ],
});

// H9 300 · hyzer uppför = vänsterdogleg (RHBH)
const T9 = { x: H8.basket.x + 40, y: H8.basket.y - 52 };
const B9 = pointAtBearing(T9, ftToM(300), 330, PX);
const H9 = hole(9, 300, T9, 330, "Hyzer uppför till lutande green.", {
  fairway: [dogleg(T9, B9, 0.5, 18, 330 - 90)],
  trees: [
    { x: T9.x + 120, y: T9.y + 20, rCm: 145 },
    { x: T9.x + 220, y: T9.y - 30, rCm: 150 },
  ],
});

H1.pathToNext = [H1.basket, { x: T2.x - 16, y: (H1.basket.y + T2.y) / 2 }, T2];
H2.pathToNext = [H2.basket, { x: (H2.basket.x + T3.x) / 2, y: T3.y + 20 }, T3];
H3.pathToNext = [H3.basket, T4];
H4.pathToNext = [H4.basket, { x: T5.x - 12, y: (H4.basket.y + T5.y) / 2 }, T5];
H5.pathToNext = [H5.basket, T6];
H6.pathToNext = [H6.basket, T7];
H7.pathToNext = [H7.basket, { x: T8.x - 10, y: (H7.basket.y + T8.y) / 2 }, T8];
H8.pathToNext = [H8.basket, T9];

const holes = [H1, H2, H3, H4, H5, H6, H7, H8, H9] as const;

const maxX = Math.max(
  ...holes.flatMap((h) => [
    h.tee.x,
    h.basket.x,
    h.obX ?? 0,
    ...h.fairway.map((p) => p.x),
    ...h.trees.map((t) => t.x),
    ...h.pathToNext.map((p) => p.x),
  ]),
);
const maxY = Math.max(
  ...holes.flatMap((h) => [
    h.tee.y,
    h.basket.y,
    ...h.fairway.map((p) => p.y),
    ...h.trees.map((t) => t.y),
    ...h.pathToNext.map((p) => p.y),
  ]),
);
const minY = Math.min(
  ...holes.flatMap((h) => [h.tee.y, h.basket.y, ...h.fairway.map((p) => p.y)]),
);

export const JARVA_FRONT9: CourseDef = dressCourse({
  id: "jarva-front9",
  name: "Järva DiscgolfPark · Front9",
  source:
    "UDisc Front9 short tees (dist/par/notes) + jarvadiscgolfpark.com designprinciper; original pixelgeometri",
  pxPerMeter: PX,
  world: {
    w: Math.max(2048, maxX + 120),
    h: Math.max(720, maxY - Math.min(0, minY) + 160),
  },
  holes,
  wind: { x: 3, y: -1 },
  scenery: {
    buildings: [
      { x: T1.x - 48, y: T1.y - 28, kind: "clubhouse" },
      { x: T1.x - 84, y: T1.y + 48, kind: "shed" },
      { x: T3.x - 40, y: T3.y - 36, kind: "cabin" },
      { x: T4.x - 36, y: T4.y + 40, kind: "cabin" },
      { x: T6.x + 48, y: T6.y - 40, kind: "shed" },
      { x: T8.x - 44, y: T8.y + 36, kind: "cabin" },
      { x: T9.x + 40, y: T9.y - 48, kind: "shed" },
      { x: T9.x - 52, y: T9.y + 40, kind: "clubhouse" },
    ],
    fences: [
      { x: T1.x - 72, y: T1.y + 24, length: 80, axis: "x", kind: "rail" },
      { x: T1.x - 72, y: T1.y - 48, length: 72, axis: "y", kind: "hedge" },
      { x: T1.x - 72, y: T1.y - 48, length: 40, axis: "x", kind: "hedge" },
      { x: T2.x - 20, y: T2.y + 36, length: 64, axis: "x", kind: "rail" },
      { x: T3.x + 16, y: T3.y - 48, length: 72, axis: "y", kind: "hedge" },
      { x: T4.x + 20, y: T4.y + 56, length: 120, axis: "x", kind: "hedge" },
      { x: T4.x - 16, y: T4.y + 20, length: 56, axis: "y", kind: "rail" },
      { x: T5.x - 28, y: T5.y + 32, length: 80, axis: "x", kind: "rail" },
      { x: T6.x + 24, y: T6.y - 56, length: 64, axis: "x", kind: "hedge" },
      { x: T7.x - 24, y: T7.y + 20, length: 64, axis: "x", kind: "rail" },
      { x: T8.x - 32, y: T8.y + 44, length: 88, axis: "x", kind: "hedge" },
      { x: T9.x - 60, y: T9.y + 24, length: 72, axis: "x", kind: "rail" },
      { x: T9.x + 56, y: T9.y - 64, length: 80, axis: "y", kind: "hedge" },
    ],
    paths: [
      { ax: T1.x - 48, ay: T1.y - 8, bx: T1.x - 16, by: T1.y + 16 },
      { ax: T1.x - 40, ay: T1.y + 16, bx: T1.x + 12, by: T1.y + 16 },
      { ax: T2.x - 12, ay: T2.y + 20, bx: T2.x + 24, by: T2.y + 20 },
      { ax: T3.x - 24, ay: T3.y - 16, bx: T3.x + 8, by: T3.y + 12 },
      { ax: T4.x - 20, ay: T4.y + 28, bx: T4.x + 40, by: T4.y + 48 },
      { ax: T4.x + 40, ay: T4.y + 48, bx: T4.x + 80, by: T4.y + 20 },
      { ax: T5.x - 16, ay: T5.y + 20, bx: T5.x + 28, by: T5.y + 20 },
      { ax: T6.x + 12, ay: T6.y - 20, bx: T6.x + 40, by: T6.y - 28 },
      { ax: T7.x - 12, ay: T7.y + 12, bx: T7.x + 20, by: T7.y + 12 },
      { ax: T8.x - 20, ay: T8.y + 24, bx: T8.x + 16, by: T8.y + 24 },
      { ax: T9.x - 36, ay: T9.y + 16, bx: T9.x + 12, by: T9.y + 16 },
      { ax: T9.x + 12, ay: T9.y + 16, bx: T9.x + 36, by: T9.y - 28 },
    ],
  },
}, { flankM: 14, extra: 6, rCm: 135 });

export function jarvaParTotal(): number {
  return JARVA_FRONT9.holes.reduce((sum, holeDef) => sum + holeDef.par, 0);
}

export function jarvaMandoHoles(): number[] {
  return JARVA_FRONT9.holes
    .filter((holeDef) => holeDef.trees.some((tree) => tree.mando))
    .map((holeDef) => holeDef.number);
}
