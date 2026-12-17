/** Circle obstacle in the play plane (centimeters). */
export type TreeCircle = { x: number; y: number; r: number };

export type Point = { x: number; y: number };

/**
 * Walk blocker uses the trunk only. Flight keeps the full canopy radius (`rCm`)
 * so a throw still clips the crown while the player can stand under it.
 */
export function trunkRadiusCm(canopyRCm: number): number {
  return Math.max(28, Math.min(55, Math.round(canopyRCm * 0.35)));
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
 * Rest lie after a canopy hit: place just outside the trunk so the next throw
 * is not born inside the same obstacle.
 */
export function lieOutsideTree(hit: Point, tree: TreeCircle): Point {
  const rim = pushOutOfTrees(hit, [{ ...tree, r: tree.r + 1 }], 1);
  return { x: Math.round(rim.x), y: Math.round(rim.y) };
}

export type TreeHit = {
  sampleIndex: number;
  tree: TreeCircle;
};

/**
 * First planar tree hit along a sample path.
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
      const inside = insideTree(sample, tree);
      if (!armed[t]) {
        if (!inside) armed[t] = true;
        continue;
      }
      if (inside) return { sampleIndex: i, tree };
    }
  }
  return null;
}
