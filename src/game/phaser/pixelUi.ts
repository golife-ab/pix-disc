import { paintModel } from "./models";
import { STARTER_BAG } from "@/content/discs";
import { type BagState, bagMenuRows } from "@/game/sim/bag";
import { discColorsFor } from "@/game/phaser/discView";
import { paintText, paintTextOutlined, textWidth } from "@/game/phaser/font";
import { THROW_HUD_PANEL, type ThrowHudRow } from "@/game/phaser/throwHud";
import { compactDisplayName } from "@/profile/display-name";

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

/** Pixels above lie center for the LÄGE label (clears a 16px foot-origin sprite). */
export const LIE_LABEL_OFFSET_Y = 22;

export type LieMarkerOpts = {
  /** Hide the word when the player already stands on the lie (avoids covering the sprite). */
  atLie?: boolean;
};

/**
 * Ground mini + LÄGE label at the current player's throw spot. `cx,cy` is lie center.
 * Label sits on an ink plate (cream-on-ink) so mint grass does not wash it out.
 */
export function drawLieMarker(g: PixelGfx, cx: number, cy: number, opts: LieMarkerOpts = {}) {
  drawMiniDisc(g, cx - 4, cy - 4, UI.gold);
  if (opts.atLie) return;
  const label = "LÄGE";
  const tw = textWidth(label);
  const lx = cx - Math.floor(tw / 2);
  const ly = cy - LIE_LABEL_OFFSET_Y;
  g.fillStyle(UI.ink, 1);
  g.fillRect(lx - 2, ly - 2, tw + 4, 11);
  paintTextOutlined(g, label, lx, ly, UI.cream, UI.navy, 1);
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
  /** Hålrad, t.ex. "H1  PAR3  107M". */
  hole: string;
  strokes: string;
  active: string;
  /** Multi only — null in solo so we skip TUR/name noise. */
  turn: string | null;
  round: string | null;
  disc: string | null;
  /** Klirr balance drawn as the gold last row of the plate. */
  klirr: number;
};

export const SCORE_PLATE_ORIGIN = { x: 4, y: 4 } as const;
export const HUD_STACK_GAP = 2;

export type ScorePlateRow = {
  text: string;
  color: number;
};

/** Format Klirr for the score plate (and shop HUD). */
export function klirrChipLabel(balance: number): string {
  const amount =
    typeof balance === "number" && Number.isFinite(balance) ? Math.max(0, Math.floor(balance)) : 0;
  return `${amount} KLIRR`;
}

/**
 * One readable turn/score block:
 * hole → strokes(+disc) → TUR only when multi → round → Klirr.
 * Solo drops the SPELARE/TUR echo (nameplate covers identity).
 * Guest seats use compact Spelare-XXXX → S-XXXX (same as world plates).
 */
export function scorePlateRows(score: ScoreHud): ScorePlateRow[] {
  const rows: ScorePlateRow[] = [{ text: score.hole, color: UI.ink }];
  const strokeLine = score.disc ? `${score.strokes}  ${score.disc}` : score.strokes;
  rows.push({ text: strokeLine, color: UI.ink });

  const turnLabel = score.turn?.trim() || null;
  if (turnLabel) {
    const activeCompact = compactDisplayName(score.active);
    const turnBody = turnLabel.startsWith("TUR ") ? turnLabel.slice(4).trim() : turnLabel;
    const turnCompact = compactDisplayName(turnBody);
    if (turnCompact === activeCompact) {
      rows.push({ text: activeCompact, color: UI.navy });
    } else {
      rows.push({ text: `TUR ${turnCompact}`, color: UI.rust });
    }
  }

  if (score.round) {
    rows.push({ text: score.round, color: UI.ink });
  }

  rows.push({ text: klirrChipLabel(score.klirr), color: UI.gold });
  return rows;
}

/** Kort hålinfo för scoreplåten — en rad, ingen clutter. */
export function holeInfoLine(input: {
  number: number;
  par: number;
  lengthM: number;
}): string {
  return `H${input.number}  PAR${input.par}  ${input.lengthM}M`;
}

export function scorePlateSize(score: ScoreHud): { w: number; h: number } {
  const rows = scorePlateRows(score);
  const widest = Math.max(...rows.map((row) => textWidth(row.text)));
  return { w: Math.max(108, widest + 16), h: 10 + rows.length * 11 };
}

/** Y of course switcher under the single score plate. */
export function courseSwitcherY(score: ScoreHud): number {
  return SCORE_PLATE_ORIGIN.y + scorePlateSize(score).h + HUD_STACK_GAP;
}

export function drawScorePlate(g: PixelGfx, score: ScoreHud) {
  const rows = scorePlateRows(score);
  const { w, h } = scorePlateSize(score);
  drawWindow(g, SCORE_PLATE_ORIGIN.x, SCORE_PLATE_ORIGIN.y, w, h);
  let y = 10;
  for (const row of rows) {
    paintText(g, row.text, 12, y, row.color, 1);
    y += 11;
  }
}

/** Pixels above sprite feet for on-course nameplates. */
export const NAMEPLATE_OFFSET_Y = 24;

/** Max glyphs on a course nameplate (pixel budget above sprite). */
export const NAMEPLATE_MAX_CHARS = 10;

/** On-course label: Spelare-XXXX → S-XXXX; else trim with ellipsis. */
export function nameplateLabel(name: string, maxChars = NAMEPLATE_MAX_CHARS): string {
  const base = compactDisplayName(name);
  if (base.length <= maxChars) return base;
  if (maxChars < 2) return base.slice(0, maxChars);
  return `${base.slice(0, maxChars - 1)}.`;
}

// Each octal digit encodes one three-pixel row. Keep the normal HUD font
// for menus and scorecards so only the floating names use the smaller face.
const MINI: Record<string, string> = {
  A: "25755", B: "65656", C: "34443", D: "65556", E: "74647", F: "74644",
  G: "34553", H: "55755", I: "72227", J: "11152", K: "55655", L: "44447",
  M: "57755", N: "57555", O: "25552", P: "65644", Q: "25573", R: "65655",
  S: "34216", T: "72222", U: "55557", V: "55552", W: "55775", X: "55255",
  Y: "55222", Z: "71247", Å: "2025755", Ä: "5025755", Ö: "5025552",
  "0": "75557", "1": "26227", "2": "71247", "3": "71217", "4": "55711",
  "5": "74616", "6": "34757", "7": "71122", "8": "75757", "9": "75716",
  "-": "00700", ".": "00002", "_": "00007", " ": "00000",
};

export function drawNameplate(g: PixelGfx, name: string, cx: number, footY: number, ready = false) {
  const label = nameplateLabel(name);
  const x = Math.round(cx) - label.length * 2;
  const y = Math.round(footY) - NAMEPLATE_OFFSET_Y;
  for (const outline of [true, false]) {
    g.fillStyle(outline ? UI.ink : ready ? 0xbaffaa : UI.cream, outline ? 0.75 : 1);
    for (let i = 0; i < label.length; i++) {
      const rows = MINI[label[i]!] ?? "71202";
      for (let row = 0; row < rows.length; row++) {
        const bits = Number(rows[row]);
        for (let col = 0; col < 3; col++) {
          if (!(bits & (4 >> col))) continue;
          const px = x + i * 4 + col;
          const py = y + row + 5 - rows.length;
          if (outline) g.fillRect(px - 1, py - 1, 3, 3);
          else g.fillRect(px, py, 1, 1);
        }
      }
    }
  }
}

export function drawMessageBar(g: PixelGfx, lines: string[]) {
  const pad = 4;
  const inner = 10 + lines.length * 12;
  const y = VIEW_H - 20 - inner - pad;
  const width = Math.min(VIEW_W - pad * 2, Math.max(...lines.map(line => textWidth(line))) + 24);
  drawWindow(g, (VIEW_W - width) / 2, y, width, inner);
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

/**
 * Soft corner toast — top-right, clear of the score plate.
 * Use for hole/round complete so the overview stays readable.
 */
export function drawToast(g: PixelGfx, title: string, subtitle: string | null = null) {
  const titleW = textWidth(title);
  const subW = subtitle ? textWidth(subtitle) : 0;
  const w = Math.max(titleW, subW) + 16;
  const h = subtitle ? 28 : 18;
  const x = VIEW_W - w - 4;
  const y = 4;
  drawWindow(g, x, y, w, h);
  paintText(g, title, x + 8, y + 6, UI.rust, 1);
  if (subtitle) {
    paintText(g, subtitle, x + 8, y + 16, UI.ink, 1);
  }
}

export function drawThrowPanel(g: PixelGfx, rows: ThrowHudRow[]) {
  const panelX = THROW_HUD_PANEL.x;
  const panelY = THROW_HUD_PANEL.y;
  const panelW = THROW_HUD_PANEL.w;
  const panelH = 12 + rows.length * THROW_HUD_PANEL.rowH;
  drawWindow(g, panelX, panelY, panelW, panelH);
  rows.forEach((row, index) => {
    const y = panelY + THROW_HUD_PANEL.padY + index * THROW_HUD_PANEL.rowH;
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

export function drawBagPanel(g: PixelGfx, bag: BagState, slots = 5) {
  const { x, y, w, headerH } = BAG_PANEL;
  const count = bag.discs.length;
  const h = headerH + count * bagRowHeight(count) + 22;
  drawWindow(g, x, y, w, h);
  paintText(g, "VÄSKA", x + 10, y + 8, UI.rust, 1);
  paintModel(g, slots >= 16 ? "tour-bag" : slots >= 10 ? "bag" : "satchel", x + 61, y + 4);
  const grip = bag.holding ? "HÅLLER" : "TOMHÄNT";
  paintText(g, grip, x + w - 10 - textWidth(grip), y + 8, bag.holding ? UI.navy : UI.muted, 1);
  for (const row of bagMenuRows(bag)) {
    const { y: rowY, h: rowH } = bagSlotRect(row.slot, count);
    const top = rowY + Math.floor((rowH - 22) / 2);
    if (row.cursor) {
      g.fillStyle(UI.paper, 1);
      g.fillRect(x + 5, rowY, w - 10, rowH);
      strokeRect(g, x + 5, rowY, w - 10, rowH, UI.gold);
      drawCursor(g, x + 8, top + 5);
    } else if (row.selected) {
      strokeRect(g, x + 5, rowY, w - 10, rowH, UI.navy);
    }
    const color = row.cursor ? UI.rust : UI.ink;
    paintText(g, `${row.slot + 1}`, x + 16, top + 2, color, 1);
    const colors = discColorsFor(row.disc.id);
    paintModel(g, "driver", x + 115, top, {
      disc: hexColor(colors.r), rim: hexColor(colors.d), stamp: hexColor(colors.s),
    });
    paintText(g, row.disc.name, x + 30, top + 2, color, 1);
    const stats = `${row.disc.stats.speed} ${row.disc.stats.glide} ${row.disc.stats.turn} ${row.disc.stats.fade}`;
    paintText(g, stats, x + 30, top + 13, UI.muted, 1);
  }
  paintText(g, "ENTER BYTER", x + 10, y + h - 14, UI.muted, 1);
  const used = `${count}/${slots}`;
  paintText(g, used, x + w - 10 - textWidth(used), y + h - 14, UI.navy, 1);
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

export const BAG_PANEL = {
  x: 348,
  y: 4,
  w: 160,
  headerH: 24,
} as const;

/** Compact corner pad — less muddy over the fairway than the old 22px cells. */
export const DPAD = {
  x: 8,
  y: 200,
  cell: 18,
} as const;

export type DpadDir = "up" | "down" | "left" | "right";

function bagRowHeight(count: number) {
  return Math.min(40, Math.floor(190 / count));
}

export function bagSlotRect(slot: number, count = STARTER_BAG.length) {
  const rowH = bagRowHeight(count);
  return {
    x: BAG_PANEL.x + 5,
    y: BAG_PANEL.y + BAG_PANEL.headerH + slot * rowH,
    w: BAG_PANEL.w - 10,
    h: rowH - 2,
  };
}

export function hitBagSlot(px: number, py: number, count = STARTER_BAG.length): number | null {
  for (let slot = 0; slot < count; slot += 1) {
    const rect = bagSlotRect(slot, count);
    if (px >= rect.x && px < rect.x + rect.w && py >= rect.y && py < rect.y + rect.h) return slot;
  }
  return null;
}

export function dpadCells(): Array<{ dir: DpadDir; x: number; y: number; w: number; h: number }> {
  const { x, y, cell } = DPAD;
  return [
    { dir: "up", x: x + cell, y, w: cell, h: cell },
    { dir: "left", x, y: y + cell, w: cell, h: cell },
    { dir: "down", x: x + cell, y: y + cell, w: cell, h: cell },
    { dir: "right", x: x + cell * 2, y: y + cell, w: cell, h: cell },
  ];
}

export function dpadHit(px: number, py: number): DpadDir | null {
  for (const cell of dpadCells()) {
    if (px >= cell.x && px < cell.x + cell.w && py >= cell.y && py < cell.y + cell.h) return cell.dir;
  }
  return null;
}

/**
 * Show on-screen d-pad only when the primary pointer is coarse (phone/tablet).
 * Desktop mouse/keyboard hides it — arrows still move. Injectable for tests.
 */
export function prefersOnScreenDpad(
  media: Pick<MediaQueryList, "matches"> | null =
    typeof window !== "undefined" && typeof window.matchMedia === "function"
      ? window.matchMedia("(pointer: coarse)")
      : null,
): boolean {
  return media?.matches === true;
}

export function drawDpad(g: PixelGfx, held: DpadDir | null) {
  for (const cell of dpadCells()) {
    const on = held === cell.dir;
    g.fillStyle(UI.ink, 1);
    g.fillRect(cell.x, cell.y, cell.w, cell.h);
    g.fillStyle(on ? UI.gold : UI.navy, 1);
    g.fillRect(cell.x + 1, cell.y + 1, cell.w - 2, cell.h - 2);
    g.fillStyle(on ? UI.paper : UI.cream, 1);
    g.fillRect(cell.x + 1, cell.y + 1, cell.w - 2, 1);
    drawPadArrow(
      g,
      cell.dir,
      cell.x + Math.floor(cell.w / 2),
      cell.y + Math.floor(cell.h / 2),
      on ? UI.gold : UI.muted,
    );
  }
}

function drawPadArrow(g: PixelGfx, dir: DpadDir, cx: number, cy: number, color: number) {
  g.fillStyle(color, 1);
  switch (dir) {
    case "up":
      g.fillRect(cx, cy - 4, 1, 1);
      g.fillRect(cx - 1, cy - 3, 3, 1);
      g.fillRect(cx - 2, cy - 2, 5, 1);
      g.fillRect(cx - 3, cy - 1, 7, 1);
      return;
    case "down":
      g.fillRect(cx - 3, cy - 1, 7, 1);
      g.fillRect(cx - 2, cy, 5, 1);
      g.fillRect(cx - 1, cy + 1, 3, 1);
      g.fillRect(cx, cy + 2, 1, 1);
      return;
    case "left":
      g.fillRect(cx - 4, cy, 1, 1);
      g.fillRect(cx - 3, cy - 1, 1, 3);
      g.fillRect(cx - 2, cy - 2, 1, 5);
      g.fillRect(cx - 1, cy - 3, 1, 7);
      return;
    case "right":
      g.fillRect(cx - 1, cy - 3, 1, 7);
      g.fillRect(cx, cy - 2, 1, 5);
      g.fillRect(cx + 1, cy - 1, 1, 3);
      g.fillRect(cx + 2, cy, 1, 1);
      return;
    default: {
      const _exhaustive: never = dir;
      throw new Error(`Okänd pad: ${_exhaustive}`);
    }
  }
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
