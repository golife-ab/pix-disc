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
  return {
    id: "practice",
    name: "Övning",
    source: "Fas 0 övningsyta",
    pxPerMeter: PRACTICE.pxPerMeter,
    world: PRACTICE.world,
    holes: [
      {
        number: 1,
        name: "ÖVNING",
        par: PRACTICE.par,
        lengthM: 70,
        tee: PRACTICE.tee,
        basket: PRACTICE.basket,
        fairway: [],
        trees: [{ x: PRACTICE.tree.x, y: PRACTICE.tree.y, rCm: PRACTICE.treeRadiusCm }],
        obX: PRACTICE.obX,
        water: [PRACTICE.water],
        pathToNext: [],
        notes: "Övningsyta",
      },
    ],
  };
}

export function practiceFieldCm(course: PracticeCourse = PRACTICE): ThrowField {
  return holeFieldCm(practiceCourse().holes[0]!, course.pxPerMeter);
}
