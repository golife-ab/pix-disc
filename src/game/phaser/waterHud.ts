import { drawButtons, type HudButton } from "./hudButtons";
import { paintText } from "./font";
import { drawWindow, UI, type PixelGfx } from "./pixelUi";

export const waterButtons: HudButton[] = [
  { id: "bank", label: "VATTENKANTEN", shortcut: "1", x: 112, y: 151, w: 140, h: 22, enabled: true },
  { id: "previous", label: "KASTA OM", shortcut: "2", x: 260, y: 151, w: 140, h: 22, enabled: true },
];

export function drawWaterChoice(g: PixelGfx, saving: boolean, failed: boolean) {
  g.fillStyle(UI.ink, 0.4);
  g.fillRect(0, 0, 512, 288);
  drawWindow(g, 100, 91, 312, 106);
  paintText(g, "VATTEN   +1 PLIKT", 114, 105, UI.rust);
  paintText(g, "KASTET RÄKNAS. VÄLJ NÄSTA KASTLÄGE.", 114, 124, UI.ink);
  drawButtons(g, waterButtons);
  paintText(g, saving ? "SPARAR..." : failed ? "KUNDE INTE SPARA. VÄLJ IGEN." : "BÅDA VALEN GER EN PLIKT.", 114, 180, UI.navy);
}
