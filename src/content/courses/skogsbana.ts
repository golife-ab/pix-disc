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
 * Skogsbana — original skogsslinga med täta träd och vind.
 * Inte en kopia av en verklig park; längder i samma anda som korta tees.
 */
const T1 = { x: 120, y: 280 };
const specs: ReadonlyArray<{
  lengthFt: number;
  bearing: number;
  notes: string;
  tunnel: number;
  lateralM: number;
  doglegSide?: 1 | -1;
}> = [
  { lengthFt: 268, bearing: 8, notes: "Trång tunnel ut från tee.", tunnel: 4, lateralM: 9 },
  { lengthFt: 312, bearing: 28, notes: "Dogleg höger mellan stammar.", tunnel: 5, lateralM: 10, doglegSide: 1 },
  { lengthFt: 244, bearing: 350, notes: "Kort hyzerlucka.", tunnel: 3, lateralM: 8, doglegSide: -1 },
  { lengthFt: 355, bearing: 18, notes: "Lång korridor, vind från vänster.", tunnel: 6, lateralM: 11 },
  { lengthFt: 290, bearing: 40, notes: "S-kurva i tät skog.", tunnel: 5, lateralM: 9, doglegSide: 1 },
  { lengthFt: 265, bearing: 5, notes: "Låg tunnel till green.", tunnel: 4, lateralM: 8 },
  { lengthFt: 330, bearing: 335, notes: "Uppför med mando-känsla.", tunnel: 5, lateralM: 10, doglegSide: -1 },
  { lengthFt: 278, bearing: 22, notes: "Öppnare men vindpinad.", tunnel: 3, lateralM: 12 },
  { lengthFt: 301, bearing: 12, notes: "Avslutstunnel till skogskorg.", tunnel: 5, lateralM: 9 },
];

const holes: HoleDef[] = [];
let tee = T1;
for (let i = 0; i < specs.length; i += 1) {
  const spec = specs[i]!;
  const number = i + 1;
  const basket = pointAtBearing(tee, ftToM(spec.lengthFt), spec.bearing, PX);
  const fairway =
    spec.doglegSide === undefined
      ? []
      : [dogleg(tee, basket, 0.5, 14, spec.bearing + 90 * spec.doglegSide, PX)];
  const trees = treeTunnel(tee, basket, spec.tunnel, spec.lateralM, spec.bearing, PX, 135);
  const hole = makeHole(number, spec.lengthFt, tee, spec.bearing, spec.notes, PX, {
    fairway,
    trees,
  });
  holes.push(hole);
  tee = {
    x: hole.basket.x + 40 + (i % 2 === 0 ? 8 : -6),
    y: hole.basket.y + (i % 2 === 0 ? 72 : -56),
  };
}

linkHolePaths(holes);

export const SKOGSBANA: CourseDef = dressCourse({
  id: "skogsbana",
  name: "Skogsbana",
  source: "Original skogsslinga; vind + täta träd (Fas 8)",
  pxPerMeter: PX,
  world: courseWorldFromHoles(holes),
  holes,
  wind: { x: 4, y: -2 },
  scenery: {
    buildings: [
      { x: T1.x - 52, y: T1.y - 24, kind: "cabin" },
      { x: T1.x - 88, y: T1.y + 40, kind: "shed" },
    ],
    fences: [{ x: T1.x - 72, y: T1.y + 20, length: 64, axis: "x", kind: "rail" }],
    paths: [{ ax: T1.x - 40, ay: T1.y - 4, bx: T1.x - 8, by: T1.y + 12 }],
  },
}, { flankM: 16, extra: 4, rCm: 130 });

export function skogParTotal(): number {
  return SKOGSBANA.holes.reduce((sum, hole) => sum + hole.par, 0);
}
