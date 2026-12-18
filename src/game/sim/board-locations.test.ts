import { expect, test } from "vitest";
import { COURSE_CHOICES, resolveCourseDef } from "@/content/courses/catalog";
import { courseWalkBounds, inPond } from "../phaser/worldArt";
import { roundBoard } from "./round-board";
import { walkTo } from "./walkbounds";

test.each(COURSE_CHOICES)("%s har fri väg från sista korgen till tavlan", id => {
  const course = resolveCourseDef(id);
  const last = course.holes[course.holes.length - 1]!;
  const board = roundBoard(course);
  const cm = 100 / course.pxPerMeter;
  const goal = { x: board.x * cm, y: board.y * cm };
  expect(walkTo({ x: last.basket.x * cm, y: last.basket.y * cm }, goal, courseWalkBounds(course))).toEqual(goal);
  expect(inPond(board.x, board.y, course.holes.flatMap(h => h.water))).toBe(false);
  expect(board.x + 30).toBeLessThan(course.world.w);
  expect(last.trees.every(tree => Math.hypot(tree.x - board.x, tree.y - board.y) > 12)).toBe(true);
});
