import { describe, expect, test } from "vitest";
import { dressHoleTrees } from "@/content/courses/dress";
import type { HoleDef } from "@/content/courses/types";

const hole: HoleDef = {
  number: 1,
  name: "HÅL 1",
  par: 3,
  lengthM: 80,
  tee: { x: 40, y: 80 },
  basket: { x: 360, y: 80 },
  fairway: [],
  trees: [{ x: 200, y: 40, rCm: 140 }],
  obX: null,
  water: [],
  pathToNext: [],
  notes: "",
};

describe("dressHoleTrees", () => {
  test("lägger träd utan att täcka tee, korg eller fairway-mitt", () => {
    const trees = dressHoleTrees(hole, 4, { flankM: 14, extra: 4, rCm: 130 });
    expect(trees.length).toBeGreaterThan(hole.trees.length);
    expect(trees.some((tree) => tree.x === 200 && tree.y === 40)).toBe(true);
    for (const tree of trees) {
      expect(Math.hypot(tree.x - hole.tee.x, tree.y - hole.tee.y)).toBeGreaterThan(9 * 4);
      expect(Math.hypot(tree.x - hole.basket.x, tree.y - hole.basket.y)).toBeGreaterThan(8 * 4);
      expect(Math.abs(tree.y - 80)).toBeGreaterThan(8 * 4 - 1);
    }
  });
});
