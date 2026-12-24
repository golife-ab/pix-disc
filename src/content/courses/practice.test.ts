import { describe, expect, test } from "vitest";
import { PRACTICE, practiceFieldCm } from "@/content/courses/practice";

describe("övningsbana", () => {
  test("har tee, korg, träd, OB och vatten", () => {
    expect(PRACTICE.tee.x).toBeLessThan(PRACTICE.basket.x);
    expect(PRACTICE.obX).toBeGreaterThan(PRACTICE.basket.x);
    expect(PRACTICE.water.w).toBeGreaterThan(0);
  });

  test("field i cm speglar banan", () => {
    const field = practiceFieldCm();
    expect(field.trees?.length).toBeGreaterThan(11);
    expect(field.obLineX).toBeGreaterThan(0);
    expect(field.water?.length).toBe(2);
    expect(field.basket?.r).toBe(PRACTICE.basketRadiusCm);
  });
});
