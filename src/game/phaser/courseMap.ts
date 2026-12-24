import { roundBoard } from "../sim/round-board";
import type Phaser from "phaser";
import type { CourseDef, WorldPoint } from "@/content/courses/types";
import { courseWind } from "@/content/courses/catalog";
import { windToward } from "@/game/sim/wind";
import { paintCourseOverview } from "./coursePreview";
import { paintText, paintTextOutlined } from "./font";
import { drawWindow, UI, type PixelGfx } from "./pixelUi";
import { courseWindLabel, drawWindArrow } from "./windHud";

export const MAP_BUTTON = { x: 426, y: 60, w: 82, h: 18 };

export function drawMapButton(g: PixelGfx) {
  const { x, y, w, h } = MAP_BUTTON;
  drawWindow(g, x, y, w, h);
  paintText(g, "KARTA   Q", x + 12, y + 6, UI.navy);
}

/** Static terrain below live positions. Coordinates here are in world pixels. */
export function createCourseMap(scene: Phaser.Scene, course: CourseDef) {
  const key = "course-map";
  if (scene.textures.exists(key)) scene.textures.remove(key);
  const texture = scene.textures.createCanvas(key, 456, 214);
  if (!texture) throw new Error("Kartan fick ingen textur.");
  const { x, y } = paintCourseOverview(texture.context, course.id, 456, 214);
  texture.refresh();
  const terrain = scene.add.image(28, 37, key).setOrigin(0).setScrollFactor(0).setDepth(10001).setVisible(false);
  const marks = scene.add.graphics().setScrollFactor(0).setDepth(10002);
  function marker(p: WorldPoint, color: number) {
    const px = Math.min(480, Math.max(32, x(p.x) + 28));
    const py = Math.min(247, Math.max(41, y(p.y) + 37));
    marks.fillStyle(UI.ink).fillRect(px - 3, py - 3, 7, 7);
    marks.fillStyle(color).fillRect(px - 2, py - 2, 5, 5);
  }
  return {
    terrain,
    hide() {
      terrain.setVisible(false);
      marks.clear();
    },
    show(g: PixelGfx, current: number, local: WorldPoint, others: WorldPoint[], toTee = false, finished = false) {
      terrain.setVisible(true);
      marks.clear();
      drawWindow(g, 21, 12, 470, 264);
      const next = toTee ? course.holes[current + 1] : undefined;
      const target = next ?? course.holes[current]!;
      paintText(g, `KARTA   ${next ? "TEE" : "HÅL"} ${target.number}   PAR ${target.par}`, 34, 22, UI.navy);
      paintText(g, "Q  STÄNG", 418, 22, UI.rust);
      paintText(g, "DU", 47, 259, UI.navy);
      paintText(g, "MEDSPELARE", 105, 259, UI.navy);
      paintText(g, finished ? "ANSLAGSTAVLA" : next ? "NÄSTA TEE" : "AKTUELL KORG", 214, 259, UI.navy);
      const wind = courseWind(course);
      drawWindArrow(g, 348, 262, windToward(wind));
      paintText(g, courseWindLabel(course), 360, 259, UI.navy);
      for (const [px, color] of [[35, UI.sky], [93, UI.rust], [202, UI.gold]] as const) {
        g.fillStyle(color);
        g.fillRect(px, 259, 7, 7);
      }
      for (const p of others) marker(p, UI.rust);
      marker(local, UI.sky);
      for (const [index, hole] of course.holes.entries()) {
        const px = x(hole.basket.x) + 28;
        const py = y(hole.basket.y) + 37;
        const label = String(hole.number);
        const active = !finished && !next && index === current;
        const left = px > 462 ? px - 16 : px + 7;
        if (active) marks.fillStyle(UI.gold).fillRect(px + 1, py - 6, 4, 3);
        paintTextOutlined(marks, label, left, py - 8, active ? 0xffdf75 : UI.paper, UI.ink);
      }
      if (finished || next) {
        const point = next?.tee ?? roundBoard(course);
        marker(point, UI.gold);
        const left = Math.max(34, Math.min(436, x(point.x) + 10));
        paintTextOutlined(marks, next ? `TEE ${next.number}` : "TAVLA", left, Math.max(41, y(point.y) + 23), 0xffdf75, UI.ink);
      }
    },
  };
}
