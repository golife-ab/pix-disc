import { describe, expect, test } from "vitest";
import { hudButtonPaint } from "@/game/phaser/hudContrast";
import { UI } from "@/game/phaser/pixelUi";

describe("hudButtonPaint", () => {
  test("disabled keeps cream fill so guest room labels stay readable", () => {
    const paint = hudButtonPaint(false, false);
    expect(paint.fill).toBe(UI.cream);
    expect(paint.ink).toBe(UI.muted);
    expect(paint.ink).not.toBe(paint.fill);
  });

  test("selected enabled uses rust", () => {
    const paint = hudButtonPaint(true, true);
    expect(paint.fill).toBe(UI.cream);
    expect(paint.ink).toBe(UI.rust);
  });
});
