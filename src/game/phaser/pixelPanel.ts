/** GBC dialog chrome. Shape matches `assets/sculta/ui-panel.sculta` (dark body, cream lip, 1px bevel). */

export const PANEL_FILL = 0x0f380f;
export const PANEL_LIP = 0xe7f0c4;
export const PANEL_SHADE = 0x0a280a;

export type PixelHud = {
  fillStyle: (color: number, alpha?: number) => void;
  fillRect: (x: number, y: number, w: number, h: number) => void;
};

export function paintPixelPanel(hud: PixelHud, x: number, y: number, w: number, h: number): void {
  if (w < 6 || h < 6) return;
  hud.fillStyle(PANEL_FILL, 1);
  hud.fillRect(x + 1, y + 1, w - 2, h - 2);
  hud.fillStyle(PANEL_LIP, 1);
  hud.fillRect(x + 2, y, w - 4, 1);
  hud.fillRect(x + 2, y + h - 1, w - 4, 1);
  hud.fillRect(x, y + 2, 1, h - 4);
  hud.fillRect(x + w - 1, y + 2, 1, h - 4);
  hud.fillRect(x + 1, y + 1, 1, 1);
  hud.fillRect(x + w - 2, y + 1, 1, 1);
  hud.fillRect(x + 1, y + h - 2, 1, 1);
  hud.fillRect(x + w - 2, y + h - 2, 1, 1);
  hud.fillStyle(PANEL_SHADE, 1);
  hud.fillRect(x + 2, y + 2, w - 4, 1);
  hud.fillRect(x + 2, y + 2, 1, h - 4);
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
  hud.fillStyle(active ? 0x3a6b2a : 0x14331c, 1);
  hud.fillRect(x + 1, y + 1, w - 2, h - 2);
  hud.fillStyle(active ? 0xf0c93a : PANEL_LIP, 1);
  hud.fillRect(x + 1, y, w - 2, 1);
  hud.fillRect(x + 1, y + h - 1, w - 2, 1);
  hud.fillRect(x, y + 1, 1, h - 2);
  hud.fillRect(x + w - 1, y + 1, 1, h - 2);
}
