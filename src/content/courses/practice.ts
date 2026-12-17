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

export function practiceFieldCm(course: PracticeCourse = PRACTICE): ThrowField {
  const px = course.pxPerMeter;
  const toCm = (pxValue: number) => Math.round((pxValue * 100) / px);
  return {
    trees: [{ x: toCm(course.tree.x), y: toCm(course.tree.y), r: course.treeRadiusCm }],
    obLineX: toCm(course.obX),
    water: [
      {
        x: toCm(course.water.x),
        y: toCm(course.water.y),
        w: toCm(course.water.w),
        h: toCm(course.water.h),
      },
    ],
    basket: {
      x: toCm(course.basket.x),
      y: toCm(course.basket.y),
      r: course.basketRadiusCm,
      maxZ: course.basketCatchCm,
    },
  };
}
