import { JARVA_BACK18 } from "@/content/courses/jarva-back18";
import { JARVA_FRONT9 } from "@/content/courses/jarva-front9";
import { practiceCourse } from "@/content/courses/practice";
import { SKOGSBANA } from "@/content/courses/skogsbana";
import type { CourseDef } from "@/content/courses/types";
import { NO_WIND, type WindVec } from "@/game/sim/wind";

export const COURSE_CHOICES = ["practice", "jarva-front9", "skogsbana", "jarva-back18"] as const;
export type CatalogCourseId = (typeof COURSE_CHOICES)[number];

const COURSES: ReadonlyMap<string, CourseDef> = new Map([
  ["practice", practiceCourse()],
  [JARVA_FRONT9.id, JARVA_FRONT9],
  [SKOGSBANA.id, SKOGSBANA],
  [JARVA_BACK18.id, JARVA_BACK18],
]);

export function resolveCourseDef(id: string | undefined): CourseDef {
  if (id && COURSES.has(id)) return COURSES.get(id)!;
  return practiceCourse();
}

export function isCatalogCourseId(id: string): id is CatalogCourseId {
  return (COURSE_CHOICES as readonly string[]).includes(id);
}

export function courseWind(course: CourseDef): WindVec {
  return course.wind ?? NO_WIND;
}

export function nextCatalogCourseId(id: CatalogCourseId): CatalogCourseId {
  const index = COURSE_CHOICES.indexOf(id);
  return COURSE_CHOICES[(index + 1) % COURSE_CHOICES.length]!;
}
