/** Circle obstacle in the play plane (centimeters). */
export type TreeCircle = { x: number; y: number; r: number };

export type Point = { x: number; y: number };

/**
 * Walk blocker uses the trunk only. Flight keeps a canopy larger than the
 * authored `rCm` so leafy pixels on foot-anchored sprites actually collide.
 */
export function trunkRadiusCm(canopyRCm: number): number {
  return Math.max(28, Math.min(55, Math.round(canopyRCm * 0.35)));
}

/**
 * Flight hit circle: lift into the crown (sprites are foot-anchored) and widen
 * so the visible canopy is not a free tunnel.
 */
export function flightCanopyTree(tree: TreeCircle): TreeCircle {
  const lift = Math.max(120, Math.round(tree.r * 0.9));
  const radius = Math.max(tree.r + 40, Math.round(tree.r * 1.55));
  return { x: tree.x, y: tree.y - lift, r: radius };
}

export function flightCanopyTrees(trees: ReadonlyArray<TreeCircle>): TreeCircle[] {
  return trees.map(flightCanopyTree);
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
  samples: ReadonlyArray<Point>,
  trees: ReadonlyArray<TreeCircle>,
): TreeHit | null {
  if (samples.length === 0 || trees.length === 0) return null;

  const origin = samples[0]!;
  const armed = trees.map((tree) => !insideTree(origin, tree));

  for (let i = 0; i < samples.length; i += 1) {
    const sample = samples[i]!;
    for (let t = 0; t < trees.length; t += 1) {
      const tree = trees[t]!;
      if (!armed[t]) {
        if (!insideTree(sample, tree)) armed[t] = true;
        continue;
      }
      if (i === 0) {
        if (insideTree(sample, tree)) {
          return { sampleIndex: 0, tree, point: { x: sample.x, y: sample.y }, t: 0 };
        }
        continue;
      }
      const prev = samples[i - 1]!;
      const entry = segmentCircleEntry(prev, sample, tree);
      if (entry) {
        return { sampleIndex: i, tree, point: entry.point, t: entry.t };
      }
    }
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
