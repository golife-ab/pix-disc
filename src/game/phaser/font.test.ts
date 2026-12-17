import { describe, expect, test } from "vitest";
import { hasGlyph, paintText, textWidth } from "@/game/phaser/font";

describe("pixeltypsnitt", () => {
  test("svenska tecken och score-tecken finns", () => {
    for (const char of [..."ÅÄÖ()+-:/@_"]) {
      expect(hasGlyph(char), char).toBe(true);
    }
  });

  test("textWidth är 6 px per tecken", () => {
    expect(textWidth("VÄSKA")).toBe(30);
    expect(textWidth("(+3)")).toBe(24);
  });

  test("okända tecken tar plats men ritar inte", () => {
    const rects: Array<{ x: number; w: number }> = [];
    paintText(
      {
        fillStyle: () => undefined,
        fillRect: (x, _y, w) => {
          rects.push({ x, w });
        },
      },
      "A*B",
      0,
      0,
      0x1a1420,
    );
    expect(rects.some((rect) => rect.x >= 12)).toBe(true);
    expect(rects.every((rect) => rect.x < 6 || rect.x >= 12)).toBe(true);
  });
});
