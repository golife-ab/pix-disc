import type { CourseDef, HoleDef } from "@/content/courses/types";

const PX = 4;

/** Meter → världspixlar längs +x från en tee. */
function ahead(tee: { x: number; y: number }, meters: number, driftY = 0) {
  return { x: tee.x + Math.round(meters * PX), y: tee.y + Math.round(driftY * PX) };
}

/**
 * Front9 kort tee (UDisc), par 3 överallt, längder i fot → meter.
 * Geometrin är en rak provisorisk fairway tills OSM-banlayouten ritas in.
 * Källa anges i spelet.
 */
function hole(
  number: number,
  lengthFt: number,
  tee: { x: number; y: number },
  notes: string,
  opts: {
    driftY?: number;
    trees?: HoleDef["trees"];
    obX?: number | null;
    water?: HoleDef["water"];
    pathToNext?: HoleDef["pathToNext"];
  } = {},
): HoleDef {
  const lengthM = Math.round(lengthFt * 0.3048);
  const basket = ahead(tee, lengthM, opts.driftY ?? 0);
  return {
    number,
    name: `HÅL ${number}`,
    par: 3,
    lengthM,
    tee,
    basket,
    trees: opts.trees ?? [{ x: tee.x + Math.round(lengthM * PX * 0.45), y: tee.y - 24, rCm: 150 }],
    obX: opts.obX ?? null,
    water: opts.water ?? [],
    pathToNext: opts.pathToNext ?? [],
    notes,
  };
}

const T1 = { x: 80, y: 120 };
const H1 = hole(1, 352, T1, "Brant drop efter korgen.", {
  trees: [
    { x: T1.x + 180, y: T1.y - 20, rCm: 140 },
    { x: T1.x + 260, y: T1.y + 28, rCm: 150 },
  ],
});
const T2 = { x: H1.basket.x + 40, y: H1.basket.y + 80 };
const H2 = hole(2, 307, T2, "Korgen omgiven av OB.", {
  obX: T2.x + Math.round(307 * 0.3048 * PX) + 40,
});
const T3 = { x: H2.basket.x + 36, y: H2.basket.y - 60 };
const H3 = hole(3, 282, T3, "Låg tunnel, väg-OB till höger.", {
  driftY: 8,
  obX: T3.x + Math.round(282 * 0.3048 * PX) + 24,
});
const T4 = { x: H3.basket.x + 40, y: H3.basket.y + 70 };
const H4 = hole(4, 237, T4, "Ö-hål med hazard och dropzone.", {
  water: [{ x: T4.x + 60, y: T4.y + 20, w: 160, h: 48 }],
});
const T5 = { x: H4.basket.x + 48, y: H4.basket.y - 50 };
const H5 = hole(5, 467, T5, "Långt nedför, OB på båda sidor.", {
  trees: [
    { x: T5.x + 220, y: T5.y - 30, rCm: 160 },
    { x: T5.x + 340, y: T5.y + 24, rCm: 160 },
    { x: T5.x + 480, y: T5.y - 10, rCm: 140 },
  ],
});
const T6 = { x: H5.basket.x + 40, y: H5.basket.y + 90 };
const H6 = hole(6, 330, T6, "Rakt uppför till skogskorg.", {
  driftY: -6,
});
const T7 = { x: H6.basket.x + 36, y: H6.basket.y - 40 };
const H7 = hole(7, 247, T7, "Törnbuskar, casual relief.", {});
const T8 = { x: H7.basket.x + 40, y: H7.basket.y + 70 };
const H8 = hole(8, 281, T8, "Öppet sedan tunnel nedåt.", {
  trees: [{ x: T8.x + 200, y: T8.y - 8, rCm: 150 }],
});
const T9 = { x: H8.basket.x + 36, y: H8.basket.y - 50 };
const H9 = hole(9, 300, T9, "Hyzer uppför till lutande green.", {
  driftY: -10,
});

H1.pathToNext = [H1.basket, { x: T2.x - 20, y: T2.y }, T2];
H2.pathToNext = [H2.basket, T3];
H3.pathToNext = [H3.basket, T4];
H4.pathToNext = [H4.basket, T5];
H5.pathToNext = [H5.basket, T6];
H6.pathToNext = [H6.basket, T7];
H7.pathToNext = [H7.basket, T8];
H8.pathToNext = [H8.basket, T9];

const holes = [H1, H2, H3, H4, H5, H6, H7, H8, H9] as const;

const maxX = Math.max(...holes.map((h) => Math.max(h.tee.x, h.basket.x, h.obX ?? 0)));
const maxY = Math.max(...holes.map((h) => Math.max(h.tee.y, h.basket.y)));

export const JARVA_FRONT9: CourseDef = {
  id: "jarva-front9",
  name: "Järva DiscgolfPark · Front9",
  source: "UDisc Front9 short tees + klubbens bankarta / OSM (geometri provisorisk)",
  pxPerMeter: PX,
  world: { w: Math.max(2048, maxX + 120), h: Math.max(720, maxY + 120) },
  holes,
};

export function jarvaParTotal(): number {
  return JARVA_FRONT9.holes.reduce((sum, hole) => sum + hole.par, 0);
}
