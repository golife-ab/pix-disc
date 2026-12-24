import { dressCourse } from "@/content/courses/dress";
import { holeFieldCm } from "@/content/courses/field";
import type { CourseDef } from "@/content/courses/types";
import type { ThrowField } from "@/game/sim/flight";

/** Övningsytan i fas 0–2. Allt i världspixlar utom field (centimeter). */
export type PracticeCourse = {
  id: "practice";
  name: string;
  par: number;
  world: { w: number; h: number };
  tee: { x: number; y: number };
  basket: { x: number; y: number };
  tree: { x: number; y: number };
  treeRadiusCm: number;
  basketRadiusCm: number;
  basketCatchCm: number;
  obX: number;
  water: { x: number; y: number; w: number; h: number };
  pxPerMeter: number;
};

export const PRACTICE: PracticeCourse = {
  id: "practice",
  name: "ÖVNING",
  par: 3,
  world: { w: 1024, h: 640 },
  tee: { x: 160, y: 320 },
  basket: { x: 160 + 70 * 4, y: 320 },
  tree: { x: 300, y: 258 },
  treeRadiusCm: 150,
  basketRadiusCm: 200,
  basketCatchCm: 150,
  obX: 480,
  water: { x: 220, y: 360, w: 120, h: 56 },
  pxPerMeter: 4,
};

export function practiceCourse(): CourseDef {
  const tee = PRACTICE.tee;
  const basket = PRACTICE.basket;
  const water = PRACTICE.water;
  return dressCourse({
    id: "practice",
    name: "Övning",
    source: "Fas 0 övningsyta",
    pxPerMeter: PRACTICE.pxPerMeter,
    world: PRACTICE.world,
    wind: { x: 2, y: 1 },
    holes: [
      {
        number: 1,
        name: "ÖVNING",
        par: PRACTICE.par,
        lengthM: 70,
        tee,
        basket,
        fairway: [],
        trees: [
          { x: PRACTICE.tree.x, y: PRACTICE.tree.y, rCm: PRACTICE.treeRadiusCm },
          { x: tee.x + 40, y: tee.y - 70, rCm: 120 },
          { x: tee.x + 90, y: tee.y - 95, rCm: 110 },
          { x: tee.x - 20, y: tee.y + 90, rCm: 115 },
          { x: basket.x - 30, y: basket.y + 55, rCm: 130 },
          { x: basket.x + 20, y: basket.y - 70, rCm: 125 },
          { x: basket.x - 80, y: basket.y - 60, rCm: 120 },
          { x: water.x + water.w + 28, y: water.y + 10, rCm: 110 },
          { x: water.x - 36, y: water.y + 40, rCm: 100 },
          { x: PRACTICE.obX - 40, y: tee.y - 40, rCm: 130 },
          { x: PRACTICE.obX - 50, y: tee.y + 60, rCm: 120 },
        ],
        obX: PRACTICE.obX,
        water: [water, { x: basket.x - 90, y: basket.y + 70, w: 72, h: 40 }],
        pathToNext: [],
        notes: "Övningsyta",
      },
    ],
    scenery: {
      buildings: [
        { x: tee.x - 56, y: tee.y - 36, kind: "clubhouse" },
        { x: tee.x - 90, y: tee.y + 50, kind: "cabin" },
        { x: basket.x + 48, y: basket.y - 40, kind: "shed" },
        { x: basket.x + 70, y: basket.y + 50, kind: "cabin" },
      ],
      fences: [
        { x: tee.x - 80, y: tee.y + 28, length: 72, axis: "x", kind: "rail" },
        { x: tee.x - 100, y: tee.y - 60, length: 80, axis: "y", kind: "hedge" },
        { x: tee.x - 100, y: tee.y - 60, length: 48, axis: "x", kind: "hedge" },
        { x: water.x - 8, y: water.y + water.h + 10, length: water.w + 24, axis: "x", kind: "hedge" },
        { x: water.x + water.w + 14, y: water.y - 4, length: 64, axis: "y", kind: "rail" },
        // Open gate between the green and the results board.
        { x: PRACTICE.obX - 18, y: tee.y - 100, length: 80, axis: "y", kind: "rail" },
        { x: PRACTICE.obX - 18, y: tee.y + 16, length: 64, axis: "y", kind: "rail" },
        { x: basket.x - 40, y: basket.y + 70, length: 96, axis: "x", kind: "hedge" },
        { x: basket.x + 40, y: basket.y - 90, length: 56, axis: "x", kind: "rail" },
      ],
      paths: [
        { ax: tee.x - 56, ay: tee.y - 8, bx: tee.x - 20, by: tee.y + 16 },
        { ax: tee.x - 40, ay: tee.y + 20, bx: tee.x + 20, by: tee.y + 20 },
        { ax: tee.x + 20, ay: tee.y + 20, bx: water.x + 20, by: water.y - 8 },
        { ax: water.x + water.w + 8, ay: water.y + 20, bx: basket.x - 40, by: basket.y + 36 },
        { ax: tee.x, ay: tee.y, bx: basket.x, by: basket.y + 28 },
        { ax: basket.x, ay: basket.y + 28, bx: basket.x + 36, by: basket.y - 20 },
        { ax: basket.x + 36, ay: basket.y - 20, bx: basket.x + 60, by: basket.y + 40 },
        { ax: tee.x - 70, ay: tee.y + 40, bx: tee.x - 40, by: tee.y + 20 },
      ],
    },
  }, { flankM: 13, extra: 4, rCm: 125 }, true);
}

export function practiceFieldCm(course: PracticeCourse = PRACTICE): ThrowField {
  return holeFieldCm(practiceCourse().holes[0]!, course.pxPerMeter);
}
