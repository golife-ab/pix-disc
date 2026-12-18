import { describe, expect, test } from "vitest";
import { FAIRWAY, PUTTER } from "@/content/discs";
import { isPutt, puttPower, simulateThrow, type ThrowInput } from "./flight";

function putt(distanceCm: number, overrides: Partial<ThrowInput> = {}): ThrowInput {
  return {
    x: 0, y: 0, aimDegrees: 0, hyzer: 0, nose: 0,
    power: puttPower(distanceCm), disc: PUTTER, wind: { x: 0, y: 0 },
    field: { basket: { x: distanceCm, y: 0, r: 200, maxZ: 150 } },
    ...overrides,
  };
}

describe("putt och kedjor", () => {
  test("båda cirklarna använder låga puttar, snabbare discar kan kastas vanligt", () => {
    expect(isPutt(putt(2000))).toBe(true);
    expect(isPutt(putt(2001))).toBe(false);
    expect(isPutt(putt(500, { disc: FAIRWAY }))).toBe(false);
  });

  test.each([30, 100, 300, 500, 1000, 1500, 2000])("rak putt från %i cm fångas och sjunker i korgen", (x) => {
    const input = putt(x);
    const flight = simulateThrow(input);
    expect(flight.outcome).toBe("basket");
    expect(Math.max(...flight.samples.map(s => s.z))).toBeLessThan(175);
    expect(flight.samples.at(-1)).toEqual({ x, y: 0, z: 90 });
    expect(simulateThrow(input)).toEqual(flight);
  });

  test("en missad kort putt stannar nära, en miss på dryga metern räknas inte", () => {
    const short = simulateThrow(putt(300, { aimDegrees: 30 }));
    expect(short.outcome).toBe("ground");
    expect(Math.hypot(short.landing.x, short.landing.y)).toBeLessThan(550);
    expect(simulateThrow(putt(1000, { aimDegrees: 7 })).outcome).toBe("ground");
  });

  test("ingen gratis träff för stillastående disc eller kast bort från korgen", () => {
    expect(simulateThrow(putt(40, { power: 0 })).outcome).toBe("ground");
    expect(simulateThrow(putt(40, { aimDegrees: 180 })).outcome).toBe("ground");
  });

  test("för låg, för hög och för svag putt missar", () => {
    expect(simulateThrow(putt(1000, { nose: -1 })).outcome).toBe("ground");
    expect(simulateThrow(putt(1000, { nose: 1 })).outcome).toBe("ground");
    expect(simulateThrow(putt(1000, { power: 20 })).outcome).toBe("ground");
  });

  test("första hindret vinner, även när kontakterna sker inom samma tick", () => {
    const input = putt(1000);
    // Kronan lyfts 120 cm och breddas till radie 140. Kedjorna börjar vid x=940.
    for (const [x, expected] of [[1079, "tree"], [1081, "basket"]] as const) {
      const field = { ...input.field, trees: [{ x, y: 120, r: 90 }] };
      expect(simulateThrow({ ...input, field }).outcome).toBe(expected);
    }
  });
});
