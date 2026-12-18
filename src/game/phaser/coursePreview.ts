import { resolveCourseDef, type CatalogCourseId } from "@/content/courses/catalog";
import { paintCourseTerrain, WORLD } from "@/game/phaser/worldArt";

/** Inner map size inside the Spela bana preview chrome. */
export const COURSE_PREVIEW = {
  x: 236,
  y: 80,
  w: 200,
  h: 120,
} as const;

const sourceCache = new Map<string, HTMLCanvasElement>();

/** Full-res course sketch (cached) — fairways, tee, green, water, trees as dots. */
export function bakeCourseOverviewSource(courseId: CatalogCourseId): HTMLCanvasElement {
  const cached = sourceCache.get(courseId);
  if (cached) return cached;
  const course = resolveCourseDef(courseId);
  const canvas = document.createElement("canvas");
  canvas.width = course.world.w;
  canvas.height = course.world.h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Banöversikt fick ingen rityta.");
  paintCourseTerrain(ctx, course.holes, course.world.w, course.world.h, course.scenery);
  for (const hole of course.holes) {
    for (const tree of hole.trees) {
      const r = Math.max(2, Math.round(tree.rCm / 80));
      ctx.fillStyle = WORLD.hedgeMid;
      ctx.fillRect(tree.x - r, tree.y - r, r * 2, r * 2);
      ctx.fillStyle = WORLD.hedgeTop;
      ctx.fillRect(tree.x - Math.max(1, r - 1), tree.y - Math.max(1, r - 1), Math.max(1, r), Math.max(1, r));
    }
    // Tee + basket pins stay readable when scaled down.
    ctx.fillStyle = WORLD.teeHi;
    ctx.fillRect(hole.tee.x - 3, hole.tee.y - 3, 6, 6);
    ctx.fillStyle = "#d42828";
    ctx.fillRect(hole.basket.x - 2, hole.basket.y - 4, 4, 8);
  }
  sourceCache.set(courseId, canvas);
  return canvas;
}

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

/** Letterbox the course map into dest with nearest-neighbor scale (crisp pixels). */
export function paintCourseOverview(
  dest: CanvasRenderingContext2D,
  courseId: CatalogCourseId,
  destW: number,
  destH: number,
) {
  const source = bakeCourseOverviewSource(courseId);
  dest.imageSmoothingEnabled = false;
  dest.fillStyle = WORLD.grassShade;
  dest.fillRect(0, 0, destW, destH);
  const { ox, oy, dw, dh } = fitOverviewRect(source.width, source.height, destW, destH);
  dest.drawImage(source, 0, 0, source.width, source.height, ox, oy, dw, dh);
}

/** Test helper — clears the baked source cache between cases. */
export function clearCourseOverviewCache() {
  sourceCache.clear();
}
