import { paintText } from "@/game/phaser/font";
import {
  CLOSE_LABEL,
  CLOTHES_HELP_COLOR,
  CLOTHES_HELP_ROW,
  CLOTHES_HELP_SAVE,
  clothesLayout,
  hexColor,
  OPEN_LABEL,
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

function strokeRect(hud: HudG, rect: UiRect, color: number) {
  hud.fillStyle(color, 1);
  hud.fillRect(rect.x, rect.y, rect.w, 1);
  hud.fillRect(rect.x, rect.y + rect.h - 1, rect.w, 1);
  hud.fillRect(rect.x, rect.y, 1, rect.h);
  hud.fillRect(rect.x + rect.w - 1, rect.y, 1, rect.h);
}

function fillRect(hud: HudG, rect: UiRect, color: number) {
  hud.fillStyle(color, 1);
  hud.fillRect(rect.x, rect.y, rect.w, rect.h);
}

function drawButton(hud: HudG, rect: UiRect, label: string, active: boolean) {
  fillRect(hud, rect, active ? 0x3a6b2a : 0x14331c);
  strokeRect(hud, rect, active ? 0xf0c93a : 0xe7f0c4);
  paintText(hud, label, rect.x + 6, rect.y + 3, active ? 0xf0c93a : 0xe7f0c4, 1);
}

export function drawClothesOpenButton(hud: HudG) {
  const { openBtn } = clothesLayout();
  drawButton(hud, openBtn, OPEN_LABEL, false);
}

export function drawClothesPanel(hud: HudG, look: ClothesLook, cursor: ClothesSlot) {
  const layout = clothesLayout();
  fillRect(hud, layout.panel, 0x0f380f);
  hud.fillStyle(0xe7f0c4, 1);
  hud.fillRect(layout.panel.x, layout.panel.y, layout.panel.w, 1);
  paintText(hud, "KLÄDER", layout.panel.x + 8, layout.panel.y + 6, 0xf4f1e4, 1);

  for (const row of layout.rows) {
    const selected = row.slot === cursor;
    if (selected) {
      hud.fillStyle(0x14331c, 1);
      hud.fillRect(row.row.x, row.row.y, row.row.w, row.row.h);
    }
    const mark = selected ? ">" : " ";
    paintText(hud, mark, row.row.x + 2, row.row.y + 3, selected ? 0xf0c93a : 0xe7f0c4, 1);
    fillRect(hud, row.prev, 0x14331c);
    strokeRect(hud, row.prev, 0xe7f0c4);
    paintText(hud, "<", row.prev.x + 3, row.prev.y + 2, 0xe7f0c4, 1);
    paintText(
      hud,
      SLOT_LABELS[row.slot],
      row.prev.x + row.prev.w + 4,
      row.row.y + 3,
      selected ? 0xf0c93a : 0xe7f0c4,
      1,
    );
    fillRect(hud, row.next, 0x14331c);
    strokeRect(hud, row.next, 0xe7f0c4);
    paintText(hud, ">", row.next.x + 3, row.next.y + 2, 0xe7f0c4, 1);
    paintText(
      hud,
      slotValueLabel(row.slot, look[row.slot]),
      row.next.x + row.next.w + 4,
      row.row.y + 3,
      selected ? 0xf0c93a : 0xe7f0c4,
      1,
    );
  }

  const visible = slotCount(cursor);
  for (const swatch of layout.swatches) {
    if (swatch.index >= visible) continue;
    const hex = swatchHex(cursor, swatch.index);
    if (hex) fillRect(hud, swatch.rect, hexColor(hex));
    else fillRect(hud, swatch.rect, 0x14331c);
    const chosen = look[cursor] === swatch.index;
    strokeRect(hud, swatch.rect, chosen ? 0xf0c93a : 0xe7f0c4);
    if (!hex) {
      hud.fillStyle(0xe7f0c4, 1);
      hud.fillRect(swatch.rect.x + 2, swatch.rect.y + 4, 6, 1);
    }
  }

  drawButton(hud, layout.saveBtn, SAVE_LABEL, false);
  drawButton(hud, layout.closeBtn, CLOSE_LABEL, false);
  paintText(hud, CLOTHES_HELP_ROW, layout.panel.x + 8, layout.panel.y + 172, 0xe7f0c4, 1);
  paintText(hud, CLOTHES_HELP_COLOR, layout.panel.x + 8, layout.panel.y + 186, 0xe7f0c4, 1);
  paintText(hud, CLOTHES_HELP_SAVE, layout.panel.x + 8, layout.panel.y + 200, 0xe7f0c4, 1);
}
