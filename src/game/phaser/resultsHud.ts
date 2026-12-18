import { paintModel } from "./models";
import { paintText, textWidth } from "@/game/phaser/font";
import { type HudButton } from "@/game/phaser/hudButtons";
import { UI, VIEW_H, VIEW_W, drawWindow, type PixelGfx } from "@/game/phaser/pixelUi";
import {
  resultsActionLabel,
  resultsActionShortcut,
  resultsActions,
  type ResultsSummary,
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
