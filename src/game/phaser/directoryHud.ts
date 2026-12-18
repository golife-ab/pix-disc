import type { Directory } from "@/cloud/lobby-directory";
import { COURSE_LABELS, MAX_ROOM_SEATS } from "../sim/lobby";
import { compactDisplayName } from "@/profile/display-name";
import { drawWindow, UI, type PixelGfx } from "./pixelUi";
import { paintText } from "./font";
import type { HudButton } from "./hudButtons";

export function directoryPanel(data: Directory | null, page: number, g?: PixelGfx) {
  const groups = data?.groups ?? [], players = data?.players ?? [];
  const pages = Math.max(1, Math.ceil(groups.length / 5), Math.ceil(players.length / 6));
  const index = Math.min(page, pages - 1);
  const buttons: HudButton[] = groups.slice(index * 5, index * 5 + 5).map((group, i) => ({
    id: "group:" + group.code, x: 290, y: 92 + i * 26, w: 206, h: 21,
    label: compactDisplayName(group.name).slice(0, 12) + "  " + COURSE_LABELS[group.course].replace("–", "-"),
    shortcut: group.size + "/" + MAX_ROOM_SEATS, enabled: true,
  }));
  if (pages > 1) {
    buttons.push({ id: "directory:prev", x: 290, y: 229, w: 96, h: 18, label: "FÖRRA", shortcut: "", enabled: index > 0 },
      { id: "directory:next", x: 400, y: 229, w: 96, h: 18, label: "NÄSTA", shortcut: "", enabled: index + 1 < pages });
  }
  if (g) {
    drawWindow(g, 8, 68, 268, 118);
    paintText(g, "RUMSKOD  KLICKA ELLER SKRIV", 18, 83, UI.ink);
    drawWindow(g, 8, 190, 268, 66);
    paintText(g, "I LOBBYN  " + players.length, 18, 200, UI.rust);
    players.slice(index * 6, index * 6 + 6).forEach((p, i) => {
      paintText(g, compactDisplayName(p.name).slice(0, 12) + " " + p.code, 18 + i % 2 * 128, 214 + Math.floor(i / 2) * 12, UI.ink);
    });
    drawWindow(g, 282, 68, 222, 188);
    paintText(g, "GÅ MED I GRUPP   " + (index + 1) + "/" + pages, 292, 79, UI.rust);
    if (!buttons.length) paintText(g, data ? "INGA LEDIGA GRUPPER" : "ANVÄND RUMSKOD", 292, 107, UI.navy);
  }
  return buttons;
}
