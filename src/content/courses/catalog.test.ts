import { describe, expect, test } from "vitest";
import { COURSE_CHOICES, courseWind, resolveCourseDef } from "@/content/courses/catalog";
import { NO_WIND } from "@/game/sim/wind";

describe("katalogbanor", () => {
  test("varje spelbar bana har vind som inte är stiltje", () => {
    for (const id of COURSE_CHOICES) {
      const course = resolveCourseDef(id);
      const wind = courseWind(course);
      expect(wind, id).not.toEqual(NO_WIND);
      expect(Math.hypot(wind.x, wind.y), id).toBeGreaterThan(0);
    }
  });

  test("varje bana har skogskanter runt hålen", () => {
    for (const id of COURSE_CHOICES) {
      const course = resolveCourseDef(id);
      expect(course.holes.every((hole) => hole.trees.length >= 6), id).toBe(true);
    }
  });
});
