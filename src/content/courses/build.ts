import { holeLengthM, pointAtBearing } from "@/content/courses/geometry";
import type { CourseDef, HoleDef, HoleTree, WorldPoint } from "@/content/courses/types";

export function ftToM(ft: number): number {
  return Math.round(ft * 0.3048);
}

export function makeHole(
  number: number,
  lengthFt: number,
  tee: WorldPoint,
  basketBearingDeg: number,
  notes: string,
  pxPerMeter: number,
  opts: {
    fairway?: ReadonlyArray<WorldPoint>;
    trees?: ReadonlyArray<HoleTree>;
    obX?: number | null;
    water?: HoleDef["water"];
    pathToNext?: HoleDef["pathToNext"];
    par?: number;
  } = {},
): HoleDef {
  const basket = pointAtBearing(tee, ftToM(lengthFt), basketBearingDeg, pxPerMeter);
  return {
    number,
    name: `HÅL ${number}`,
    par: opts.par ?? 3,
    lengthM: holeLengthM(tee, basket, pxPerMeter),
    tee,
    basket,
    fairway: opts.fairway ?? [],
    trees: opts.trees ?? [],
    obX: opts.obX ?? null,
    water: opts.water ?? [],
    pathToNext: opts.pathToNext ?? [],
    notes,
  };
}

/** Doglegpunkt ungefär `frac` längs tee→korg, plus lateral offset i meter. */
export function dogleg(
  tee: WorldPoint,
  basket: WorldPoint,
  frac: number,
  offsetM: number,
  offsetBearingDeg: number,
  pxPerMeter: number,
): WorldPoint {
  const along: WorldPoint = {
    x: Math.round(tee.x + (basket.x - tee.x) * frac),
    y: Math.round(tee.y + (basket.y - tee.y) * frac),
  };
  return pointAtBearing(along, offsetM, offsetBearingDeg, pxPerMeter);
}

/** Tunnel of trees flanking a fairway. */
export function treeTunnel(
  tee: WorldPoint,
  basket: WorldPoint,
  count: number,
  lateralM: number,
  bearingDeg: number,
  pxPerMeter: number,
  rCm = 140,
): HoleTree[] {
  const trees: HoleTree[] = [];
  for (let i = 1; i <= count; i += 1) {
    const frac = i / (count + 1);
    const left = dogleg(tee, basket, frac, lateralM, bearingDeg + 90, pxPerMeter);
    const right = dogleg(tee, basket, frac, lateralM, bearingDeg - 90, pxPerMeter);
    trees.push({ ...left, rCm }, { ...right, rCm });
  }
  return trees;
}

export function linkHolePaths(holes: HoleDef[]): void {
  for (let i = 0; i < holes.length - 1; i += 1) {
    const current = holes[i]!;
    const next = holes[i + 1]!;
    current.pathToNext = [
      current.basket,
      {
        x: Math.round((current.basket.x + next.tee.x) / 2),
        y: Math.round((current.basket.y + next.tee.y) / 2),
      },
      next.tee,
    ];
  }
}

export function courseWorldFromHoles(holes: readonly HoleDef[]): CourseDef["world"] {
  const maxX = Math.max(
    ...holes.flatMap((h) => [
      h.tee.x,
      h.basket.x,
      h.obX ?? 0,
      ...h.fairway.map((p) => p.x),
      ...h.trees.map((t) => t.x),
      ...h.pathToNext.map((p) => p.x),
    ]),
  );
  const maxY = Math.max(
    ...holes.flatMap((h) => [
      h.tee.y,
      h.basket.y,
      ...h.fairway.map((p) => p.y),
      ...h.trees.map((t) => t.y),
      ...h.pathToNext.map((p) => p.y),
    ]),
  );
  const minY = Math.min(
    ...holes.flatMap((h) => [h.tee.y, h.basket.y, ...h.fairway.map((p) => p.y)]),
  );
  return {
    w: Math.max(2048, maxX + 120),
    h: Math.max(720, maxY - Math.min(0, minY) + 160),
  };
}
