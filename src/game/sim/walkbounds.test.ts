import { describe, expect, test } from "vitest";
import { FAIRWAY } from "@/content/discs";
import { PRACTICE, practiceFieldCm } from "@/content/courses/practice";
import { JARVA_FRONT9 } from "@/content/courses/jarva-front9";
import { holeFieldCm } from "@/content/courses/field";
import { simulateThrow } from "@/game/sim/flight";
import { resolveFlightRest } from "@/game/sim/flight-resolve";
import { createGroup, recordPlayerThrow } from "@/game/sim/group";
import { canRetrieve, canThrowFrom } from "@/game/sim/throwgate";
import {
  clampToWalkBounds,
  walkBoundsFromWorld,
  type WalkBounds,
} from "@/game/sim/walkbounds";

function toCm(px: number, ppm: number) {
  return Math.round((px * 100) / ppm);
}

function closestWalk(lie: { x: number; y: number }, bounds: WalkBounds) {
  return clampToWalkBounds(lie, bounds);
}

describe("walkbounds", () => {
  test("clampToWalkBounds snäpper till kanten", () => {
    const bounds = { minX: 200, minY: 200, maxX: 1000, maxY: 800 };
    expect(clampToWalkBounds({ x: -50, y: 500 }, bounds)).toEqual({ x: 200, y: 500 });
    expect(clampToWalkBounds({ x: 2000, y: -10 }, bounds)).toEqual({ x: 1000, y: 200 });
  });

  test("practice: hårda kast utanför världsn blir nåbara efter resolve", () => {
    const field = practiceFieldCm();
    const ppm = PRACTICE.pxPerMeter;
    const tee = { x: toCm(PRACTICE.tee.x, ppm), y: toCm(PRACTICE.tee.y, ppm) };
    const basket = { x: toCm(PRACTICE.basket.x, ppm), y: toCm(PRACTICE.basket.y, ppm) };
    const bounds = walkBoundsFromWorld(PRACTICE.world, ppm);
    const aims = [0, 45, 90, 135, 180, 225, 270, 315];

    for (const aim of aims) {
      let group = createGroup(["Anton"], tee, basket, 3, { playerIds: ["u1"] });
      group = recordPlayerThrow(group, "u1");
      const flight = simulateThrow({
        x: tee.x,
        y: tee.y,
        aimDegrees: aim,
        hyzer: 0,
        nose: 0,
        power: 100,
        disc: FAIRWAY,
        wind: { x: 0, y: 0 },
        field,
      });
      const rest = resolveFlightRest(group, "u1", flight, tee, basket, { walkBounds: bounds });
      if (rest.discInBasket) continue;
      if (rest.obMark) {
        const atDisc = closestWalk(rest.discCm, bounds);
        expect(canRetrieve(atDisc, rest.discCm, rest.obMark, rest.obRetrieved)).toBe(true);
        const atMark = closestWalk(rest.obMark, bounds);
        expect(canThrowFrom(atMark, rest.discCm, rest.obMark, true)).toBe(true);
      } else {
        const walk = closestWalk(rest.discCm, bounds);
        expect(canThrowFrom(walk, rest.discCm, null, true)).toBe(true);
      }
    }
  });

  test("järva front9: tee-kast soft-lockar inte vid världskanten", () => {
    const ppm = JARVA_FRONT9.pxPerMeter;
    const bounds = walkBoundsFromWorld(JARVA_FRONT9.world, ppm);
    const aims = [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330];

    for (const hole of JARVA_FRONT9.holes) {
      const field = holeFieldCm(hole, ppm);
      const tee = { x: toCm(hole.tee.x, ppm), y: toCm(hole.tee.y, ppm) };
      const basket = { x: toCm(hole.basket.x, ppm), y: toCm(hole.basket.y, ppm) };
      for (const aim of aims) {
        let group = createGroup(["Anton"], tee, basket, hole.par, { playerIds: ["u1"] });
        group = recordPlayerThrow(group, "u1");
        const flight = simulateThrow({
          x: tee.x,
          y: tee.y,
          aimDegrees: aim,
          hyzer: 0,
          nose: -0.5,
          power: 100,
          disc: FAIRWAY,
          wind: { x: 0, y: 0 },
          field,
        });
        const rest = resolveFlightRest(group, "u1", flight, tee, basket, { walkBounds: bounds });
        if (rest.discInBasket) continue;
        if (rest.obMark) {
          const atDisc = closestWalk(rest.discCm, bounds);
          expect(
            canRetrieve(atDisc, rest.discCm, rest.obMark, rest.obRetrieved),
            `h${hole.number} aim ${aim} retrieve`,
          ).toBe(true);
          const atMark = closestWalk(rest.obMark, bounds);
          expect(
            canThrowFrom(atMark, rest.discCm, rest.obMark, true),
            `h${hole.number} aim ${aim} throw`,
          ).toBe(true);
        } else {
          const walk = closestWalk(rest.discCm, bounds);
          expect(canThrowFrom(walk, rest.discCm, null, true), `h${hole.number} aim ${aim}`).toBe(
            true,
          );
        }
      }
    }
  });
});
