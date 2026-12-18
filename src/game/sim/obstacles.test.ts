import { describe, expect, test } from "vitest";
import { FAIRWAY } from "@/content/discs";
import { simulateThrow, type ThrowInput } from "@/game/sim/flight";

function throwFrom(partial: Partial<ThrowInput> & { power?: number }): ThrowInput {
  return {
    x: 0,
    y: 0,
    aimDegrees: 0,
    hyzer: 0,
    nose: 0,
    power: 80,
    disc: FAIRWAY,
    wind: { x: 0, y: 0 },
    ...partial,
  };
}

describe("hinder i bestämd flykt", () => {
  test("korgträff med låg höjd avslutar flykten i korgen", () => {
    const plain = simulateThrow(throwFrom({}));
    const lowSample = plain.samples.find((sample) => sample.z <= 100);
    expect(lowSample).toBeDefined();

    const flight = simulateThrow(
      throwFrom({
        field: {
          basket: { x: lowSample!.x, y: lowSample!.y, r: 100, maxZ: lowSample!.z },
        },
      }),
    );

    expect(flight.outcome).toBe("basket");
    expect(flight.samples.length).toBeLessThan(plain.samples.length);
    const landing = flight.samples.at(-1);
    expect(landing?.x).toBe(lowSample!.x);
    expect(landing?.y).toBe(lowSample!.y);
  });

  test("disc över korgen på hög höjd passerar utan att fastna", () => {
    const plain = simulateThrow(throwFrom({}));
    const highSample = plain.samples[10];
    expect(highSample).toBeDefined();

    const flight = simulateThrow(
      throwFrom({
        field: {
          basket: { x: highSample!.x, y: highSample!.y, r: 100, maxZ: 150 },
        },
      }),
    );

    expect(flight.outcome).toBe("ground");
    expect(flight.samples.length).toBe(plain.samples.length);
  });

  test("träff i träd stoppar discen i planet med bounce-läge", () => {
    const plain = simulateThrow(throwFrom({}));
    const midSample = plain.samples[Math.floor(plain.samples.length / 2)];
    expect(midSample).toBeDefined();

    const tree = { x: midSample!.x, y: midSample!.y, r: 150 };
    const flight = simulateThrow(throwFrom({ field: { trees: [tree] } }));

    expect(flight.outcome).toBe("tree");
    expect(flight.samples.length).toBeLessThan(plain.samples.length);
    // Contact sample is on/near the canopy; final sample is the bounce lie outside.
    const contact = flight.samples.at(-2)!;
    const rest = flight.samples.at(-1)!;
    expect(rest.z).toBe(0);
    expect(flight.landing).toEqual({ x: rest.x, y: rest.y });
    const contactDist = Math.hypot(contact.x - tree.x, contact.y - tree.y);
    expect(contactDist).toBeLessThan(500);
    const lieDist = Math.hypot(flight.landing.x - tree.x, flight.landing.y - tree.y);
    expect(lieDist).toBeGreaterThan(tree.r);
  });

  test("omkast från trädläge soft-lockar inte i samma träd", () => {
    const plain = simulateThrow(throwFrom({}));
    const midSample = plain.samples[Math.floor(plain.samples.length / 2)];
    expect(midSample).toBeDefined();

    const tree = { x: midSample!.x, y: midSample!.y, r: 150 };
    const first = simulateThrow(throwFrom({ field: { trees: [tree] } }));
    expect(first.outcome).toBe("tree");

    const retry = simulateThrow(
      throwFrom({
        x: first.landing.x,
        y: first.landing.y,
        aimDegrees: 0,
        power: 90,
        field: { trees: [tree] },
      }),
    );
    // Must leave the origin tree; may hit another obstacle later, but not die on sample 0.
    expect(retry.samples.length).toBeGreaterThan(1);
    expect(retry.landing).not.toEqual(first.landing);
  });

  test("kast som startar inne i trädet får lämna kronan innan träff räknas", () => {
    const tree = { x: 0, y: 0, r: 200 };
    const flight = simulateThrow(
      throwFrom({
        x: 0,
        y: 0,
        aimDegrees: 0,
        power: 100,
        field: { trees: [tree] },
      }),
    );
    expect(flight.outcome).toBe("ground");
    expect(flight.landing.x).toBeGreaterThan(tree.r);
  });

  test("träd långt från linjen påverkar inte flykten", () => {
    const plain = simulateThrow(throwFrom({}));
    const flight = simulateThrow(
      throwFrom({ field: { trees: [{ x: 0, y: 3000, r: 150 }] } }),
    );

    expect(flight.outcome).toBe("ground");
    expect(flight.landing).toEqual(plain.landing);
  });

  test("träd mellan glesa steg träffas (ingen tunnel)", () => {
    // Authored tree sits on the +x line; canopy lift still overlaps a flat drive.
    const tree = { x: 2500, y: 120, r: 140 };
    const flight = simulateThrow(throwFrom({ power: 100, field: { trees: [tree] } }));
    expect(flight.outcome).toBe("tree");
    expect(flight.landing.x).toBeGreaterThan(0);
    expect(flight.samples.at(-1)?.z).toBe(0);
  });

  test("OB ger kastpunkt där discen gick ut och flykten fortsätter till marken", () => {
    const plain = simulateThrow(throwFrom({ power: 100 }));
    const flight = simulateThrow(throwFrom({ power: 100, field: { obLineX: 5000 } }));

    expect(flight.outcome).toBe("ob");
    expect(flight.obCrossing).toBeDefined();
    expect(flight.obCrossing!.x).toBeGreaterThan(5000);
    expect(flight.landing.x).toBeGreaterThan(flight.obCrossing!.x);
    expect(flight.landing).toEqual(plain.landing);
    expect(flight.samples.length).toBe(plain.samples.length);
  });

  test("kast som inte når OB-linjen är inte OB", () => {
    const flight = simulateThrow(throwFrom({ power: 50, field: { obLineX: 5000 } }));

    expect(flight.outcome).toBe("ground");
    expect(flight.obCrossing).toBeUndefined();
  });

  test("kast från OB-markeringen inåt är inte nytt OB", () => {
    const flight = simulateThrow(
      throwFrom({
        x: 5100,
        y: 0,
        aimDegrees: 180,
        power: 100,
        field: { obLineX: 5000 },
      }),
    );

    expect(flight.outcome).toBe("ground");
    expect(flight.obCrossing).toBeUndefined();
    expect(flight.landing.x).toBeLessThan(5000);
  });

  test("kast från OB-markeringen som stannar ute är fortfarande OB", () => {
    const flight = simulateThrow(
      throwFrom({
        x: 5100,
        y: 0,
        aimDegrees: 0,
        power: 80,
        field: { obLineX: 5000 },
      }),
    );

    expect(flight.outcome).toBe("ob");
    expect(flight.obCrossing).toEqual({ x: 5100, y: 0 });
    expect(flight.landing.x).toBeGreaterThan(5100);
  });

  test("obstacleen påverkar inte determinismen", () => {
    const input = throwFrom({
      power: 90,
      field: {
        trees: [{ x: 4000, y: 100, r: 120 }],
        obLineX: 6000,
        basket: { x: 2000, y: 40, r: 90, maxZ: 140 },
      },
    });

    expect(simulateThrow(input)).toEqual(simulateThrow(input));
  });

  test("landning i vatten ger water-utfall", () => {
    const plain = simulateThrow(throwFrom({ power: 80 }));
    const land = plain.landing;
    const flight = simulateThrow(
      throwFrom({
        power: 80,
        field: { water: [{ x: land.x - 50, y: land.y - 50, w: 200, h: 200 }] },
      }),
    );

    expect(flight.outcome).toBe("water");
    expect(flight.landing).toEqual(land);
  });

  test("vatten långt bort påverkar inte flykten", () => {
    const plain = simulateThrow(throwFrom({ power: 50 }));
    const flight = simulateThrow(
      throwFrom({
        power: 50,
        field: { water: [{ x: 20000, y: 20000, w: 400, h: 400 }] },
      }),
    );

    expect(flight.outcome).toBe("ground");
    expect(flight.landing).toEqual(plain.landing);
  });
});