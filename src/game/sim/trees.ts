/** Circle obstacle in the play plane (centimeters). */
export type TreeCircle = { x: number; y: number; r: number; minZ?: number; maxZ?: number };

export type Point = { x: number; y: number };

/** Walkers and low discs encounter the trunk. */
export function trunkRadiusCm(canopyRCm: number): number {
  return Math.max(28, Math.min(55, Math.round(canopyRCm * 0.35)));
}

// World coordinates are at the base. Sprite offsets only affect rendering.
export function flightTreeVolumes(trees: readonly TreeCircle[]): TreeCircle[] {
  return trees.flatMap(({ x, y, r }) => [
    { x, y, r: trunkRadiusCm(r) + 10, maxZ: 210 },
    { x, y, r, minZ: 210, maxZ: 520 },
    { x, y, r: Math.round(r * 0.65), minZ: 520, maxZ: 680 },
  ]);
}

export function insideTree(point: Point, tree: TreeCircle): boolean {
  const dx = point.x - tree.x;
  const dy = point.y - tree.y;
  return dx * dx + dy * dy <= tree.r * tree.r;
}

/**
 * Soft push-out: if the point overlaps any tree, slide it just past the rim.
 * Repeats so nested / clustered trunks cannot trap the player; if radial slides
 * still leave an overlap (overlapping canopies), escape along free directions.
 */
export function pushOutOfTrees(
  point: Point,
  trees: ReadonlyArray<TreeCircle>,
  iterations = 6,
): Point {
  let x = point.x;
  let y = point.y;
  for (let n = 0; n < iterations; n += 1) {
    let moved = false;
    for (const tree of trees) {
      if (tree.r <= 0) continue;
      const dx = x - tree.x;
      const dy = y - tree.y;
      const distSq = dx * dx + dy * dy;
      // Strictly outside (`r` counts as inside via `<=` in insideTree).
      const limit = tree.r + 1;
      if (distSq >= limit * limit) continue;
      const dist = Math.sqrt(distSq);
      if (dist < 1e-6) {
        x = tree.x + limit;
        y = tree.y;
      } else {
        const scale = limit / dist;
        x = tree.x + dx * scale;
        y = tree.y + dy * scale;
      }
      moved = true;
    }
    if (!moved) break;
  }
  if (trees.some((tree) => insideTree({ x, y }, tree))) {
    return escapeTreeCluster({ x, y }, trees);
  }
  return { x, y };
}

const ESCAPE_DIRS: ReadonlyArray<readonly [number, number]> = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
  [1, 1],
  [-1, 1],
  [1, -1],
  [-1, -1],
];

function escapeTreeCluster(point: Point, trees: ReadonlyArray<TreeCircle>): Point {
  for (let dist = 1; dist <= 240; dist += 1) {
    for (const [dx, dy] of ESCAPE_DIRS) {
      const len = Math.hypot(dx, dy);
      const candidate = {
        x: point.x + (dx / len) * dist,
        y: point.y + (dy / len) * dist,
      };
      if (trees.every((tree) => !insideTree(candidate, tree))) return candidate;
    }
  }
  return point;
}

/**
 * Rest lie after a canopy hit: place just outside so the next throw is not born
 * inside the same obstacle. `clearance` adds a small bounce-out.
 */
export function lieOutsideTree(hit: Point, tree: TreeCircle, clearance = 12): Point {
  const dx = hit.x - tree.x;
  const dy = hit.y - tree.y;
  const dist = Math.hypot(dx, dy);
  const out = tree.r + Math.max(1, clearance);
  if (dist < 1e-6) {
    return { x: Math.round(tree.x + out), y: Math.round(tree.y) };
  }
  const rim = {
    x: tree.x + (dx / dist) * out,
    y: tree.y + (dy / dist) * out,
  };
  const freed = pushOutOfTrees(rim, [{ ...tree, r: tree.r + 1 }], 2);
  return { x: Math.round(freed.x), y: Math.round(freed.y) };
}

export type TreeHit = {
  /** Sample index of the segment end (path truncates here, point replaces it). */
  sampleIndex: number;
  tree: TreeCircle;
  /** First contact on the canopy rim along the segment. */
  point: Point;
  /** 0…1 along previous→current sample. */
  t: number;
};

/**
 * First contact along a sample path, testing segments (not only sample points)
 * so high-speed steps cannot tunnel through a canopy.
 *
 * Trees that contain the throw origin stay inert until the disc exits them
 * (non-sticky), so a lie under/against a trunk cannot soft-lock every rethrow.
 */
export function findTreeHit(
  samples: ReadonlyArray<Point & { z?: number }>,
  trees: ReadonlyArray<TreeCircle>,
): TreeHit | null {
  if (!samples.length || !trees.length) return null;
  const contains = (p: Point & { z?: number }, tree: TreeCircle) =>
    (p.z ?? 0) >= (tree.minZ ?? 0) && (p.z ?? 0) <= (tree.maxZ ?? Infinity) && insideTree(p, tree);
  const armed = trees.map(tree => !contains(samples[0]!, tree));
  for (let i = 1; i < samples.length; i++) {
    const a = samples[i - 1]!, b = samples[i]!;
    const z = a.z ?? 0, dz = (b.z ?? 0) - z;
    let first: TreeHit | null = null;
    for (let j = 0; j < trees.length; j++) {
      const tree = trees[j]!;
      if (!armed[j]) {
        armed[j] = !contains(b, tree);
        continue;
      }
      const low = tree.minZ ?? 0, high = tree.maxZ ?? Infinity;
      if (Math.max(z, z + dz) < low || Math.min(z, z + dz) > high) continue;
      if (Math.min(a.x, b.x) > tree.x + tree.r || Math.max(a.x, b.x) < tree.x - tree.r ||
          Math.min(a.y, b.y) > tree.y + tree.r || Math.max(a.y, b.y) < tree.y - tree.r) continue;
      // Clip to the vertical band before intersecting its horizontal circle.
      const start = dz === 0 ? 0 : Math.max(0, ((dz > 0 ? low : high) - z) / dz);
      const end = dz === 0 ? 1 : Math.min(1, ((dz > 0 ? high : low) - z) / dz);
      const at = (t: number) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
      const entry = segmentCircleEntry(at(start), at(end), tree);
      if (!entry) continue;
      const t = start + (end - start) * entry.t;
      if (!first || t < first.t) first = { sampleIndex: i, tree, point: entry.point, t };
    }
    if (first) return first;
  }
  return null;
}

/**
 * Earliest entry of segment A→B into the circle. Handles chords that pass through
 * without either endpoint landing inside a sample.
 */
export function segmentCircleEntry(
  a: Point,
  b: Point,
  tree: TreeCircle,
): { point: Point; t: number } | null {
  const r = tree.r;
  if (r <= 0) return null;
  const r2 = r * r;
  const ax = a.x - tree.x;
  const ay = a.y - tree.y;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const aInside = ax * ax + ay * ay <= r2;

  if (aInside) {
    return { point: { x: a.x, y: a.y }, t: 0 };
  }

  const A = dx * dx + dy * dy;
  if (A < 1e-9) return null;

  const B = 2 * (ax * dx + ay * dy);
  const C = ax * ax + ay * ay - r2;
  const disc = B * B - 4 * A * C;
  if (disc < 0) return null;

  const sqrt = Math.sqrt(disc);
  const inv = 1 / (2 * A);
  const t1 = (-B - sqrt) * inv;
  const t2 = (-B + sqrt) * inv;

  let t: number | null = null;
  if (t1 > 0 && t1 <= 1) t = t1;
  else if (t2 > 0 && t2 <= 1) t = t2;
  if (t === null) return null;

  return {
    point: {
      x: Math.round(a.x + dx * t),
      y: Math.round(a.y + dy * t),
    },
    t,
  };
}
