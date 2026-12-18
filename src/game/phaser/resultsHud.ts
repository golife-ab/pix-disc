import { paintModel } from "./models";
import { paintText, textWidth } from "@/game/phaser/font";
import { type HudButton } from "@/game/phaser/hudButtons";
import { UI, VIEW_H, VIEW_W, drawWindow, type PixelGfx } from "@/game/phaser/pixelUi";
import {
  resultsActionLabel,
  resultsActionShortcut,
  resultsActions,
  type ResultsSummary,
  type Standing,
} from "@/game/sim/round-results";

const BOARD_X = 56;
const BOARD_Y = 28;
const BOARD_W = 400;
const BOARD_H = 220;

export function resultsBoardButtons(hasRoom: boolean): HudButton[] {
  const actions = resultsActions(hasRoom);
  const y = VIEW_H - 22;
  const gap = 8;
  const widths = actions.map((action) =>
    action === "leave" ? 140 : action === "room" ? 160 : 160,
  );
  const total = widths.reduce((sum, w) => sum + w, 0) + gap * (actions.length - 1);
  let x = Math.round((VIEW_W - total) / 2);
  return actions.map((action, index) => {
    const w = widths[index]!;
    const btn: HudButton = {
      id: `results:${action}`,
      x,
      y,
      w,
      h: 18,
      label: resultsActionLabel(action),
      shortcut: resultsActionShortcut(action),
      enabled: true,
    };
    x += w + gap;
    return btn;
  });
}

/** Full-viewport resultattavla — not a corner toast. */
export function drawResultsBoard(g: PixelGfx, summary: ResultsSummary) {
  g.fillStyle(UI.navy, 1);
  g.fillRect(0, 0, VIEW_W, VIEW_H);

  if (summary.standings && summary.standings.length > 1) {
    drawGroupBoard(g, summary, summary.standings);
    return;
  }

  drawWindow(g, BOARD_X, BOARD_Y, BOARD_W, BOARD_H);
  paintText(g, summary.title, BOARD_X + 14, BOARD_Y + 10, UI.rust, 1);
  paintText(
    g,
    `BANA  ${summary.courseLabel}`,
    BOARD_X + BOARD_W - 14 - textWidth(`BANA  ${summary.courseLabel}`),
    BOARD_Y + 10,
    UI.navy,
    1,
  );
  paintText(g, summary.playerName.toUpperCase(), BOARD_X + 14, BOARD_Y + 26, UI.ink, 1);

  const rowsPerColumn = 9;
  for (let i = 0; i < summary.holes.length; i += rowsPerColumn) {
    const x = BOARD_X + 14 + (i / rowsPerColumn) * 145;
    paintText(g, "HÅL  SLAG  PAR  +/-", x, BOARD_Y + 46, UI.navy);
    summary.holes.slice(i, i + rowsPerColumn).forEach((row, index) => {
      const y = BOARD_Y + 62 + index * 12;
      if (index % 2 === 0) {
        g.fillStyle(UI.paper, 1);
        g.fillRect(x - 2, y - 2, 122, 11);
      }
      paintText(g, String(row.hole).padStart(2), x + 6, y, UI.ink);
      paintText(g, String(row.strokes).padStart(2), x + 36, y, UI.ink);
      paintText(g, String(row.par), x + 72, y, UI.muted);
      paintText(g, row.toParLabel.padStart(3), x + 96, y, row.strokes > row.par ? UI.rust : UI.navy);
    });
  }
  paintModel(g, "champion", BOARD_X + BOARD_W - 82, BOARD_Y + 67);

  const footY = BOARD_Y + BOARD_H - 48;
  paintText(g, `TOTAL  ${summary.totalLabel}`, BOARD_X + 14, footY, UI.rust, 1);
  paintText(
    g,
    summary.toParLabel,
    BOARD_X + BOARD_W - 14 - textWidth(summary.toParLabel),
    footY,
    UI.gold,
    1,
  );

  if (summary.klirrLine) {
    paintText(g, summary.klirrLine, BOARD_X + 14, footY + 14, UI.gold, 1);
  }
  if (summary.bestLine) {
    paintText(
      g,
      summary.bestLine,
      BOARD_X + BOARD_W - 14 - textWidth(summary.bestLine),
      footY + 14,
      UI.navy,
      1,
    );
  }

  const hint = summary.hasRoom
    ? "R TILL RUM   ESC LÄMNA"
    : "SPACE NY RUNDA   ESC LOBBY";
  paintText(
    g,
    hint,
    Math.round((VIEW_W - textWidth(hint)) / 2),
    BOARD_Y + BOARD_H - 16,
    UI.muted,
    1,
  );
}

function drawPrize(g: PixelGfx, prize: Standing["prize"], x: number, y: number) {
  if (prize === "TOAPAPPER") {
    // Paper tail, torn edge and perforation behind the roll.
    const rect = (dx: number, dy: number, w: number, h: number, color: number) => {
      g.fillStyle(color, 1);
      g.fillRect(x + dx, y + dy, w, h);
    };
    rect(7, 9, 16, 17, UI.ink);
    rect(8, 10, 14, 15, 0xffffff);
    for (let i = 8; i < 22; i += 4) {
      rect(i, 21, 2, 1, 0x8899af);
      rect(i, 25, 2, 1, 0xffffff);
    }
    rect(4, 2, 16, 17, UI.ink);
    rect(2, 4, 20, 13, UI.ink);
    rect(1, 7, 22, 7, UI.ink);
    rect(5, 3, 14, 15, 0xc3d2e8);
    rect(3, 5, 18, 11, 0xffffff);
    rect(2, 7, 20, 7, 0xffffff);
    rect(6, 3, 2, 15, 0xc3d2e8);
    rect(8, 5, 2, 11, 0xc3d2e8);
    rect(4, 7, 3, 7, 0x995630);
    rect(4, 8, 2, 5, UI.ink);
    return;
  }
  const palette = prize === "SILVER"
    ? { gold: 0xbacada, handles: 0x879db6, sun: 0xf0fbff, brass: 0x647692, plate: 0xc8d7e7 }
    : prize === "BRONS"
      ? { gold: 0xcb7647, handles: 0xa65531, sun: 0xffbb89, brass: 0x873f22, plate: 0xd88755 }
      : undefined;
  paintModel(g, "trophy", x, y, palette);
}

function drawGroupBoard(g: PixelGfx, summary: ResultsSummary, standings: Standing[]) {
  drawWindow(g, 8, 24, 496, 230);
  const center = (label: string, x: number, y: number, color: number) =>
    paintText(g, label, Math.round(x - textWidth(label) / 2), y, color);
  paintText(g, summary.title, 20, 34, UI.rust);
  paintText(g, summary.courseLabel, 492 - textWidth(summary.courseLabel), 34, UI.navy);
  const holes = standings[0]!.card.holes;
  const column = (i: number) => Math.round(316 + (i - (holes.length - 1) / 2) * Math.min(24, 220 / holes.length));
  paintText(g, "PLACERING", 20, 62, UI.navy);
  paintText(g, "HÅL", 180, 51, UI.navy);
  paintText(g, "PAR", 180, 62, UI.muted);
  holes.forEach(({ hole, par }, i) => {
    center(String(hole), column(i), 51, UI.navy);
    center(String(par), column(i), 62, UI.muted);
  });
  center("SLAG", 447, 62, UI.navy);
  center("+/-", 481, 62, UI.navy);
  const height = 144 / standings.length;
  standings.forEach((player, index) => {
    const top = 76 + index * height;
    const y = top + height / 2;
    g.fillStyle(player.you ? 0xdce9fa : UI.paper, 1);
    g.fillRect(15, top, 482, height - 2);
    center(String(player.rank), 24, y - 4, UI.navy);
    drawPrize(g, player.prize, 32, y - 14);
    paintText(g, player.name.toUpperCase(), 59, y - 10, UI.ink);
    paintText(g, player.prize, 59, y + 2, UI.navy);
    if (player.you) paintText(g, "DU", 124, y + 2, UI.rust);
    player.card.holes.forEach(({ strokes, par }, i) => {
      const color = strokes === par ? UI.ink : strokes > par ? UI.rust : 0x126243;
      center(String(strokes), column(i), y - 4, color);
    });
    center(String(player.total), 447, y - 4, UI.ink);
    center(player.relative, 481, y - 4, UI.navy);
  });
  if (summary.klirrLine) paintText(g, summary.klirrLine, 20, 232, UI.navy);
  if (summary.bestLine) paintText(g, summary.bestLine, 492 - textWidth(summary.bestLine), 232, UI.navy);
}
