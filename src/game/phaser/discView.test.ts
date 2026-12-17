import { describe, expect, test } from "vitest";
import { FAIRWAY } from "@/content/discs";
import {
  bendSignFromSamples,
  DISC_COLORS,
  discColorsFor,
  discFlightPose,
  discRows,
  discTiltFrom,
  headingFromDelta,
  headingFromSamples,
  snapHeadingDeg,
  REST_DISC_VIEW,
  resetDiscSpriteRotation,
} from "@/game/phaser/discView";
import { paintDisc } from "@/game/phaser/sprites";
import { simulateThrow } from "@/game/sim/flight";

function cells(rows: string[], ch: string): Array<{ x: number; y: number }> {
  const found: Array<{ x: number; y: number }> = [];
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x += 1) {
      if (row[x] === ch) found.push({ x, y });
    }
  });
  return found;
}

function centroid(points: Array<{ x: number; y: number }>): { x: number; y: number } {
  const n = points.length;
  if (n === 0) throw new Error("Inga pixlar.");
  const sum = points.reduce(
    (acc, p) => ({ x: acc.x + p.x, y: acc.y + p.y }),
    { x: 0, y: 0 },
  );
  return { x: sum.x / n, y: sum.y / n };
}

function occupiedHeight(rows: string[]): number {
  const ys = rows
    .map((row, y) => (row.split("").some((ch) => ch !== ".") ? y : -1))
    .filter((y) => y >= 0);
  return (ys.at(-1) ?? 0) - (ys[0] ?? 0) + 1;
}

describe("discriktning", () => {
  test("delta 0 är +x, 90 är +y", () => {
    expect(headingFromDelta(10, 0)).toBe(0);
    expect(headingFromDelta(0, 10)).toBe(90);
    expect(headingFromDelta(-10, 0)).toBe(180);
    expect(headingFromDelta(0, -10)).toBe(270);
    expect(headingFromDelta(0, 0)).toBe(0);
  });

  test("snap till 45-grader, 359 blir öster", () => {
    expect(snapHeadingDeg(0)).toBe(0);
    expect(snapHeadingDeg(22)).toBe(0);
    expect(snapHeadingDeg(23)).toBe(45);
    expect(snapHeadingDeg(90)).toBe(90);
    expect(snapHeadingDeg(359)).toBe(0);
  });

  test("samples läser hastighet framåt, fallback om stilla", () => {
    const samples = [
      { x: 0, y: 0 },
      { x: 8, y: 0 },
      { x: 8, y: 8 },
    ];
    expect(headingFromSamples(samples, 0, 270)).toBe(0);
    expect(headingFromSamples(samples, 1, 270)).toBe(90);
    expect(headingFromSamples([{ x: 1, y: 1 }], 0, 180)).toBe(180);
  });
});

describe("hyzerlutning", () => {
  test("hyzer och anhyzer från vinkel, platt i dödzon", () => {
    expect(discTiltFrom(1)).toBe("hyzer");
    expect(discTiltFrom(-1)).toBe("anhyzer");
    expect(discTiltFrom(0)).toBe("flat");
    expect(discTiltFrom(0.1)).toBe("flat");
  });

  test("platt kast tar lutning från böjtecken", () => {
    expect(discTiltFrom(0, -1)).toBe("hyzer");
    expect(discTiltFrom(0, 1)).toBe("anhyzer");
    expect(discTiltFrom(0.5, 1)).toBe("hyzer");
  });

  test("hyzerböj ger negativt tecken mot +x", () => {
    const samples = [
      { x: 0, y: 0 },
      { x: 10, y: 0 },
      { x: 19, y: -3 },
    ];
    expect(bendSignFromSamples(samples, 1)).toBe(-1);
    const right = [
      { x: 0, y: 0 },
      { x: 10, y: 0 },
      { x: 19, y: 3 },
    ];
    expect(bendSignFromSamples(right, 1)).toBe(1);
  });
});

describe("disc-sprite", () => {
  test("vilande disc är platt mot öster", () => {
    expect(discFlightPose({ headingDeg: 0, hyzer: 0 })).toEqual(REST_DISC_VIEW);
  });

  test("stämpeln följer kastriktningen, inte baklänges", () => {
    const east = centroid(cells(discRows({ headingDeg: 0, tilt: "flat", spin: 0 }), "s"));
    const south = centroid(cells(discRows({ headingDeg: 90, tilt: "flat", spin: 0 }), "s"));
    const west = centroid(cells(discRows({ headingDeg: 180, tilt: "flat", spin: 0 }), "s"));
    const north = centroid(cells(discRows({ headingDeg: 270, tilt: "flat", spin: 0 }), "s"));
    expect(east.x).toBeGreaterThan(4);
    expect(south.y).toBeGreaterThan(4);
    expect(west.x).toBeLessThan(3);
    expect(north.y).toBeLessThan(3);
  });

  test("hyzer är plattare och låg kant till vänster om färden", () => {
    const flat = discRows({ headingDeg: 0, tilt: "flat", spin: 0 });
    const hyzerEast = discRows({ headingDeg: 0, tilt: "hyzer", spin: 0 });
    const anhyzerEast = discRows({ headingDeg: 0, tilt: "anhyzer", spin: 0 });
    expect(occupiedHeight(hyzerEast)).toBeLessThan(occupiedHeight(flat));
    expect(occupiedHeight(anhyzerEast)).toBeLessThan(occupiedHeight(flat));
    const hyzerLow = centroid(cells(hyzerEast, "d"));
    const anhyzerLow = centroid(cells(anhyzerEast, "d"));
    expect(hyzerLow.y).toBeLessThan(anhyzerLow.y);

    const hyzerSouth = discRows({ headingDeg: 90, tilt: "hyzer", spin: 0 });
    expect(centroid(cells(hyzerSouth, "d")).x).toBeGreaterThan(3.5);
  });

  test("spin byter highlight men behåller nos åt höger", () => {
    const a = discRows({ headingDeg: 0, tilt: "flat", spin: 0 }).join("\n");
    const b = discRows({ headingDeg: 0, tilt: "flat", spin: 1 }).join("\n");
    expect(a).not.toBe(b);
    expect(centroid(cells(discRows({ headingDeg: 0, tilt: "flat", spin: 1 }), "s")).x).toBeGreaterThan(4);
    expect(discFlightPose({ headingDeg: 10, hyzer: 0, tick: 0 }).spin).toBe(0);
    expect(discFlightPose({ headingDeg: 10, hyzer: 0, tick: 4 }).spin).toBe(1);
  });

  test("hyzerkast mot öster visar hyzer och nos åt +x i början", () => {
    const flight = simulateThrow({
      x: 0,
      y: 0,
      aimDegrees: 0,
      hyzer: 1,
      power: 80,
      disc: FAIRWAY,
      wind: { x: 0, y: 0 },
    });
    const heading = headingFromSamples(flight.samples, 2, 0);
    const pose = discFlightPose({
      headingDeg: heading,
      hyzer: 1,
      bendSign: bendSignFromSamples(flight.samples, 2),
      tick: 2,
    });
    expect(pose.tilt).toBe("hyzer");
    expect(pose.headingDeg === 0 || pose.headingDeg === 315).toBe(true);
    const stamp = centroid(cells(discRows(pose), "s"));
    expect(stamp.x).toBeGreaterThan(3.5);
  });

  test("paintDisc ritar stämpel i nosfärgen", () => {
    const pixels = new Map<string, string>();
    let fillStyle = "";
    const ctx = {
      canvas: { width: 8, height: 8 },
      clearRect() {},
      set fillStyle(value: string) {
        fillStyle = value;
      },
      get fillStyle() {
        return fillStyle;
      },
      fillRect(x: number, y: number) {
        pixels.set(`${String(x)},${String(y)}`, fillStyle);
      },
    };
    paintDisc(ctx as unknown as CanvasRenderingContext2D, {
      headingDeg: 0,
      tilt: "flat",
      spin: 0,
    });
    const stamp = cells(discRows({ headingDeg: 0, tilt: "flat", spin: 0 }), "s")[0];
    expect(stamp).toBeDefined();
    expect(pixels.get(`${String(stamp!.x)},${String(stamp!.y)}`)).toBe(DISC_COLORS.s);
  });

  test("varje mold har egen kropp- och stämpelfärg", () => {
    expect(discColorsFor("putter").r).toBe("#f4f1e4");
    expect(discColorsFor("putter").s).toBe("#243878");
    expect(discColorsFor("mid").r).toBe("#d49a18");
    expect(discColorsFor("fairway").r).toBe(DISC_COLORS.r);
    expect(discColorsFor("putter").r).not.toBe(discColorsFor("mid").r);
    expect(discColorsFor("mid").r).not.toBe(discColorsFor("fairway").r);
  });

  test("putterstämpel sitter närmare centrum än fairway", () => {
    const pose = { headingDeg: 0 as const, tilt: "flat" as const, spin: 0 as const };
    const fairway = centroid(cells(discRows(pose, "fairway"), "s"));
    const putter = centroid(cells(discRows(pose, "putter"), "s"));
    expect(putter.x).toBeLessThan(fairway.x);
  });

  test("paintDisc följer vald mold", () => {
    const pixels = new Map<string, string>();
    let fillStyle = "";
    const ctx = {
      canvas: { width: 8, height: 8 },
      clearRect() {},
      set fillStyle(value: string) {
        fillStyle = value;
      },
      get fillStyle() {
        return fillStyle;
      },
      fillRect(x: number, y: number) {
        pixels.set(`${String(x)},${String(y)}`, fillStyle);
      },
    };
    paintDisc(
      ctx as unknown as CanvasRenderingContext2D,
      { headingDeg: 0, tilt: "flat", spin: 0 },
      "mid",
    );
    const body = cells(discRows({ headingDeg: 0, tilt: "flat", spin: 0 }, "mid"), "r")[0];
    expect(body).toBeDefined();
    expect(pixels.get(`${String(body!.x)},${String(body!.y)}`)).toBe(discColorsFor("mid").r);
  });
});

describe("resetDiscSpriteRotation", () => {
  test("kraschar inte när disc-sprites saknas vid scenstart", () => {
    expect(() => resetDiscSpriteRotation(undefined, undefined)).not.toThrow();
  });

  test("nollar rotation när båda sprites finns", () => {
    const disc = {
      rotation: 1.2,
      setRotation(value: number) {
        this.rotation = value;
      },
    };
    const held = {
      rotation: 0.4,
      setRotation(value: number) {
        this.rotation = value;
      },
    };
    resetDiscSpriteRotation(disc, held);
    expect(disc.rotation).toBe(0);
    expect(held.rotation).toBe(0);
  });
});
