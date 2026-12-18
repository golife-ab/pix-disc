import { describe, expect, test } from "vitest";
import { paintModel, type Model } from "./models";
import sprites from "./modelSprites.json";

describe("Sculta sprites", () => {
  test.each(Object.keys(sprites) as Model[])(
    "%s has a valid indexed palette and stays inside its frame",
    (id) => {
      const { rows, colors, materials } = sprites[id];
      const width = rows[0]!.length;
      expect(colors.length).toBe(materials.length);
      expect(rows.every((row) => row.length === width)).toBe(true);
      let area = 0;
      paintModel(
        {
          fillStyle(color) {
            expect(Number.isInteger(color) && color >= 0 && color <= 0xffffff).toBe(true);
          },
          fillRect(x, y, w, h) {
            if (x < 7 || x + w > 7 + width || y < 5 || y + h > 5 + rows.length) throw Error(id);
            area += w * h;
          },
        },
        id,
        7,
        5,
      );
      expect(area).toBeGreaterThan(0);
      expect(area).toBe(rows.join("").replaceAll(".", "").length);
    },
  );

  test("clothing preview swaps all five materials, including black", () => {
    const used = new Set<number>();
    const palette = { hat: 0, hair: 1, shirt: 2, pants: 3, shoes: 4 };
    paintModel({ fillStyle: (c) => used.add(c), fillRect() {} }, "player", 0, 0, palette);
    for (const color of Object.values(palette)) expect(used.has(color)).toBe(true);
  });
});
