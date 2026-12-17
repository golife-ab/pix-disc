import { JARVA_BACK18 } from "@/content/courses/jarva-back18";
import { JARVA_FRONT9 } from "@/content/courses/jarva-front9";
import { SKOGSBANA } from "@/content/courses/skogsbana";
import type { CourseDef } from "@/content/courses/types";

/** Courses the server will pay for. Practice is intentionally absent. */
const PAYABLE_COURSES: ReadonlyMap<string, CourseDef> = new Map([
  [JARVA_FRONT9.id, JARVA_FRONT9],
  [SKOGSBANA.id, SKOGSBANA],
  [JARVA_BACK18.id, JARVA_BACK18],
]);

export type CourseHolePar = {
  hole: number;
  par: number;
};

export function payableCourseIds(): readonly string[] {
  return [...PAYABLE_COURSES.keys()];
}

export function courseHolePars(courseId: string): CourseHolePar[] | null {
  const course = PAYABLE_COURSES.get(courseId);
  if (!course) return null;
  return course.holes.map((hole) => ({ hole: hole.number, par: hole.par }));
}

export function isPayableCourse(courseId: string): boolean {
  return PAYABLE_COURSES.has(courseId);
}
