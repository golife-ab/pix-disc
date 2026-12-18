import { describe, expect, test } from "vitest";
import { COURSE_PREVIEW, fitOverviewRect } from "@/game/phaser/coursePreview";

describe("coursePreview", () => {
  test("översiktsruta har crisp pixelmått", () => {
    expect(COURSE_PREVIEW.w).toBe(200);
    expect(COURSE_PREVIEW.h).toBe(120);
    expect(COURSE_PREVIEW.x).toBeGreaterThan(200);
  });

  test("fitOverviewRect letterboxar utan uppskalning över dest", () => {
    const fit = fitOverviewRect(1024, 640, 200, 120);
    expect(fit.dw).toBeLessThanOrEqual(200);
    expect(fit.dh).toBeLessThanOrEqual(120);
    expect(fit.ox + fit.dw).toBeLessThanOrEqual(200);
    expect(fit.oy + fit.dh).toBeLessThanOrEqual(120);
    expect(fit.dw).toBeGreaterThan(0);
    expect(fit.dh).toBeGreaterThan(0);
  });

  test("bred källa får tomma kanter upp/ned", () => {
    const fit = fitOverviewRect(400, 100, 200, 120);
    expect(fit.dw).toBe(200);
    expect(fit.oy).toBeGreaterThan(0);
  });
});
