import { resolveCourseDef, type CatalogCourseId } from "@/content/courses/catalog";
import { paintGrass, paintDirtPath, WORLD } from "@/game/phaser/worldArt";

/** Inner map size inside the Spela bana preview chrome. */
export const COURSE_PREVIEW = {
  x: 236,
  y: 80,
  w: 200,
  h: 120,
} as const;

/** Letterbox source into dest — nearest-neighbor friendly integer rect. */
export function fitOverviewRect(
  srcW: number,
  srcH: number,
  destW: number,
  destH: number,
): { ox: number; oy: number; dw: number; dh: number } {
  const scale = Math.min(destW / srcW, destH / srcH);
  const dw = Math.max(1, Math.floor(srcW * scale));
  const dh = Math.max(1, Math.floor(srcH * scale));
  return {
    ox: Math.floor((destW - dw) / 2),
    oy: Math.floor((destH - dh) / 2),
    dw,
    dh,
  };
}

/** Draw at preview resolution so even a long 18-hole course keeps visible pins. */
export function paintCourseOverview(
  dest: CanvasRenderingContext2D,
  courseId: CatalogCourseId,
  destW: number,
  destH: number,
) {
  const { holes } = resolveCourseDef(courseId);
  const points = holes.flatMap((h) => [
    h.tee,
    ...h.fairway,
    h.basket,
    ...h.trees,
    ...h.pathToNext,
    ...h.water.flatMap((p) => [p, { x: p.x + p.w, y: p.y + p.h }]),
  ]);
  const xs = points.map((p) => p.x),
    ys = points.map((p) => p.y);
  const x0 = Math.min(...xs),
    y0 = Math.min(...ys);
  const w = Math.max(1, Math.max(...xs) - x0),
    h = Math.max(1, Math.max(...ys) - y0);
  const { ox, oy, dw, dh } = fitOverviewRect(w, h, destW - 20, destH - 20);
  const x = (n: number) => 10 + ox + Math.round(((n - x0) * dw) / w);
  const y = (n: number) => 10 + oy + Math.round(((n - y0) * dh) / h);
  paintGrass(dest, destW, destH);
  for (const hole of holes) {
    const path = [hole.tee, ...hole.fairway, hole.basket, ...hole.pathToNext];
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1]!,
        b = path[i]!;
      paintDirtPath(dest, x(a.x), y(a.y), x(b.x), y(b.y), i > hole.fairway.length + 1 ? 1 : 2.4);
    }
    for (const pond of hole.water) {
      dest.fillStyle = WORLD.waterDeep;
      dest.fillRect(
        x(pond.x),
        y(pond.y),
        Math.max(3, x(pond.x + pond.w) - x(pond.x)),
        Math.max(3, y(pond.y + pond.h) - y(pond.y)),
      );
    }
    for (const tree of hole.trees) {
      dest.fillStyle = WORLD.hedgeEdge;
      dest.fillRect(x(tree.x) - 1, y(tree.y) - 1, 3, 3);
      dest.fillStyle = WORLD.hedgeMid;
      dest.fillRect(x(tree.x) - 1, y(tree.y) - 2, 3, 2);
    }
  }
  for (const { basket } of holes) {
    const px = x(basket.x),
      py = y(basket.y);
    dest.fillStyle = "#202035";
    dest.fillRect(px, py - 7, 1, 8);
    dest.fillRect(px, py - 7, 6, 5);
    dest.fillStyle = "#ff4837";
    dest.fillRect(px + 1, py - 6, 4, 3);
  }
  const start = holes[0]!.tee;
  dest.fillStyle = "#243878";
  dest.fillRect(x(start.x) - 3, y(start.y) - 3, 7, 7);
  dest.fillStyle = WORLD.teeHi;
  dest.fillRect(x(start.x) - 2, y(start.y) - 2, 5, 5);
}
