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
import { WORLD } from "@/game/phaser/worldArt";
import type { LeaderboardRow } from "@/game/sim/leaderboard";
import type { CourseChoice } from "@/game/sim/lobby";

const FLOOR_A = hexColor(WORLD.woodShade);
const FLOOR_B = hexColor(WORLD.wood);
const WALL = hexColor(WORLD.wall);
const WALL_SHADE = hexColor(WORLD.wallShade);
const WALL_EDGE = hexColor(WORLD.wallEdge);
const PATH = hexColor(WORLD.path);
const PATH_EDGE = hexColor(WORLD.pathEdge);
const ROOF = hexColor(WORLD.roof);
const MAT = hexColor(WORLD.awningB);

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
  drawWindow(g, 8, 8, 200, 28);
  paintText(g, "KLUBBHUS", 16, 16, UI.rust, 1);

  const net = online ? "ONLINE" : "BARA DENNA FLIK";
  paintText(g, net, VIEW_W - 8 - textWidth(net), 12, online ? UI.gold : UI.cream, 1);
  if (message) {
    paintText(g, message, Math.round((VIEW_W - textWidth(message)) / 2), 44, UI.rust, 1);
  }
}

export function drawBoardPanel(g: PixelGfx, rows: readonly LeaderboardRow[]) {
  drawWindow(g, 72, 56, 368, 176);
  paintText(g, "ANSLAGSTAVLA", 88, 66, UI.rust, 1);
  paintText(g, "#  NAMN         RATING   BÄSTA", 88, 84, UI.muted, 1);
  if (rows.length === 0) {
    paintText(g, "INGEN RUNDADATA ÄN", 88, 110, UI.ink, 1);
  } else {
    rows.forEach((row, i) => {
      const y = 100 + i * 14;
      const name = row.name.length > 10 ? `${row.name.slice(0, 9)}.` : row.name;
      const line = `${String(row.rank).padStart(2, " ")}  ${name.padEnd(11, " ")} ${row.ratingLabel.padStart(7, " ")}  ${row.bestLabel}`;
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
  const label = `${name.trim() || "SPELARE"} · ${bagSlots}${ready ? " ★" : ""}`;
  const tw = textWidth(label);
  const lx = Math.round(x - tw / 2);
  const ly = Math.round(y - 18);
  g.fillStyle(UI.ink, 0.85);
  g.fillRect(lx - 3, ly - 2, tw + 6, 11);
  paintText(g, label, lx, ly, ready ? UI.gold : UI.cream, 1);
}

export function paintClubHotspot(g: PixelGfx, spot: ClubHotspot) {
  switch (spot.id) {
    case "board":
      g.fillStyle(UI.shadow, 1);
      g.fillRect(spot.x + 2, spot.y + spot.h, spot.w - 2, 3);
      g.fillStyle(UI.ink, 1);
      g.fillRect(spot.x, spot.y, spot.w, spot.h);
      g.fillStyle(hexColor(WORLD.tee), 1);
      g.fillRect(spot.x + 2, spot.y + 2, spot.w - 4, spot.h - 4);
      g.fillStyle(UI.navy, 1);
      g.fillRect(spot.x + 8, spot.y + 8, spot.w - 16, 6);
      g.fillStyle(UI.rust, 1);
      g.fillRect(spot.x + 8, spot.y + 18, spot.w - 16, 4);
      g.fillStyle(UI.gold, 1);
      g.fillRect(spot.x + 8, spot.y + 26, spot.w - 16, 4);
      return;
    case "shopDoor":
      g.fillStyle(hexColor(WORLD.door), 1);
      g.fillRect(spot.x, spot.y, spot.w, spot.h);
      g.fillStyle(hexColor(WORLD.roofEdge), 1);
      g.fillRect(spot.x, spot.y, spot.w, 4);
      g.fillStyle(UI.gold, 1);
      g.fillRect(spot.x + spot.w - 10, spot.y + spot.h / 2, 3, 3);
      return;
    case "ready":
      g.fillStyle(PATH_EDGE, 1);
      g.fillRect(spot.x, spot.y, spot.w, spot.h);
      g.fillStyle(PATH, 1);
      g.fillRect(spot.x + 2, spot.y + 2, spot.w - 4, spot.h - 4);
      g.fillStyle(UI.meter, 1);
      g.fillRect(spot.x + 8, spot.y + 12, spot.w - 16, 8);
      return;
    default: {
      const _exhaustive: never = spot.id;
      return _exhaustive;
    }
  }
}

/** Walkable klubbhus: wood floor, plaster wall, path to board + shop door. */
export function paintClubhouseRoom(g: PixelGfx, w: number, h: number) {
  g.fillStyle(FLOOR_A, 1);
  g.fillRect(0, 0, w, h);
  g.fillStyle(FLOOR_B, 1);
  for (let y = 88; y < h; y += 16) {
    for (let x = 0; x < w; x += 16) {
      if (((x + y) / 16) % 2 === 0) g.fillRect(x, y, 16, 16);
    }
  }

  // Path from spawn toward board and east door
  g.fillStyle(PATH_EDGE, 1);
  g.fillRect(236, 100, 40, h - 100);
  g.fillStyle(PATH, 1);
  g.fillRect(238, 102, 36, h - 102);
  g.fillStyle(PATH_EDGE, 1);
  g.fillRect(260, 160, 180, 28);
  g.fillStyle(PATH, 1);
  g.fillRect(262, 162, 176, 24);

  // Exit mat south
  g.fillStyle(MAT, 1);
  g.fillRect(236, 248, 40, 12);
  g.fillStyle(WALL_EDGE, 1);
  g.fillRect(236, 248, 40, 1);

  // Back wall
  g.fillStyle(WALL_SHADE, 1);
  g.fillRect(0, 0, w, 88);
  g.fillStyle(WALL, 1);
  g.fillRect(0, 0, w, 80);
  g.fillStyle(ROOF, 1);
  g.fillRect(0, 0, w, 10);
  g.fillStyle(WALL_EDGE, 1);
  g.fillRect(0, 80, w, 8);

  for (const wx of [40, 360, 440]) {
    g.fillStyle(hexColor(WORLD.window), 1);
    g.fillRect(wx, 28, 28, 20);
    g.fillStyle(hexColor(WORLD.roofHi), 1);
    g.fillRect(wx + 2, 30, 10, 6);
  }
}
