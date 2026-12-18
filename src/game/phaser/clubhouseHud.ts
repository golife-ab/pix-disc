import type { ClubHotspot } from "@/content/clubhouse-floor";
import { paintText, textWidth } from "@/game/phaser/font";
import { type HudButton } from "@/game/phaser/hudButtons";
import {
  UI,
  VIEW_H,
  VIEW_W,
  drawCursor,
  drawWindow,
  hexColor,
  type PixelGfx,
} from "@/game/phaser/pixelUi";
import { paintInterior, paintRunner } from "@/game/phaser/interiorArt";
import { paintModel } from "@/game/phaser/models";
import { WORLD } from "@/game/phaser/worldArt";
import type { LeaderboardRow } from "@/game/sim/leaderboard";
import type { CourseChoice } from "@/game/sim/lobby";

export type ClubhouseLaunch = {
  roomCode: string | null;
  returnTo: "lobby" | "practice";
  courseId: CourseChoice;
  host: boolean;
  /** Online roster uids when entering from an RTDB room (for ready-pad launch). */
  seatUids: string[];
};

export function clubhouseActionButtons(input: {
  atHotspot: boolean;
  boardOpen: boolean;
  hotspotLabel: string | null;
  canStart?: boolean;
}): HudButton[] {
  const y = VIEW_H - 20;
  const spaceLabel = input.boardOpen
    ? "STÄNG"
    : input.canStart
      ? "STARTA"
      : input.atHotspot
        ? (input.hotspotLabel ?? "ÖPPNA")
        : "GÅ";
  return [
    {
      id: "club:space",
      x: 4,
      y,
      w: 140,
      h: 16,
      label: spaceLabel,
      shortcut: "SPACE",
      enabled: input.boardOpen || input.atHotspot,
    },
    {
      id: "club:leave",
      x: 148,
      y,
      w: 120,
      h: 16,
      label: "LÄMNA",
      shortcut: "K",
      enabled: true,
    },
    {
      id: "club:esc",
      x: 272,
      y,
      w: 236,
      h: 16,
      label: input.boardOpen ? "STÄNG TAVLA" : "TILLBAKA",
      shortcut: "ESC",
      enabled: true,
    },
  ];
}

export function drawClubhouseChrome(g: PixelGfx, message: string | null, online: boolean) {
  drawWindow(g, 8, 8, 200, 24);
  paintText(g, "KLUBBHUS", 16, 16, UI.rust);
  paintText(g, "PILAR GÅ  SPACE VÄLJ", 78, 16, UI.navy);
  const net = online ? "ONLINE" : "BARA DENNA FLIK";
  drawWindow(g, VIEW_W - 112, 8, 104, 20);
  paintText(g, net, VIEW_W - 60 - textWidth(net) / 2, 14, UI.navy);
  if (message) {
    drawWindow(g, 212, 8, 184, 20);
    paintText(g, message, 304 - textWidth(message) / 2, 14, UI.rust);
  }
}

export function drawBoardPanel(g: PixelGfx, rows: readonly LeaderboardRow[]) {
  drawWindow(g, 72, 56, 368, 176);
  paintText(g, "ANSLAGSTAVLA", 88, 66, UI.rust, 1);
  paintModel(g, "trophy", 404, 62);
  paintText(g, "NR  NAMN        RATING   BÄSTA", 88, 84, UI.muted, 1);
  if (rows.length === 0) {
    paintText(g, "INGEN RUNDADATA ÄN", 88, 110, UI.ink, 1);
  } else {
    rows.forEach((row, i) => {
      const y = 100 + i * 14;
      const name = row.name.length > 10 ? `${row.name.slice(0, 9)}.` : row.name;
      const best = row.bestLabel === "—" ? "-" : row.bestLabel;
      const line = `${String(row.rank).padStart(2, " ")}  ${name.padEnd(11, " ")} ${row.ratingLabel.padStart(7, " ")}  ${best}`;
      paintText(g, line, 88, y, UI.ink, 1);
    });
  }
  paintText(g, "SPACE/ESC STÄNG", 88, 214, UI.muted, 1);
}

export function drawHotspotHint(g: PixelGfx, label: string, x: number, y: number) {
  const tw = textWidth(label);
  const lx = x - Math.floor(tw / 2);
  const ly = y - 6;
  g.fillStyle(UI.ink, 1);
  g.fillRect(lx - 4, ly - 2, tw + 8, 11);
  drawCursor(g, lx - 14, ly);
  paintText(g, label, lx, ly, UI.cream, 1);
}

/** Name + väska plate above a remote (or local) body. */
export function drawPresenceTag(
  g: PixelGfx,
  name: string,
  bagSlots: number,
  x: number,
  y: number,
  ready: boolean,
) {
  const label = `${name.trim() || "SPELARE"} / ${bagSlots}${ready ? " REDO" : ""}`;
  const tw = textWidth(label);
  const lx = Math.max(3, Math.min(VIEW_W - tw - 3, Math.round(x - tw / 2)));
  const ly = Math.round(y - 18);
  g.fillStyle(UI.ink, 0.85);
  g.fillRect(lx - 3, ly - 2, tw + 6, 11);
  paintText(g, label, lx, ly, ready ? UI.gold : UI.cream, 1);
}

export function paintClubHotspot(g: PixelGfx, spot: ClubHotspot) {
  const { x, y, w, h } = spot;
  g.fillStyle(UI.shadow, 0.28);
  g.fillRect(x + 2, y + h - 1, w - 2, 4);
  switch (spot.id) {
    case "board":
      paintModel(g, "bulletin", x, y);
      break;
    case "shopDoor":
      paintModel(g, "shop-door", x, y);
      break;
    case "ready":
      g.fillStyle(UI.ink, 1);
      g.fillRect(x, y, w, h);
      g.fillStyle(hexColor(WORLD.teeHi), 1);
      g.fillRect(x + 1, y + 1, w - 2, h - 2);
      g.fillStyle(0x23705b, 1);
      g.fillRect(x + 3, y + 3, w - 6, h - 6);
      g.fillStyle(UI.meter, 1);
      g.fillRect(x + 6, y + 6, w - 12, h - 12);
      paintText(g, ">>", x + 10, y + 16, UI.cream);
      paintText(g, "<<", x + 51, y + 16, UI.cream);
      g.fillStyle(UI.cream, 1);
      g.fillRect(x + 35, y + 6, 2, h - 12);
      break;
  }
  const labelX = x + (w - textWidth(spot.label)) / 2;
  const labelY = y - 11;
  g.fillStyle(UI.navy, 1);
  g.fillRect(labelX - 4, labelY - 2, textWidth(spot.label) + 8, 11);
  paintText(g, spot.label, labelX, labelY, UI.cream);
}

export function paintClubhouseRoom(g: PixelGfx, w: number, h: number) {
  paintInterior(g, w, h, [48, 427]);
  paintRunner(g, 96, h, 0xaa473d);
  // East branch of the carpet leads to the shop door.
  g.fillStyle(hexColor(WORLD.wallEdge), 1);
  g.fillRect(283, 160, 157, 36);
  g.fillStyle(0xaa473d, 1);
  g.fillRect(272, 161, 168, 34);
  g.fillStyle(hexColor(WORLD.path), 1);
  g.fillRect(276, 166, 164, 2);
  g.fillRect(276, 188, 164, 2);
  for (const x of [10, 153, 333, 476]) paintModel(g, "plant", x, 58);
  for (const x of [94, 366]) {
    g.fillStyle(hexColor(WORLD.wallEdge), 1);
    g.fillRect(x, 78, 52, 4);
    g.fillStyle(hexColor(WORLD.awningA), 1);
    g.fillRect(x, 78, 52, 2);
    paintModel(g, "trophy", x + 2, 50);
    paintModel(g, "trophy", x + 26, 50, { gold: 0xbfcedd, handles: 0x8299b2, sun: 0xf0fbff });
  }
}
