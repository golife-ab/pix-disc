import { paintText } from "./font";
import { drawWindow, drawCursor, UI, type PixelGfx } from "./pixelUi";
import {
  aimStep, angleDivisions, earnedPoints, MAX_RANK, powerLimit, remaining, SKILLS,
  type Progress, type Skill,
} from "../sim/skills";

export const UPGRADE_X = 392;
const ROW_Y = 108;
const ROW_H = 32;

export function skillHit(x: number, y: number, open: boolean, lobby = false) {
  if (!open) {
    if (lobby && x >= 356 && x < 508 && y >= 5 && y < 40) return "toggle";
    if (!lobby && x >= 350 && x < 508 && y >= 35 && y < 57) return "toggle";
    return;
  }
  if (x < 78 || x >= 434) return;
  if (y >= 221 && y < 246 && x >= 350) return "toggle";
  if (y < ROW_Y || (y - ROW_Y) % ROW_H >= 29) return;
  return SKILLS[Math.floor((y - ROW_Y) / ROW_H)];
}

export function skillValue(p: Progress, key: Skill) {
  switch (key) {
    case "distance": return powerLimit(p) + "%";
    case "accuracy": return aimStep(p.accuracy) + " GR";
    case "control": return angleDivisions(p.control) + " STEG";
  }
}

const HELP = [
  "HÖGRE MAXKRAFT GER LÄNGRE KAST",
  "FÄRRE GRADER PER STEG GER FINARE SIKTE",
  "FLER STEG FÖR HYZER OCH NOSVINKEL",
];

export function drawSkills(g: PixelGfx, p: Progress, open: boolean, cursor: number, lobby = false) {
  const points = remaining(p);
  const level = earnedPoints(p.xp) + 1;
  if (!open) {
    const label = `NIVÅ ${level}  ${p.xp} XP`;
    if (lobby) {
      drawWindow(g, 356, 5, 152, 35);
      paintText(g, "MIN SPELARE        P", 367, 12, UI.navy);
      paintText(g, label + (points ? "  +" + points : ""), 367, 25, points ? UI.rust : UI.muted);
    } else {
      drawWindow(g, 350, 35, 158, 22);
      paintText(g, label + "  P" + (points ? " +" + points : ""), 360, 43, points ? UI.rust : UI.navy);
    }
    return;
  }

  drawWindow(g, 68, 40, 376, 208);
  paintText(g, `MIN SPELARE   NIVÅ ${level}`, 84, 53, UI.navy);
  paintText(g, `${points} POÄNG KVAR`, 339, 53, UI.rust);
  const next = 25 * level ** 2;
  const previous = 25 * (level - 1) ** 2;
  const max = level > MAX_RANK * SKILLS.length;
  paintText(g, `${p.xp} XP   ` + (max ? "MAXNIVÅ" : `${next - p.xp} XP TILL NÄSTA NIVÅ`), 84, 68, UI.muted);
  g.fillStyle(UI.well);
  g.fillRect(84, 81, 344, 5);
  g.fillStyle(UI.gold);
  g.fillRect(84, 81, max ? 344 : Math.floor(344 * (p.xp - previous) / (next - previous)), 5);
  paintText(g, "FÄRDIGHET", 96, 95, UI.navy);
  paintText(g, "NU", 252, 95, UI.navy);
  paintText(g, "NÄSTA", 322, 95, UI.navy);
  const labels = ["DISTANS", "PRECISION", "KONTROLL"];
  SKILLS.forEach((key, i) => {
    const y = ROW_Y + ROW_H * i;
    const rank = p[key];
    const canBuy = points > 0 && rank < MAX_RANK;
    g.fillStyle(i === cursor ? 0xffdf96 : UI.paper);
    g.fillRect(78, y, 356, 29);
    if (cursor === i) drawCursor(g, 84, y + 14);
    paintText(g, labels[i]!, 96, y + 11, UI.ink);
    for (let j = 0; j < MAX_RANK; j++) {
      g.fillStyle(j < rank ? UI.meter : 0xe2ceb0);
      g.fillRect(170 + j * 13, y + 9, 10, 11);
    }
    const nextValue = rank === MAX_RANK ? "MAX" : skillValue({ ...p, [key]: rank + 1 }, key);
    paintText(g, skillValue(p, key), 252, y + 11, UI.ink);
    paintText(g, nextValue, 322, y + 11, canBuy ? UI.navy : UI.muted);
    if (canBuy) {
      g.fillStyle(UI.navy);
      g.fillRect(UPGRADE_X, y + 3, 38, 23);
      paintText(g, "+", UPGRADE_X + 13, y + 7, UI.paper, 2);
    }
  });
  paintText(g, HELP[cursor]!, 84, 208, UI.navy);
  paintText(g, max ? "ALLA FÄRDIGHETER MAXADE" : points ? "ENTER  HÖJ VALD" : "SPELA HÅL FÖR XP", 84, 230, UI.rust);
  paintText(g, "ESC  STÄNG", 360, 230, UI.rust);
}
