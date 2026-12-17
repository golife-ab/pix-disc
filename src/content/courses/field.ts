import type { HoleDef } from "@/content/courses/types";
import type { ThrowField } from "@/game/sim/flight";

export function holeFieldCm(hole: HoleDef, pxPerMeter: number): ThrowField {
  const toCm = (px: number) => Math.round((px * 100) / pxPerMeter);
  return {
    trees: hole.trees.map((tree) => ({
      x: toCm(tree.x),
      y: toCm(tree.y),
      r: tree.rCm,
    })),
    obLineX: hole.obX === null ? undefined : toCm(hole.obX),
    water: hole.water.map((pond) => ({
      x: toCm(pond.x),
      y: toCm(pond.y),
      w: toCm(pond.w),
      h: toCm(pond.h),
    })),
    basket: {
      x: toCm(hole.basket.x),
      y: toCm(hole.basket.y),
      r: 200,
      maxZ: 150,
    },
  };
}
