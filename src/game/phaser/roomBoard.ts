import { COURSE_CHOICES, resolveCourseDef } from "@/content/courses/catalog";
import { COURSE_LABELS, type LobbyRoom } from "../sim/lobby";
import { paintText } from "./font";
import { drawButtons, type HudButton } from "./hudButtons";
import { drawWindow, UI, type PixelGfx } from "./pixelUi";

const courses = COURSE_CHOICES.map((id, i) => {
  const { holes } = resolveCourseDef(id);
  const par = holes.reduce((sum, h) => sum + h.par, 0);
  const length = holes.reduce((sum, h) => sum + h.lengthM, 0);
  return {
    id, x: 98, y: 81 + i * 31, w: 316, h: 26,
    label: COURSE_LABELS[id].replace("–", "-").padEnd(11) +
      (holes.length + " HÅL").padEnd(9) + ("PAR " + par).padEnd(10) + length + " M",
    shortcut: String(i + 1),
  };
});

export function courseBoardButtons(room: LobbyRoom, cursor: number): HudButton[] {
  return courses.map((c, i) => ({
    ...c, enabled: room.host, selected: cursor === i,
    label: (room.courseId === c.id ? "> " : "  ") + c.label,
    shortcut: room.host ? c.shortcut : "",
  }));
}

export function drawCourseBoard(g: PixelGfx, room: LobbyRoom, cursor: number, message: string | null) {
  drawWindow(g, 84, 36, 344, 203);
  paintText(g, room.host ? "VÄLJ BANA" : "VÄRDEN VÄLJER BANA", 101, 62, UI.rust);
  paintText(g, "RUM " + room.code, 356, 62, UI.navy);
  drawButtons(g, courseBoardButtons(room, cursor));
  paintText(g, message || (room.host ? "PILAR  ENTER VÄLJ" : "VALD  " + COURSE_LABELS[room.courseId]), 101, 217, UI.navy);
  paintText(g, "STÄNG  ESC", 350, 217, UI.rust);
}

export function drawRoomHeader(g: PixelGfx, room: LobbyRoom, message: string | null) {
  const count = room.seats.filter(s => !s.empty).length;
  drawWindow(g, 6, 5, 500, 26);
  paintText(g, "RUM " + room.code, 16, 15, UI.rust);
  paintText(g, room.seats.filter(s => !s.empty && s.ready).length + "/" + count + " REDO", 90, 15, UI.navy);
  paintText(g, "BANA  " + COURSE_LABELS[room.courseId].replace("–", "-"), 188, 15, UI.ink);
  paintText(g, message || (room.host ? "DU ÄR VÄRD" : "R  MARKERA REDO"), 343, 15, UI.rust);
}
