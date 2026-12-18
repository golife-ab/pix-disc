import sheet from "./modelSprites.json";
import type { PixelGfx } from "./pixelUi";

export type Model = keyof typeof sheet;

/** Draw opaque runs only, preserving the terrain behind the silhouette. */
export function paintModel(
  g: PixelGfx,
  model: Model,
  x: number,
  y: number,
  palette: Record<string, number> = {},
) {
  const { colors, materials, rows } = sheet[model];
  rows.forEach((row, dy) => {
    for (let start = 0; start < row.length; ) {
      const pixel = row[start]!;
      let end = start + 1;
      while (row[end] === pixel) end++;
      if (pixel !== ".") {
        const index = pixel.charCodeAt(0) - 65;
        g.fillStyle(palette[materials[index]!] ?? colors[index]!, 1);
        g.fillRect(x + start, y + dy, end - start, 1);
      }
      start = end;
    }
  });
}

export function paintCanvasModel(
  ctx: CanvasRenderingContext2D,
  model: Model,
  x: number,
  y: number,
  palette?: Record<string, number>,
) {
  paintModel(
    {
      fillStyle(color) {
        ctx.fillStyle = "#" + color.toString(16).padStart(6, "0");
      },
      fillRect: (px, py, w, h) => ctx.fillRect(px, py, w, h),
    },
    model,
    x,
    y,
    palette,
  );
}

export function paintWornBag(ctx: CanvasRenderingContext2D, pose: string, slots: number) {
  const size = slots >= 16 ? 8 : slots >= 10 ? 7 : 6;
  // Side poses face right before Phaser mirrors the entire player.
  const x = pose === "back" ? 8 - Math.floor(size / 2) : 0;
  paintCanvasModel(ctx, size === 8 ? "pack" : size === 7 ? "sling" : "tote", x, 13 - size);
}

export function bagOnGround(mode: string) {
  return mode === "aim" || mode === "power" || mode === "fly" || mode === "bag";
}

export function paintGroundBag(g: PixelGfx, x: number, y: number, slots: number, open: boolean) {
  const model = slots >= 16 ? "groundTour" : slots >= 10 ? "groundRound" : "groundStarter";
  g.fillStyle(0x182338, 0.4);
  g.fillRect(x - 6, y, 13, 2);
  paintModel(g, model, x - Math.floor(sheet[model].rows[0]!.length / 2), y - 11);
  if (open) {
    g.fillStyle(0x182338, 1);
    g.fillRect(x - 4, y - 8, 8, 3);
    for (const [i, color] of [0xf8f2d9, 0xf6be33, 0xec4343].entries()) {
      g.fillStyle(color, 1);
      g.fillRect(x - 3 + i * 2, y - 9, 1, 3);
    }
  }
}
