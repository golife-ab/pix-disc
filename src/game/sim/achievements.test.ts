import { describe, expect, test } from "vitest";
import {
  achievementsFromHole,
  achievementsFromRound,
  achievementsFromThrow,
  loadAchievements,
  saveAchievements,
  unlockAchievements,
} from "@/game/sim/achievements";

describe("achievements", () => {
  test("låser upp ess och birdie från hål", () => {
    expect(achievementsFromHole({ strokes: 1, par: 3, basket: true })).toEqual(["ace", "birdie"]);
    expect(achievementsFromHole({ strokes: 2, par: 3, basket: true })).toEqual(["birdie"]);
    expect(achievementsFromHole({ strokes: 3, par: 3, basket: true })).toEqual([]);
  });

  test("rundor och kast", () => {
    expect(achievementsFromRound("skogsbana")).toEqual(["finish_skog"]);
    expect(achievementsFromRound("jarva-back18")).toEqual(["finish_back18"]);
    expect(
      achievementsFromThrow({ outcome: "tree", wind: { x: 0, y: 0 }, power: 40 }),
    ).toEqual(["tree_stop"]);
    expect(
      achievementsFromThrow({ outcome: "ground", wind: { x: 4, y: 0 }, power: 80 }),
    ).toEqual(["windy_drive"]);
  });

  test("sparar i store utan dubbletter", () => {
    const store = new Map<string, string>();
    const api = {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => {
        store.set(key, value);
      },
    };
    const first = unlockAchievements([], ["ace", "birdie"]);
    saveAchievements(api, first.next);
    expect(loadAchievements(api)).toEqual(["ace", "birdie"]);
    const second = unlockAchievements(first.next, ["ace", "finish_skog"]);
    expect(second.freshly).toEqual(["finish_skog"]);
  });
});
