import type Phaser from "phaser";
import { hexColor, type PixelGfx, UI } from "@/game/phaser/pixelUi";
import { WORLD } from "@/game/phaser/worldArt";

/** The furniture never moves. Rasterize the whole room once per game. */
export function addInterior(
  scene: Phaser.Scene,
  key: string,
  size: { w: number; h: number },
  paint: (g: PixelGfx) => void,
) {
  if (!scene.textures.exists(key)) {
    const room = scene.make.graphics({ x: 0, y: 0 }, false);
    paint(room);
    room.generateTexture(key, size.w, size.h);
    room.destroy();
  }
  scene.add.image(0, 0, key).setOrigin(0);
}

const WOOD = hexColor(WORLD.wood);
const EDGE = hexColor(WORLD.wallEdge);
const GOLD = hexColor(WORLD.awningA);

/** Shared club carpentry. Top of the walkable area stays at y=96. */
export function paintInterior(g: PixelGfx, w: number, h: number, windows: number[]) {
  g.fillStyle(hexColor(WORLD.woodShade), 1);
  g.fillRect(0, 0, w, h);
  const boards = [WOOD, 0xc99758, 0xc79454, 0xbf8e50];
  for (let y = 88, i = 0; y < h; y += 14, i++) {
    for (let x = -((i * 34) % 86); x < w; x += 86) {
      g.fillStyle(boards[i % boards.length]!, 1);
      g.fillRect(x, y, 85, 13);
      g.fillStyle(0xd7a668, 1);
      g.fillRect(x, y, 85, 1);
      g.fillRect(x + 25, y + 8, 12, 1);
      g.fillStyle(0xb28048, 1);
      g.fillRect(x + 6, y + 5, 11, 1);
      g.fillRect(x + 79, y + 9, 2, 1);
    }
  }

  g.fillStyle(hexColor(WORLD.wall), 1);
  g.fillRect(0, 0, w, 88);
  g.fillStyle(hexColor(WORLD.wallShade), 1);
  for (let x = 8; x < w; x += 16) g.fillRect(x, 0, 1, 80);
  g.fillStyle(EDGE, 1);
  g.fillRect(0, 0, w, 8);
  g.fillRect(0, 79, w, 9);
  g.fillStyle(WOOD, 1);
  g.fillRect(0, 80, w, 6);
  g.fillStyle(GOLD, 1);
  g.fillRect(0, 80, w, 1);
  g.fillStyle(UI.shadow, 0.18);
  g.fillRect(0, 88, w, 5);
  for (const x of windows) {
    g.fillStyle(EDGE, 1);
    g.fillRect(x, 45, 37, 29);
    g.fillStyle(hexColor(WORLD.door), 1);
    g.fillRect(x + 2, 47, 33, 25);
    for (const dx of [3, 19]) {
      g.fillStyle(hexColor(WORLD.window), 1);
      g.fillRect(x + dx, 48, 15, 23);
      g.fillStyle(hexColor(WORLD.hedgeTop), 1);
      g.fillRect(x + dx, 65, 15, 6);
      g.fillStyle(hexColor(WORLD.hedgeMid), 1);
      g.fillRect(x + dx, 68, 15, 3);
      g.fillStyle(0xe4f6fd, 1);
      g.fillRect(x + dx + 2, 50, 8, 2);
    }
    g.fillStyle(UI.cream, 1);
    g.fillRect(x + 3, 58, 31, 2);
    g.fillRect(x + 17, 48, 3, 23);
    g.fillStyle(EDGE, 1);
    g.fillRect(x - 2, 72, 41, 4);
    g.fillStyle(WOOD, 1);
    g.fillRect(x - 1, 72, 39, 2);
  }
}

/** Woven entrance runner with an arrow pointing into the room. */
export function paintRunner(g: PixelGfx, top: number, h: number, color: number) {
  g.fillStyle(EDGE, 1);
  g.fillRect(228, top, 56, h - top);
  g.fillStyle(color, 1);
  g.fillRect(229, top, 54, h - top);
  g.fillStyle(hexColor(WORLD.path), 1);
  for (const x of [234, 276]) {
    g.fillRect(x, top, 2, h - top);
    for (let y = top + 8; y < h; y += 14) g.fillRect(x - 1, y, 4, 3);
  }
  g.fillStyle(UI.cream, 1);
  for (let i = 0; i < 6; i++) g.fillRect(254 - i, 251 + i, 4 + 2 * i, 1);
}
