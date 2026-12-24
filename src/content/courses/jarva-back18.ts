import {
  courseWorldFromHoles,
  dogleg,
  ftToM,
  linkHolePaths,
  makeHole,
  treeTunnel,
} from "@/content/courses/build";
import { pointAtBearing } from "@/content/courses/geometry";
import { dressCourse } from "@/content/courses/dress";
import type { CourseDef, HoleDef } from "@/content/courses/types";

const PX = 4;

/**
 * Järva hål 10–27 som egen slinga.
 * Längder i samma anda som korta tees (provisorisk originalgeometri).
 * Samma gång och turregler som Front9 — separat CourseDef / courseId.
 */
type Spec = {
  lengthFt: number;
  bearing: number;
  notes: string;
  trees?: number;
  lateralM?: number;
  doglegSide?: 1 | -1;
  water?: boolean;
  par?: number;
};

const SPECS: readonly Spec[] = [
  { lengthFt: 298, bearing: 15, notes: "Öppnare parkstart.", trees: 2, lateralM: 14 },
  { lengthFt: 341, bearing: 32, notes: "Lätt högerböj.", trees: 3, lateralM: 12, doglegSide: 1 },
  { lengthFt: 256, bearing: 5, notes: "Kort men trångt.", trees: 4, lateralM: 9 },
  { lengthFt: 402, bearing: 350, notes: "Långt nedåt, OB-känsla höger.", trees: 3, lateralM: 13, doglegSide: -1 },
  { lengthFt: 274, bearing: 22, notes: "Tunnel in i buskage.", trees: 5, lateralM: 8 },
  { lengthFt: 318, bearing: 40, notes: "Dogleg vänster.", trees: 3, lateralM: 11, doglegSide: -1 },
  { lengthFt: 289, bearing: 8, notes: "Vatten till vänster om fairway.", trees: 2, lateralM: 14, water: true },
  { lengthFt: 365, bearing: 355, notes: "Uppför till korg.", trees: 4, lateralM: 10 },
  { lengthFt: 247, bearing: 28, notes: "Kort hyzer.", trees: 3, lateralM: 9, doglegSide: -1 },
  { lengthFt: 333, bearing: 12, notes: "Park till skog.", trees: 4, lateralM: 11 },
  { lengthFt: 310, bearing: 338, notes: "Slinga tillbaka.", trees: 3, lateralM: 12, doglegSide: 1 },
  { lengthFt: 278, bearing: 18, notes: "Tät lucka mitt i.", trees: 5, lateralM: 8 },
  { lengthFt: 420, bearing: 2, notes: "Långt öppet, vind.", trees: 2, lateralM: 16, par: 4 },
  { lengthFt: 265, bearing: 45, notes: "Kort dogleg.", trees: 3, lateralM: 10, doglegSide: 1 },
  { lengthFt: 352, bearing: 350, notes: "Nedför med trädkanter.", trees: 4, lateralM: 11 },
  { lengthFt: 291, bearing: 25, notes: "Grön omgiven av stammar.", trees: 4, lateralM: 9 },
  { lengthFt: 305, bearing: 5, notes: "Nästan hem.", trees: 3, lateralM: 12 },
  { lengthFt: 348, bearing: 15, notes: "Avslutning 27 — hyzer uppför.", trees: 4, lateralM: 10, doglegSide: -1 },
];

const T10 = { x: 140, y: 320 };
const holes: HoleDef[] = [];
let tee = { ...T10 };

for (let i = 0; i < SPECS.length; i += 1) {
  const spec = SPECS[i]!;
  const number = 10 + i;
  const basket = pointAtBearing(tee, ftToM(spec.lengthFt), spec.bearing, PX);
  const fairway =
    spec.doglegSide === undefined
      ? []
      : [dogleg(tee, basket, 0.48, 15, spec.bearing + 90 * spec.doglegSide, PX)];
  const trees =
    spec.trees && spec.lateralM
      ? treeTunnel(tee, basket, spec.trees, spec.lateralM, spec.bearing, PX, 138)
      : [];
  const water = spec.water
    ? [
        {
          x: Math.min(tee.x, basket.x) + 48,
          y: Math.min(tee.y, basket.y) + 12,
          w: 140,
          h: 48,
        },
      ]
    : [];
  const hole = makeHole(number, spec.lengthFt, tee, spec.bearing, spec.notes, PX, {
    fairway,
    trees,
    water,
    par: spec.par,
    obX: i === 3 ? basket.x + 36 : null,
  });
  holes.push(hole);
  const step = i % 3;
  tee = {
    x: hole.basket.x + (step === 0 ? 44 : step === 1 ? 36 : 52),
    y: hole.basket.y + (step === 0 ? 68 : step === 1 ? -52 : 80),
  };
}

linkHolePaths(holes);

export const JARVA_BACK18: CourseDef = dressCourse({
  id: "jarva-back18",
  name: "Järva DiscgolfPark · 10–27",
  source:
    "Provisorisk originalgeometri för hål 10–27 som egen slinga (Fas 8); samma gång/turregler som Front9",
  pxPerMeter: PX,
  world: courseWorldFromHoles(holes),
  holes,
  wind: { x: 2, y: 1 },
  scenery: {
    buildings: [
      { x: T10.x - 48, y: T10.y - 28, kind: "clubhouse" },
      { x: T10.x - 84, y: T10.y + 44, kind: "shed" },
    ],
    fences: [{ x: T10.x - 64, y: T10.y + 16, length: 72, axis: "x", kind: "hedge" }],
    paths: [{ ax: T10.x - 36, ay: T10.y, bx: T10.x - 4, by: T10.y + 16 }],
  },
}, { flankM: 15, extra: 5, rCm: 132 });

export function jarvaBackParTotal(): number {
  return JARVA_BACK18.holes.reduce((sum, hole) => sum + hole.par, 0);
}

export function jarvaBackHoleNumbers(): number[] {
  return JARVA_BACK18.holes.map((hole) => hole.number);
}
