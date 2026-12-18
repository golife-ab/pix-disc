import { expect, test } from "vitest";
import { FAIRWAY } from "@/content/discs";
import { practiceCourse } from "@/content/courses/practice";
import { holeFieldCm } from "@/content/courses/field";
import { simulateThrow } from "./flight";
import { INITIAL, release } from "./skills";
import { bankLie } from "./water";
import { createGroup, playFromBank, recordPlayerThrow, turnPlayerId } from "./group";
import { resolveFlightRest } from "./flight-resolve";
const tee = { x: 4000, y: 8000 };
const basket = { x: 11000, y: 8000 };
const field = holeFieldCm(practiceCourse().holes[0]!, 4);
const bounds = { minX: 0, minY: 0, maxX: 20000, maxY: 20000 };

test("vatten ger en plikt och bara omkast behåller turen", () => {
  const flight = simulateThrow({
    ...tee, ...release(INITIAL, false, 30, 55, 0, 0), disc: FAIRWAY, field, wind: { x: 0, y: 0 },
  });
  expect(flight.outcome).toBe("water");
  const group = createGroup(["Ada", "Bo"], tee, basket, 3);
  const rest = resolveFlightRest(recordPlayerThrow(group, "p0"), "p0", flight, tee, basket);
  expect(rest.group.players[0]).toMatchObject({ strokes: 2, lie: tee });
  expect(turnPlayerId(rest.group)).toBe("p0");
  const bank = bankLie(flight.samples, field.water!, bounds, tee);
  expect(bank.y).toBe(8999);
  expect(bank.x).toBeGreaterThan(5500);
  const next = playFromBank(rest.group, "p0", bank);
  expect(turnPlayerId(next)).toBe("p1");
  expect(next.players[0]).toMatchObject({ strokes: 2, lie: bank });
  for (const choice of [rest.group, next]) {
    expect(recordPlayerThrow(choice, "p0").players[0]?.strokes).toBe(3);
  }
});

test("sista passagen till vatten avgör kanten, även bakom ett hinder", () => {
  const ponds = [{ x: 10, y: 0, w: 10, h: 20 }, { x: 50, y: 0, w: 80, h: 20 }];
  const samples = [0, 15, 30, 80, 90].map(x => ({ x, y: 10 }));
  expect(bankLie(samples, ponds, bounds, tee)).toEqual({ x: 49, y: 10 });
  const buildings = [{ minX: 41, maxX: 55, minY: 2, maxY: 18 }];
  expect(bankLie(samples, ponds, { ...bounds, buildings }, tee)).toEqual({ x: 41, y: 10 });
});
