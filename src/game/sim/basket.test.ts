import { expect, test } from "vitest";
import { overlapsBasket } from "@/game/sim/basket";

test("disc i korgen när den överlappar korgen", () => {
  expect(overlapsBasket({ x: 40, y: 0 }, { x: 0, y: 0 }, 100)).toBe(true);
  expect(overlapsBasket({ x: 100, y: 0 }, { x: 0, y: 0 }, 100)).toBe(true);
  expect(overlapsBasket({ x: 101, y: 0 }, { x: 0, y: 0 }, 100)).toBe(false);
  expect(overlapsBasket({ x: 80, y: 80 }, { x: 0, y: 0 }, 100)).toBe(false);
});
