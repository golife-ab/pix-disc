import { describe, expect, test } from "vitest";
import { holeFieldCm } from "@/content/courses/field";
import { practiceCourse } from "@/content/courses/practice";

describe("holeFieldCm", () => {
  test("översätter övningshålet till cm-field", () => {
    const hole = practiceCourse().holes[0]!;
    const field = holeFieldCm(hole, 4);
    expect(field.trees?.length).toBeGreaterThan(11);
    expect(field.obLineX).toBeGreaterThan(0);
    expect(field.water?.length).toBe(2);
    expect(field.basket?.r).toBe(200);
  });
});
