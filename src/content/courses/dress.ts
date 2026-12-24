import { courseWorldFromHoles, treeTunnel } from "@/content/courses/build";
import { aimDegreesToward, fairwayPath } from "@/content/courses/geometry";
import type { CourseDef, HoleDef, HoleTree, WorldPoint } from "@/content/courses/types";

export type DressOpts = {
  /** Sidavstånd från fairway-mitt i meter. */
  flankM: number;
  /** Extra dungar utanför tunneln. */
  extra: number;
  rCm: number;
};

const TEE_KEEP_M = 9;
const BASKET_KEEP_M = 8;
const PATH_KEEP_M = 4;
const TREE_GAP_M = 3.2;

function dist(a: WorldPoint, b: WorldPoint): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function distToSegment(p: WorldPoint, a: WorldPoint, b: WorldPoint): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len2 = dx * dx + dy * dy;
  if (len2 === 0) return dist(p, a);
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / len2));
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
}

function inWater(p: WorldPoint, hole: HoleDef): boolean {
  return hole.water.some(
    (pond) => p.x >= pond.x && p.x <= pond.x + pond.w && p.y >= pond.y && p.y <= pond.y + pond.h,
  );
}

function nearPlayLine(p: WorldPoint, hole: HoleDef, pxPerMeter: number, keepM: number): boolean {
  const keep = keepM * pxPerMeter;
  const fairway = fairwayPath(hole.tee, hole.basket, hole.fairway);
  for (let i = 1; i < fairway.length; i += 1) {
    if (distToSegment(p, fairway[i - 1]!, fairway[i]!) < keep) return true;
  }
  for (let i = 1; i < hole.pathToNext.length; i += 1) {
    if (distToSegment(p, hole.pathToNext[i - 1]!, hole.pathToNext[i]!) < PATH_KEEP_M * pxPerMeter) {
      return true;
    }
  }
  return false;
}

function acceptTree(
  tree: HoleTree,
  hole: HoleDef,
  placed: readonly HoleTree[],
  pxPerMeter: number,
  world?: { w: number; h: number },
): boolean {
  if (world) {
    if (tree.x < 12 || tree.y < 16 || tree.x > world.w - 12 || tree.y > world.h - 12) return false;
  }
  if (dist(tree, hole.tee) < TEE_KEEP_M * pxPerMeter) return false;
  if (dist(tree, hole.basket) < BASKET_KEEP_M * pxPerMeter) return false;
  if (nearPlayLine(tree, hole, pxPerMeter, 8)) return false;
  if (inWater(tree, hole)) return false;
  return placed.every((other) => dist(tree, other) >= TREE_GAP_M * pxPerMeter);
}

function extraClump(
  hole: HoleDef,
  pxPerMeter: number,
  bearing: number,
  extra: number,
  rCm: number,
): HoleTree[] {
  const trees: HoleTree[] = [];
  const spots: ReadonlyArray<{ frac: number; lateralM: number; side: 1 | -1 }> = [
    { frac: 0.18, lateralM: 18, side: 1 },
    { frac: 0.18, lateralM: 18, side: -1 },
    { frac: 0.82, lateralM: 16, side: 1 },
    { frac: 0.82, lateralM: 16, side: -1 },
    { frac: 0.5, lateralM: 22, side: 1 },
    { frac: 0.5, lateralM: 22, side: -1 },
  ];
  for (let i = 0; i < extra && i < spots.length; i += 1) {
    const spot = spots[i]!;
    const along: WorldPoint = {
      x: Math.round(hole.tee.x + (hole.basket.x - hole.tee.x) * spot.frac),
      y: Math.round(hole.tee.y + (hole.basket.y - hole.tee.y) * spot.frac),
    };
    const rad = ((bearing + 90 * spot.side) * Math.PI) / 180;
    trees.push({
      x: along.x + Math.round(Math.cos(rad) * spot.lateralM * pxPerMeter),
      y: along.y + Math.round(Math.sin(rad) * spot.lateralM * pxPerMeter),
      rCm: rCm + ((i * 7) % 20),
    });
  }
  return trees;
}

/** Fyll hålet med skogskanter utan att täcka tee, korg eller fairway. */
export function dressHoleTrees(
  hole: HoleDef,
  pxPerMeter: number,
  opts: DressOpts,
  world?: { w: number; h: number },
): HoleTree[] {
  const trees = [...hole.trees];
  const bearing = aimDegreesToward(hole.tee, hole.basket);
  const count = Math.max(3, Math.round(hole.lengthM / 16));
  for (const tree of treeTunnel(hole.tee, hole.basket, count, opts.flankM, bearing, pxPerMeter, opts.rCm)) {
    if (acceptTree(tree, hole, trees, pxPerMeter, world)) trees.push(tree);
  }
  for (const tree of extraClump(hole, pxPerMeter, bearing, opts.extra, opts.rCm)) {
    if (acceptTree(tree, hole, trees, pxPerMeter, world)) trees.push(tree);
  }
  return trees;
}

export function dressCourse(course: CourseDef, opts: DressOpts, keepWorld = false): CourseDef {
  const holes = course.holes.map((hole) => ({
    ...hole,
    trees: dressHoleTrees(hole, course.pxPerMeter, opts, keepWorld ? course.world : undefined),
  }));
  return {
    ...course,
    holes,
    world: keepWorld ? course.world : courseWorldFromHoles(holes),
  };
}
