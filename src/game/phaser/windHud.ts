import { courseWind } from "@/content/courses/catalog";
import type { CourseDef } from "@/content/courses/types";
import { windHudLabel, type WindCompass } from "@/game/sim/wind";
import { UI, type PixelGfx } from "./pixelUi";

export function courseWindLabel(course: CourseDef): string {
  return windHudLabel(courseWind(course));
}

function arrowDelta(toward: WindCompass): { dx: number; dy: number } {
  switch (toward) {
    case "STILLA":
      return { dx: 0, dy: 0 };
    case "NORR":
      return { dx: 0, dy: -1 };
    case "NORDÖST":
      return { dx: 1, dy: -1 };
    case "ÖSTER":
      return { dx: 1, dy: 0 };
    case "SYDÖST":
      return { dx: 1, dy: 1 };
    case "SÖDER":
      return { dx: 0, dy: 1 };
    case "SYDVÄST":
      return { dx: -1, dy: 1 };
    case "VÄSTER":
      return { dx: -1, dy: 0 };
    case "NORDVÄST":
      return { dx: -1, dy: -1 };
    default: {
      const _exhaustive: never = toward;
      throw new Error(`Okänt väderstreck: ${_exhaustive}`);
    }
  }
}

/** Liten pixelpil som pekar dit vinden driver discen. */
export function drawWindArrow(g: PixelGfx, cx: number, cy: number, toward: WindCompass) {
  const { dx, dy } = arrowDelta(toward);
  g.fillStyle(UI.navy, 1);
  g.fillRect(cx - 1, cy - 1, 3, 3);
  if (dx === 0 && dy === 0) return;
  g.fillStyle(UI.gold, 1);
  for (let step = 1; step <= 6; step += 1) {
    g.fillRect(cx + dx * step, cy + dy * step, 2, 2);
  }
  g.fillRect(cx + dx * 7 - dy, cy + dy * 7 + dx, 2, 2);
  g.fillRect(cx + dx * 7 + dy, cy + dy * 7 - dx, 2, 2);
}
