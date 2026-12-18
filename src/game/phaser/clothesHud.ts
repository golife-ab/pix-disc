import { paintModel } from "./models";
import { paintText } from "@/game/phaser/font";
import { UI, drawCursor, drawWindow, strokeRect } from "@/game/phaser/pixelUi";
import { paintPixelButton } from "@/game/phaser/pixelPanel";
import {
  CLOSE_LABEL,
  HAT_GOLD,
  HAT_SUN,
  CLOTHES_HELP_COLOR,
  CLOTHES_HELP_ROW,
  CLOTHES_HELP_SAVE,
  clothesLayout,
  resolveClothes,
  hexColor,
  SAVE_LABEL,
  SLOT_LABELS,
  slotCount,
  slotValueLabel,
  swatchHex,
  type ClothesLook,
  type ClothesSlot,
  type UiRect,
} from "@/profile/clothes";

type HudG = {
  fillStyle: (color: number, alpha?: number) => void;
  fillRect: (x: number, y: number, w: number, h: number) => void;
};

function fillRect(hud: HudG, rect: UiRect, color: number) {
  hud.fillStyle(color, 1);
  hud.fillRect(rect.x, rect.y, rect.w, rect.h);
}

export function drawPlayerPreview(hud: HudG, look: ClothesLook, x: number, y: number) {
  const colors = resolveClothes(look);
  const standardCap = colors.hatOn && look.hat !== HAT_GOLD && look.hat !== HAT_SUN;
  paintModel(hud, standardCap ? "player" : "bare", x, y, {
    hat: hexColor(colors.hat),
    hair: hexColor(colors.hair),
    shirt: hexColor(colors.shirt),
    pants: hexColor(colors.pants),
    shoes: hexColor(colors.shoes),
  });
  if (look.hat === HAT_GOLD) paintModel(hud, "gold-hat", x + 5, y - 9);
  if (look.hat === HAT_SUN) paintModel(hud, "sun-hat", x + 3, y - 9);
}

export function drawClothesPanel(
  hud: HudG,
  look: ClothesLook,
  cursor: ClothesSlot,
  playerName = "Spelare",
  owned: readonly string[] = [],
) {
  const layout = clothesLayout(owned);
  drawWindow(hud, layout.panel.x, layout.panel.y, layout.panel.w, layout.panel.h);
  paintText(hud, "KLÄDER", layout.panel.x + 8, layout.panel.y + 6, UI.rust, 1);
  paintText(
    hud,
    playerName.toUpperCase().slice(0, 12),
    layout.panel.x + 72,
    layout.panel.y + 6,
    UI.ink,
    1,
  );

  for (const row of layout.rows) {
    const selected = row.slot === cursor;
    if (selected) {
      hud.fillStyle(UI.paper, 1);
      hud.fillRect(row.row.x, row.row.y, row.row.w, row.row.h);
      hud.fillStyle(UI.gold, 1);
      hud.fillRect(row.row.x, row.row.y, 2, row.row.h);
      drawCursor(hud, row.row.x + 4, row.row.y + 4);
    }
    paintPixelButton(hud, row.prev.x, row.prev.y, row.prev.w, row.prev.h, false);
    paintText(hud, "<", row.prev.x + 3, row.prev.y + 2, UI.ink, 1);
    paintText(
      hud,
      SLOT_LABELS[row.slot],
      row.prev.x + row.prev.w + 4,
      row.row.y + 3,
      selected ? UI.rust : UI.ink,
      1,
    );
    paintPixelButton(hud, row.next.x, row.next.y, row.next.w, row.next.h, false);
    paintText(hud, ">", row.next.x + 3, row.next.y + 2, UI.ink, 1);
    paintText(
      hud,
      slotValueLabel(row.slot, look[row.slot]),
      row.next.x + row.next.w + 4,
      row.row.y + 3,
      selected ? UI.rust : UI.ink,
      1,
    );
  }

  drawPlayerPreview(hud, look, layout.panel.x + 142, layout.panel.y + 116);
  const visible = slotCount(cursor);
  for (const swatch of layout.swatches) {
    if (swatch.index >= visible) continue;
    const hex = swatchHex(cursor, swatch.index);
    if (hex) fillRect(hud, swatch.rect, hexColor(hex));
    else fillRect(hud, swatch.rect, UI.well);
    const chosen = look[cursor] === swatch.index;
    strokeRect(hud, swatch.rect.x, swatch.rect.y, swatch.rect.w, swatch.rect.h, chosen ? UI.gold : UI.ink);
    if (!hex) {
      hud.fillStyle(UI.cream, 1);
      hud.fillRect(swatch.rect.x + 2, swatch.rect.y + 4, 6, 1);
    }
  }

  paintPixelButton(hud, layout.saveBtn.x, layout.saveBtn.y, layout.saveBtn.w, layout.saveBtn.h, false);
  paintText(hud, SAVE_LABEL, layout.saveBtn.x + 6, layout.saveBtn.y + 3, UI.ink, 1);
  paintPixelButton(hud, layout.closeBtn.x, layout.closeBtn.y, layout.closeBtn.w, layout.closeBtn.h, false);
  paintText(hud, CLOSE_LABEL, layout.closeBtn.x + 6, layout.closeBtn.y + 3, UI.ink, 1);
  paintText(hud, CLOTHES_HELP_ROW, layout.panel.x + 8, layout.panel.y + 172, UI.muted, 1);
  paintText(hud, CLOTHES_HELP_COLOR, layout.panel.x + 8, layout.panel.y + 186, UI.muted, 1);
  paintText(hud, "N BYT NAMN", layout.panel.x + 8, layout.panel.y + 200, UI.muted, 1);
  paintText(hud, CLOTHES_HELP_SAVE, layout.panel.x + 8, layout.panel.y + 214, UI.muted, 1);
}
