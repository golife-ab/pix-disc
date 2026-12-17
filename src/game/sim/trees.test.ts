import { describe, expect, test } from "vitest";
import {
  findTreeHit,
  insideTree,
  lieOutsideTree,
  pushOutOfTrees,
  trunkRadiusCm,
} from "@/game/sim/trees";

describe("träd: gång och flykt utan soft-lock", () => {
  test("trunkRadiusCm är mindre än kronan så spelaren får stå under den", () => {
    expect(trunkRadiusCm(150)).toBeLessThan(150);
    expect(trunkRadiusCm(150)).toBeGreaterThanOrEqual(28);
    expect(trunkRadiusCm(150)).toBeLessThanOrEqual(55);
  });

  test("pushOutOfTrees skjuter ut överlapp till kanten", () => {
    const tree = { x: 0, y: 0, r: 100 };
    const freed = pushOutOfTrees({ x: 10, y: 0 }, [tree]);
    expect(insideTree(freed, tree)).toBe(false);
    expect(Math.round(freed.x)).toBe(101);
    expect(Math.round(freed.y)).toBe(0);
  });

  test("pushOutOfTrees lossar centrumfastnad med fallback-riktning", () => {
    const tree = { x: 50, y: 50, r: 40 };
    const freed = pushOutOfTrees({ x: 50, y: 50 }, [tree]);
    expect(insideTree(freed, tree)).toBe(false);
    const dist = Math.hypot(freed.x - tree.x, freed.y - tree.y);
    expect(dist).toBeGreaterThanOrEqual(tree.r);
  });

  test("pushOutOfTrees lossar spelare mellan två stammar", () => {
    const trees = [
      { x: 0, y: 0, r: 60 },
      { x: 80, y: 0, r: 60 },
    ];
    const freed = pushOutOfTrees({ x: 40, y: 0 }, trees);
    expect(trees.every((tree) => !insideTree(freed, tree))).toBe(true);
  });

  test("findTreeHit ignorerar träd som täcker kaststarten tills discen lämnat dem", () => {
    const tree = { x: 0, y: 0, r: 100 };
    const samples = [
      { x: 0, y: 0 },
      { x: 40, y: 0 },
      { x: 90, y: 0 },
      { x: 120, y: 0 },
      { x: 160, y: 0 },
    ];
    // Escape then re-enter same tree → hit on re-entry only.
    const reenter = [
      { x: 0, y: 0 },
      { x: 50, y: 0 },
      { x: 110, y: 0 },
      { x: 50, y: 0 },
    ];
    expect(findTreeHit(samples, [tree])).toBeNull();
    const hit = findTreeHit(reenter, [tree]);
    expect(hit?.sampleIndex).toBe(3);
  });

  test("findTreeHit träffar ett nytt träd längs linjen", () => {
    const tree = { x: 200, y: 0, r: 40 };
    const samples = [
      { x: 0, y: 0 },
      { x: 80, y: 0 },
      { x: 160, y: 0 }, // exactly on rim → first hit
      { x: 200, y: 0 },
      { x: 240, y: 0 },
    ];
    const hit = findTreeHit(samples, [tree]);
    expect(hit?.sampleIndex).toBe(2);
    expect(hit?.tree).toEqual(tree);
  });

  test("lieOutsideTree lägger läget precis utanför kronan", () => {
    const tree = { x: 0, y: 0, r: 150 };
    const lie = lieOutsideTree({ x: 10, y: 0 }, tree);
    expect(insideTree(lie, tree)).toBe(false);
    expect(Math.hypot(lie.x - tree.x, lie.y - tree.y)).toBeGreaterThan(tree.r);
  });
});
