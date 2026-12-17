/** FireRed parchment chrome. Sculta studio-PNG in assets/sculta is reference only. */

import { UI, drawWindow, type PixelGfx } from "@/game/phaser/pixelUi";

export const PANEL_FILL = UI.cream;
export const PANEL_LIP = UI.ink;
export const PANEL_SHADE = UI.shadow;
export const PANEL_NAVY = UI.navy;
export const PANEL_SKY = UI.sky;

export type PixelHud = PixelGfx;

export function paintPixelPanel(hud: PixelHud, x: number, y: number, w: number, h: number): void {
  if (w < 8 || h < 8) return;
  drawWindow(hud, x, y, w, h);
}

export function paintPixelButton(
  hud: PixelHud,
  x: number,
  y: number,
  w: number,
  h: number,
  active: boolean,
): void {
  if (w < 4 || h < 4) return;
  hud.fillStyle(UI.ink, 1);
  hud.fillRect(x, y, w, h);
  hud.fillStyle(active ? UI.paper : UI.cream, 1);
  hud.fillRect(x + 1, y + 1, w - 2, h - 2);
  hud.fillStyle(active ? UI.gold : UI.navy, 1);
  hud.fillRect(x + 1, y, w - 2, 1);
  hud.fillRect(x, y + 1, 1, h - 2);
  hud.fillRect(x + w - 1, y + 1, 1, h - 2);
  hud.fillRect(x + 1, y + h - 1, w - 2, 1);
}
