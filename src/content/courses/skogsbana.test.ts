import { describe, expect, test } from "vitest";
import { courseWind, resolveCourseDef } from "@/content/courses/catalog";
import { SKOGSBANA, skogParTotal } from "@/content/courses/skogsbana";

describe("skogsbana", () => {
  test("nio hål med vind och träd", () => {
    expect(SKOGSBANA.id).toBe("skogsbana");
    expect(SKOGSBANA.holes).toHaveLength(9);
    expect(skogParTotal()).toBe(27);
    expect(courseWind(SKOGSBANA).x).not.toBe(0);
    expect(SKOGSBANA.holes.every((hole) => hole.trees.length >= 4)).toBe(true);
    expect(resolveCourseDef("skogsbana")).toBe(SKOGSBANA);
  });
});
