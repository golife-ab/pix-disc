import { describe, expect, test } from "vitest";
import { STARTER_BAG } from "@/content/discs";
import {
  canOpenBag,
  canSwapDisc,
  openBag,
  pickSlot,
  selectedDisc,
  starterBagState,
} from "@/game/sim/bag";
import { estimatedMaxDistanceCm, suggestDiscSlot } from "@/game/sim/autoDisc";

describe("autoDisc suggestion", () => {
  const putterRange = estimatedMaxDistanceCm(STARTER_BAG[0]!.stats);
  const midRange = estimatedMaxDistanceCm(STARTER_BAG[1]!.stats);
  const fairwayRange = estimatedMaxDistanceCm(STARTER_BAG[2]!.stats);

  test("mätningar: putter < mid < fairway", () => {
    expect(putterRange).toBeGreaterThan(2000);
    expect(midRange).toBeGreaterThan(putterRange);
    expect(fairwayRange).toBeGreaterThan(midRange);
  });

  test("nära korgen → putter (kortaste som når)", () => {
    expect(suggestDiscSlot(0)).toBe(0);
    expect(suggestDiscSlot(500)).toBe(0);
    expect(suggestDiscSlot(putterRange)).toBe(0);
  });

  test("mellanläge → mid när putter inte räcker", () => {
    expect(suggestDiscSlot(putterRange + 1)).toBe(1);
    expect(suggestDiscSlot(midRange)).toBe(1);
  });

  test("tee / långt → fairway när mid inte räcker", () => {
    expect(suggestDiscSlot(midRange + 1)).toBe(2);
    expect(suggestDiscSlot(fairwayRange)).toBe(2);
  });

  test("längre än längsta disc → fairway (längst i väskan)", () => {
    expect(suggestDiscSlot(fairwayRange + 5000)).toBe(2);
  });

  test("övningstee ~70 m → fairway", () => {
    // Practice tee→basket is 70 m = 7000 cm; mid tops out under that.
    expect(suggestDiscSlot(7000)).toBe(2);
  });

  test("förslag låser inte: VÄSKA + 1–3 fungerar fortfarande (utom fly)", () => {
    const suggested = suggestDiscSlot(7000);
    let bag = starterBagState(suggested);
    expect(selectedDisc(bag).id).toBe("fairway");

    // Existing rules: open/swap OK in walk/aim/power; blocked only in fly.
    expect(canOpenBag("walk")).toBe(true);
    expect(canSwapDisc("walk")).toBe(true);
    expect(canSwapDisc("aim")).toBe(true);
    expect(canSwapDisc("power")).toBe(true);
    expect(canSwapDisc("fly")).toBe(false);

    bag = openBag(bag);
    expect(bag.open).toBe(true);
    bag = pickSlot(bag, 0);
    expect(selectedDisc(bag).id).toBe("putter");
    expect(bag.holding).toBe(true);
  });
});
