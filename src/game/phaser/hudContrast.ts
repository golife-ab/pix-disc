import { UI } from "@/game/phaser/pixelUi";

/** Fill + label ink for HUD plates. Disabled must stay readable (not muted-on-muted). */
export function hudButtonPaint(enabled: boolean, selected: boolean): {
  fill: number;
  ink: number;
  shortcut: number;
} {
  if (!enabled) {
    return { fill: UI.cream, ink: UI.muted, shortcut: UI.muted };
  }
  return {
    fill: UI.cream,
    ink: selected ? UI.rust : UI.ink,
    shortcut: selected ? UI.rust : UI.navy,
  };
}
