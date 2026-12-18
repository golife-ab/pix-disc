import { describe, expect, test } from "vitest";
import { FAIRWAY, MID, PUTTER } from "@/content/discs";
import { simulateThrow, type ThrowInput } from "@/game/sim/flight";

const NEUTRAL = { speed: 7, glide: 5, turn: 0, fade: 0 };
const UNDERSTABLE = { speed: 7, glide: 5, turn: -2, fade: 1 };
const OVERSTABLE = { speed: 7, glide: 4, turn: 0, fade: 3 };

function throwFrom(partial: Partial<ThrowInput> & Pick<ThrowInput, "aimDegrees" | "power" | "disc">): ThrowInput {
  return {
    x: 0,
    y: 0,
    hyzer: 0,
    nose: 0,
    wind: { x: 0, y: 0 },
    ...partial,
  };
}

function peakZ(flight: { samples: Array<{ z: number }> }): number {
  return flight.samples.reduce((max, sample) => Math.max(max, sample.z), 0);
}

function distance(x: number, y: number): number {
  return Math.hypot(x, y);
}

describe("kast", () => {
  test("platt kast med neutral disc landar längs siktet", () => {
    const cases = [
      { aimDegrees: 0, axis: "y" as const, forward: "x" as const, sign: 1 },
      { aimDegrees: 90, axis: "x" as const, forward: "y" as const, sign: 1 },
      { aimDegrees: 180, axis: "y" as const, forward: "x" as const, sign: -1 },
      { aimDegrees: 270, axis: "x" as const, forward: "y" as const, sign: -1 },
    ];

    for (const item of cases) {
      const flight = simulateThrow(
        throwFrom({ aimDegrees: item.aimDegrees, power: 80, disc: NEUTRAL }),
      );
      expect(flight.landing[item.axis]).toBe(0);
      expect(flight.landing[item.forward] * item.sign).toBeGreaterThan(0);
    }
  });

  test("hyzer och anhyzer böjer åt varsitt håll", () => {
    const base = { aimDegrees: 0, power: 80, disc: FAIRWAY };
    const flat = simulateThrow(throwFrom({ ...base, hyzer: 0 }));
    const hyzer = simulateThrow(throwFrom({ ...base, hyzer: 1 }));
    const anhyzer = simulateThrow(throwFrom({ ...base, hyzer: -1 }));

    expect(hyzer.landing.y).toBeLessThan(flat.landing.y);
    expect(anhyzer.landing.y).toBeGreaterThan(flat.landing.y);
    expect(hyzer.landing.x).toBeGreaterThan(0);
    expect(anhyzer.landing.x).toBeGreaterThan(0);
    // Release angle must move the path — not cosmetic-only.
    expect(flat.landing.y - hyzer.landing.y).toBeGreaterThan(400);
    expect(anhyzer.landing.y - flat.landing.y).toBeGreaterThan(400);
  });

  test("RHBH: understable turn höger tidigt sedan fade vänster (S-kurva)", () => {
    const fairway = simulateThrow(throwFrom({ aimDegrees: 0, power: 90, disc: FAIRWAY }));
    const flippy = simulateThrow(throwFrom({ aimDegrees: 0, power: 90, disc: UNDERSTABLE }));
    const fairYs = fairway.samples.map((s) => s.y);
    const flipYs = flippy.samples.map((s) => s.y);
    const fairPeak = Math.max(...fairYs);
    const flipPeak = Math.max(...flipYs);
    // Aim +x: +y is RHBH right (turn), then fade left of the apex.
    expect(fairYs[Math.floor(fairYs.length * 0.2)]!).toBeGreaterThan(0);
    expect(fairPeak).toBeGreaterThan(0);
    expect(fairYs.indexOf(fairPeak)).toBeLessThan(fairYs.length - 5);
    expect(fairway.landing.y).toBeLessThan(fairPeak);
    // Flippy mold turns harder right before (or without fully) fading back.
    expect(flipPeak).toBeGreaterThan(fairPeak);
    expect(flipYs[Math.floor(flipYs.length * 0.25)]!).toBeGreaterThan(0);
  });

  test("RHBH: hyzer mer vänster, anhyzer mer höger / S-kurva", () => {
    const base = { aimDegrees: 0, power: 90, disc: FAIRWAY };
    const flat = simulateThrow(throwFrom({ ...base, hyzer: 0 }));
    const hyzer = simulateThrow(throwFrom({ ...base, hyzer: 0.8 }));
    const anhyzer = simulateThrow(throwFrom({ ...base, hyzer: -0.8 }));
    const mildAnhyzer = simulateThrow(throwFrom({ ...base, hyzer: -0.35 }));
    expect(hyzer.landing.y).toBeLessThan(flat.landing.y);
    expect(anhyzer.landing.y).toBeGreaterThan(flat.landing.y);
    // Mild anhyzer: more right than flat, and path peaks before a fade-back when possible.
    expect(mildAnhyzer.landing.y).toBeGreaterThan(flat.landing.y);
    expect(mildAnhyzer.landing.y).toBeLessThan(anhyzer.landing.y);
    const peak = Math.max(...mildAnhyzer.samples.map((s) => s.y));
    expect(peak).toBeGreaterThan(0);
    expect(peak).toBeGreaterThanOrEqual(mildAnhyzer.landing.y);
  });

  test("RHBH: flight numbers styr turn/fade för putter/mid/fairway", () => {
    const putter = simulateThrow(throwFrom({ aimDegrees: 0, power: 85, disc: PUTTER }));
    const mid = simulateThrow(throwFrom({ aimDegrees: 0, power: 85, disc: MID }));
    const fairway = simulateThrow(throwFrom({ aimDegrees: 0, power: 85, disc: FAIRWAY }));
    const over = simulateThrow(throwFrom({ aimDegrees: 0, power: 85, disc: OVERSTABLE }));
    // Stable putter stays near the line; overstable finishes left of understable mid/fairway apex.
    expect(Math.abs(putter.landing.y)).toBeLessThan(500);
    expect(Math.max(...fairway.samples.map((s) => s.y))).toBeGreaterThan(
      Math.max(...putter.samples.map((s) => s.y)),
    );
    expect(over.landing.y).toBeLessThan(mid.landing.y);
  });

  test("hårdhet 100 går längre än hårdhet 20", () => {
    const hard = simulateThrow(throwFrom({ aimDegrees: 0, power: 100, disc: FAIRWAY }));
    const soft = simulateThrow(throwFrom({ aimDegrees: 0, power: 20, disc: FAIRWAY }));

    expect(distance(hard.landing.x, hard.landing.y)).toBeGreaterThan(
      distance(soft.landing.x, soft.landing.y),
    );
  });

  test("samma indata ger samma landning två gånger", () => {
    const input = throwFrom({
      x: 1200,
      y: -400,
      aimDegrees: 37,
      hyzer: -0.4,
      nose: 0.3,
      power: 73,
      disc: FAIRWAY,
    });

    expect(simulateThrow(input)).toEqual(simulateThrow(input));
  });

  test("näsa upp toppar högre och landar kortare än näsa ner", () => {
    const base = { aimDegrees: 0, power: 80, disc: FAIRWAY };
    const up = simulateThrow(throwFrom({ ...base, nose: 1 }));
    const flat = simulateThrow(throwFrom({ ...base, nose: 0 }));
    const down = simulateThrow(throwFrom({ ...base, nose: -1 }));

    expect(peakZ(up)).toBeGreaterThan(peakZ(flat));
    expect(peakZ(flat)).toBeGreaterThan(peakZ(down));
    expect(distance(up.landing.x, up.landing.y)).toBeLessThan(distance(flat.landing.x, flat.landing.y));
    expect(distance(down.landing.x, down.landing.y)).toBeLessThan(distance(flat.landing.x, flat.landing.y) * 1.15);
    expect(up.landing.x).toBeGreaterThan(0);
    expect(down.landing.x).toBeGreaterThan(0);
  });

  test("saknad nosvinkel räknas som platt näsa", () => {
    const withZero = throwFrom({ aimDegrees: 0, power: 80, disc: FAIRWAY, nose: 0 });
    const omitted = { ...withZero };
    delete omitted.nose;

    expect(simulateThrow(omitted)).toEqual(simulateThrow(withZero));
  });

  test("hyzer böjer fortfarande med näsa upp", () => {
    const hyzer = simulateThrow(
      throwFrom({ aimDegrees: 0, power: 80, disc: FAIRWAY, hyzer: 1, nose: 0.6 }),
    );
    expect(hyzer.landing.y).toBeLessThan(0);
    expect(hyzer.landing.x).toBeGreaterThan(0);
  });

  test("höjden börjar över noll och landningen är på marken", () => {
    const flight = simulateThrow(throwFrom({ aimDegrees: 0, power: 70, disc: FAIRWAY }));

    expect(flight.samples[0]?.z).toBeGreaterThan(0);
    expect(flight.samples.at(-1)?.z).toBe(0);
    expect(flight.landing).toEqual({
      x: flight.samples.at(-1)?.x,
      y: flight.samples.at(-1)?.y,
    });
    expect(flight.samples.some((sample) => sample.z > 0)).toBe(true);
  });

  test("motvind landar kortare och medvind längre längs siktet", () => {
    const base = { aimDegrees: 0, power: 80, disc: FAIRWAY };
    const calm = simulateThrow(throwFrom({ ...base, wind: { x: 0, y: 0 } }));
    const head = simulateThrow(throwFrom({ ...base, wind: { x: -8, y: 0 } }));
    const tail = simulateThrow(throwFrom({ ...base, wind: { x: 8, y: 0 } }));

    expect(head.landing.x).toBeLessThan(calm.landing.x);
    expect(tail.landing.x).toBeGreaterThan(calm.landing.x);
  });

  test("sidvind flyttar landningen åt vindens håll", () => {
    const base = { aimDegrees: 0, power: 80, disc: NEUTRAL };
    const calm = simulateThrow(throwFrom({ ...base, wind: { x: 0, y: 0 } }));
    const cross = simulateThrow(throwFrom({ ...base, wind: { x: 0, y: 6 } }));

    expect(calm.landing.y).toBe(0);
    expect(cross.landing.y).toBeGreaterThan(0);
    expect(cross.landing.x).toBeGreaterThan(0);
  });

  test("samma vind ger samma landning två gånger", () => {
    const input = throwFrom({
      aimDegrees: 12,
      power: 77,
      disc: FAIRWAY,
      hyzer: 0.2,
      wind: { x: -3, y: 5 },
    });
    expect(simulateThrow(input)).toEqual(simulateThrow(input));
  });
});

test("lägre kast ger flackare nedslag och längre studs vid samma kraft", () => {
  const flights = [-1, 0, 1].map(height => simulateThrow(throwFrom({
    height, aimDegrees: 0, power: 72, disc: FAIRWAY,
  })));
  const [low, normal, high] = flights.map(f => {
    const impact = f.samples.findIndex(s => s.z === 0);
    expect(impact).toBeGreaterThan(0);
    const first = f.samples[impact]!;
    return {
      peak: peakZ(f),
      skip: Math.hypot(f.landing.x - first.x, f.landing.y - first.y),
      bounce: Math.max(...f.samples.slice(impact).map(s => s.z)),
    };
  });
  expect(low!.peak).toBeLessThan(normal!.peak);
  expect(normal!.peak).toBeLessThan(high!.peak);
  expect(low!.skip).toBeGreaterThan(normal!.skip);
  expect(normal!.skip).toBeGreaterThan(high!.skip);
  expect(low!.bounce).toBeGreaterThan(normal!.bounce);
  expect(normal!.bounce).toBeGreaterThan(high!.bounce);
});

test("en studs kan träffa en stam men får inte rädda en vattenlandning", () => {
  const input = throwFrom({ height: -1, aimDegrees: 0, power: 80, disc: NEUTRAL });
  const flight = simulateThrow(input);
  const x = flight.samples.find(s => !s.z)!.x;
  const water = [{ x: x - 5, y: -50, w: 100, h: 100 }];
  const trees = [{ x: x + 250, y: 0, r: 100 }];
  expect(simulateThrow({ ...input, field: { trees } }).outcome).toBe("tree");
  const wet = simulateThrow({ ...input, field: { water, trees } });
  expect(wet.outcome).toBe("water");
  expect(wet.landing.x).toBe(x);
});
