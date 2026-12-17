import { type BagState, bagMenuRows } from "@/game/sim/bag";
import { paintText, textWidth } from "@/game/phaser/font";
import { type ThrowHudRow } from "@/game/phaser/throwHud";

export const VIEW_W = 512;
export const VIEW_H = 288;

/** FireRed / GBA parchment chrome. World grass stays pixel; UI is cream-on-ink. */
export const UI = {
  ink: 0x1a1420,
  navy: 0x243878,
  sky: 0x7aa0e8,
  cream: 0xf7eed4,
  paper: 0xfff8ec,
  gold: 0xd49a18,
  rust: 0xc43028,
  muted: 0x6e6a58,
  well: 0x2a2218,
  meter: 0x3aa85a,
  meterHot: 0xe8b020,
  water: 0x3a88c8,
  shadow: 0x100c14,
} as const;

const DISC_FILL: Record<string, number> = {
  putter: 0xf4f1e4,
  mid: UI.gold,
  fairway: UI.rust,
};

export type PixelGfx = {
  fillStyle: (color: number, alpha?: number) => void;
  fillRect: (x: number, y: number, w: number, h: number) => void;
};

export function hexColor(hex: string): number {
  return Number.parseInt(hex.replace("#", ""), 16);
}

export function strokeRect(g: PixelGfx, x: number, y: number, w: number, h: number, color: number) {
  g.fillStyle(color, 1);
  g.fillRect(x, y, w, 1);
  g.fillRect(x, y + h - 1, w, 1);
  g.fillRect(x, y, 1, h);
  g.fillRect(x + w - 1, y, 1, h);
}

/**
 * 3 px FireRed frame: ink / navy / sky, cream fill, 2 px drop shadow.
 * Corners stay square. All coords integer.
 */
export function drawWindow(g: PixelGfx, x: number, y: number, w: number, h: number) {
  g.fillStyle(UI.shadow, 1);
  g.fillRect(x + 2, y + 2, w, h);
  g.fillStyle(UI.ink, 1);
  g.fillRect(x, y, w, h);
  g.fillStyle(UI.navy, 1);
  g.fillRect(x + 1, y + 1, w - 2, h - 2);
  g.fillStyle(UI.sky, 1);
  g.fillRect(x + 2, y + 2, w - 4, h - 4);
  g.fillStyle(UI.cream, 1);
  g.fillRect(x + 3, y + 3, w - 6, h - 6);
}

export function drawCursor(g: PixelGfx, x: number, y: number, color = UI.rust) {
  g.fillStyle(color, 1);
  g.fillRect(x, y + 1, 1, 5);
  g.fillRect(x + 1, y + 2, 2, 3);
  g.fillRect(x + 3, y + 3, 2, 1);
}

export function drawMiniDisc(g: PixelGfx, x: number, y: number, color: number) {
  g.fillStyle(UI.ink, 1);
  g.fillRect(x + 2, y, 4, 8);
  g.fillRect(x + 1, y + 1, 6, 6);
  g.fillRect(x, y + 2, 8, 4);
  g.fillStyle(color, 1);
  g.fillRect(x + 2, y + 1, 4, 6);
  g.fillRect(x + 1, y + 2, 6, 4);
  g.fillStyle(UI.paper, 1);
  g.fillRect(x + 3, y + 2, 2, 1);
}

export function drawMeterWell(g: PixelGfx, x: number, y: number, w: number, h: number) {
  g.fillStyle(UI.ink, 1);
  g.fillRect(x, y, w, h);
  g.fillStyle(UI.well, 1);
  g.fillRect(x + 1, y + 1, w - 2, h - 2);
}

export function drawThrowFill(g: PixelGfx, x: number, y: number, w: number, h: number, row: ThrowHudRow) {
  drawMeterWell(g, x, y, w, h);
  const innerX = x + 1;
  const innerY = y + 1;
  const innerW = w - 2;
  const innerH = h - 2;
  const fillColor = row.active ? UI.meterHot : UI.meter;
  g.fillStyle(fillColor, 1);
  switch (row.fillKind) {
    case "meter":
      g.fillRect(innerX, innerY, Math.max(0, Math.round(row.fill * innerW)), innerH);
      return;
    case "heading": {
      const tick = Math.min(innerW - 2, Math.max(0, Math.round(row.fill * (innerW - 2))));
      g.fillRect(innerX + tick, innerY, 2, innerH);
      return;
    }
    case "bipolar": {
      const mid = innerX + Math.round(innerW / 2);
      const span = Math.round(Math.abs(row.fill) * (innerW / 2));
      if (row.fill >= 0) g.fillRect(mid, innerY, span, innerH);
      else g.fillRect(mid - span, innerY, span, innerH);
      g.fillStyle(UI.paper, 1);
      g.fillRect(mid, innerY, 1, innerH);
      return;
    }
    default: {
      const _exhaustive: never = row.fillKind;
      throw new Error(`Okänd mätare: ${_exhaustive}`);
    }
  }
}

export type ScoreHud = {
  hole: string;
  strokes: string;
  active: string;
  turn: string | null;
  round: string | null;
  disc: string | null;
};

export function scorePlateSize(score: ScoreHud): { w: number; h: number } {
  const lines = [score.hole, score.strokes, score.active];
  if (score.turn) lines.push(score.turn);
  if (score.round) lines.push(score.round);
  if (score.disc) lines.push(score.disc);
  const widest = Math.max(...lines.map((line) => textWidth(line)));
  return { w: Math.max(108, widest + 16), h: 10 + lines.length * 11 };
}

export function drawScorePlate(g: PixelGfx, score: ScoreHud) {
  const { w, h } = scorePlateSize(score);
  drawWindow(g, 4, 4, w, h);
  let y = 10;
  paintText(g, score.hole, 12, y, UI.ink, 1);
  y += 11;
  paintText(g, score.strokes, 12, y, UI.ink, 1);
  y += 11;
  paintText(g, score.active, 12, y, UI.navy, 1);
  y += 11;
  if (score.turn) {
    paintText(g, score.turn, 12, y, UI.rust, 1);
    y += 11;
  }
  if (score.round) {
    paintText(g, score.round, 12, y, UI.ink, 1);
    y += 11;
  }
  if (score.disc) {
    paintText(g, score.disc, 12, y, UI.navy, 1);
  }
}

export function drawMessageBar(g: PixelGfx, lines: string[]) {
  const pad = 4;
  const inner = 10 + lines.length * 12;
  const y = VIEW_H - inner - pad;
  drawWindow(g, pad, y, VIEW_W - pad * 2, inner);
  lines.forEach((line, index) => {
    paintText(
      g,
      line,
      Math.round((VIEW_W - textWidth(line)) / 2),
      y + 8 + index * 12,
      UI.ink,
      1,
    );
  });
}

export function drawBanner(g: PixelGfx, title: string, subtitle: string | null, y = 92) {
  const titleW = textWidth(title);
  const subW = subtitle ? textWidth(subtitle) : 0;
  const w = Math.max(titleW, subW) + 24;
  const h = subtitle ? 36 : 24;
  const x = Math.round((VIEW_W - w) / 2);
  drawWindow(g, x, y, w, h);
  paintText(g, title, Math.round((VIEW_W - titleW) / 2), y + 8, UI.rust, 1);
  if (subtitle) {
    paintText(g, subtitle, Math.round((VIEW_W - subW) / 2), y + 20, UI.ink, 1);
  }
}

export function drawThrowPanel(g: PixelGfx, rows: ThrowHudRow[]) {
  const panelX = 140;
  const panelY = 4;
  const panelW = 368;
  const panelH = 12 + rows.length * 14;
  drawWindow(g, panelX, panelY, panelW, panelH);
  rows.forEach((row, index) => {
    const y = panelY + 8 + index * 14;
    const color = row.active ? UI.rust : UI.ink;
    if (row.active) {
      g.fillStyle(UI.paper, 1);
      g.fillRect(panelX + 4, y - 2, panelW - 8, 12);
      g.fillStyle(UI.gold, 1);
      g.fillRect(panelX + 4, y - 2, 2, 12);
    }
    paintText(g, row.title, panelX + 10, y, color, 1);
    drawThrowFill(g, panelX + 62, y, 80, 7, row);
    paintText(g, row.valueLabel, panelX + 148, y, color, 1);
    paintText(g, row.shortcut, panelX + 206, y, UI.muted, 1);
  });
}

export function drawBagPanel(g: PixelGfx, bag: BagState) {
  const x = 348;
  const y = 4;
  const w = 160;
  const h = 168;
  drawWindow(g, x, y, w, h);
  paintText(g, "VÄSKA", x + 10, y + 8, UI.rust, 1);
  const grip = bag.holding ? "HÅLLER" : "TOMHÄNT";
  paintText(g, grip, x + w - 10 - textWidth(grip), y + 8, bag.holding ? UI.navy : UI.muted, 1);
  for (const row of bagMenuRows(bag)) {
    const rowY = y + 24 + row.slot * 40;
    const rowH = 36;
    if (row.cursor) {
      g.fillStyle(UI.paper, 1);
      g.fillRect(x + 5, rowY, w - 10, rowH);
      strokeRect(g, x + 5, rowY, w - 10, rowH, UI.gold);
      drawCursor(g, x + 8, rowY + 8);
    } else if (row.selected) {
      strokeRect(g, x + 5, rowY, w - 10, rowH, UI.navy);
    }
    const color = row.cursor ? UI.rust : UI.ink;
    paintText(g, `${row.slot + 1}`, x + 16, rowY + 6, color, 1);
    drawMiniDisc(g, x + 28, rowY + 5, DISC_FILL[row.disc.id] ?? UI.paper);
    paintText(g, row.disc.name, x + 40, rowY + 6, color, 1);
    const stats = `${row.disc.stats.speed} ${row.disc.stats.glide} ${row.disc.stats.turn} ${row.disc.stats.fade}`;
    paintText(g, stats, x + 16, rowY + 18, UI.muted, 1);
  }
  paintText(g, "ENTER BYTER", x + 10, y + h - 14, UI.muted, 1);
}

/** 16×16 9-slice matching drawWindow (3 px border). */
export function windowNineSlicePixels(): number[] {
  const size = 16;
  const pixels = new Array<number>(size * size).fill(UI.cream);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const edge = Math.min(x, y, size - 1 - x, size - 1 - y);
      const i = y * size + x;
      if (edge === 0) pixels[i] = UI.ink;
      else if (edge === 1) pixels[i] = UI.navy;
      else if (edge === 2) pixels[i] = UI.sky;
    }
  }
  return pixels;
}

export function cursorPixels(): number[] {
  const size = 8;
  const pixels = new Array<number>(size * size).fill(0);
  const on = (x: number, y: number) => {
    if (x >= 0 && x < size && y >= 0 && y < size) pixels[y * size + x] = UI.rust;
  };
  for (let y = 1; y <= 5; y += 1) on(0, y);
  for (let y = 2; y <= 4; y += 1) {
    on(1, y);
    on(2, y);
  }
  on(3, 3);
  on(4, 3);
  return pixels;
}
