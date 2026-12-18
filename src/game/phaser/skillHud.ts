import { paintText } from "./font";
import { drawWindow, drawCursor, UI, type PixelGfx } from "./pixelUi";
import { earnedPoints, MAX_RANK, powerLimit, remaining, SKILLS, type Progress } from "../sim/skills";

export function skillHit(x: number, y: number, open: boolean) {
  if (x >= 350 && x < 508 && y >= 35 && y < 57) return "toggle";
  if (!open || x < 112 || x >= 400) return;
  if (y >= 205 && y < 228) return "toggle";
  const index = Math.floor((y - 112) / 29);
  return SKILLS[index];
}

export function drawSkills(g: PixelGfx, p: Progress, open: boolean, cursor: number) {
  const points = remaining(p);
  const level = earnedPoints(p.xp) + 1;
  drawWindow(g, 350, 35, 158, 22);
  paintText(g, `NIVÅ ${level}  ${p.xp} XP  P${points ? " +" + points : ""}`, 360, 43, points ? UI.rust : UI.navy);
  if (!open) return;
  drawWindow(g, 102, 52, 308, 184);
  paintText(g, "FÄRDIGHETER", 118, 66, UI.navy);
  paintText(g, `${points} POÄNG`, 330, 66, UI.rust);
  const next = 25 * level * level;
  const max = level > MAX_RANK * SKILLS.length;
  paintText(g, max ? "MAXNIVÅ" : `${next - p.xp} XP TILL NÄSTA NIVÅ`, 118, 83, UI.muted);
  g.fillStyle(UI.well);
  g.fillRect(118, 96, 276, 5);
  g.fillStyle(UI.gold);
  g.fillRect(118, 96, max ? 276 : Math.floor(276 * (p.xp - 25 * (level - 1) ** 2) / (next - 25 * (level - 1) ** 2)), 5);
  const labels = ["DISTANS", "PRECISION", "KONTROLL"];
  const values = [`KRAFT ${powerLimit(p)}%`, "FINARE SIKTE", "HÖJD OCH VINKEL"];
  SKILLS.forEach((key, i) => {
    const y = 112 + 29 * i;
    g.fillStyle(i === cursor ? 0xffdf96 : UI.paper);
    g.fillRect(112, y, 288, 26);
    if (cursor === i) drawCursor(g, 118, y + 12);
    paintText(g, labels[i]!, 130, y + 9, UI.ink);
    paintText(g, values[i]!, 205, y + 9, UI.muted);
    for (let j = 0; j < MAX_RANK; j++) {
      g.fillStyle(j < p[key] ? UI.meter : UI.cream);
      g.fillRect(310 + j * 14, y + 7, 11, 12);
    }
    if (points && p[key] < MAX_RANK) paintText(g, "+", 380, y + 9, UI.rust);
  });
  paintText(g, points ? "ENTER  HÖJ VALD" : "SPELA HÅL FÖR XP", 118, 211, UI.navy);
  paintText(g, "ESC  STÄNG", 326, 211, UI.rust);
}
