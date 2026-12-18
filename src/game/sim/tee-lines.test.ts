import { expect, test } from "vitest";
import { FAIRWAY } from "@/content/discs";
import { COURSE_CHOICES, resolveCourseDef, courseWind } from "@/content/courses/catalog";
import { holeFieldCm } from "@/content/courses/field";
import { simulateThrow } from "./flight";

// A beginner should be able to find at least one unobstructed line near the
// direction of the basket, including on the wooded course.
test.each(COURSE_CHOICES)("%s har spelbara utkast från varje tee", id => {
  const course = resolveCourseDef(id);
  for (const hole of course.holes) {
    const field = holeFieldCm(hole, course.pxPerMeter);
    const x = Math.round(hole.tee.x * 100 / course.pxPerMeter);
    const y = Math.round(hole.tee.y * 100 / course.pxPerMeter);
    const heading = Math.atan2(field.basket!.y - y, field.basket!.x - x) * 180 / Math.PI;
    const distances: number[] = [];
    for (const height of [-1, 0, 1]) {
      for (const offset of [-12, -6, 0, 6, 12]) {
        const flight = simulateThrow({
          x, y, field, disc: FAIRWAY, power: 72, aimDegrees: 6 * Math.round(heading / 6) + offset,
          wind: courseWind(course), hyzer: 0, height,
        });
        if (flight.outcome === "ground" || flight.outcome === "basket") {
          distances.push(Math.hypot(flight.landing.x - x, flight.landing.y - y));
        }
      }
    }
    expect(Math.max(...distances), "Hål " + hole.number).toBeGreaterThan(2000);
  }
});
