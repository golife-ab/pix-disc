import { describe, expect, test } from "vitest";
import { isAtStrokeCap, maxStrokes, penaltyStroke } from "@/game/sim/scoring";

describe("scoring", () => {
  test("OB och vatten ger ett straffslag", () => {
    expect(penaltyStroke(2)).toBe(3);
  });

  test("maxslag är par plus fyra", () => {
    expect(maxStrokes(3)).toBe(7);
    expect(isAtStrokeCap(6, 3)).toBe(false);
    expect(isAtStrokeCap(7, 3)).toBe(true);
  });
});
