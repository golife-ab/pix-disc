import type { CourseDef, WorldPoint } from "@/content/courses/types";

// The interaction point is in front of the board. Leave room for the practice shed.
export function roundBoard(course: CourseDef): WorldPoint {
  const { x, y } = course.holes[course.holes.length - 1]!.basket;
  return { x: x + (course.id === "practice" ? 96 : 64), y };
}
