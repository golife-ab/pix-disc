import { SHOP_CATALOG } from "@/content/shop";

/** Palettbyte för mössa, hår, tröja, byxor och skor. Ingen Phaser. */

export const GAME_VIEW = { w: 512, h: 288 } as const;
const GLYPH = 6;

export const CLOTHES_SLOTS = ["hat", "hair", "shirt", "pants", "shoes"] as const;
export type ClothesSlot = (typeof CLOTHES_SLOTS)[number];

export const SHIRT_COLORS = [
  "#e8d5a3",
  "#d64545",
  "#3d6fd4",
  "#f0c93a",
  "#7d4ea3",
  "#e07a32",
  "#2b2b2b",
  "#f4f4f4",
] as const;
export const HAT_COLORS = [
  "#8a5a32",
  "#c43737",
  "#2c4fa8",
  "#e2c14b",
  "#4e8a3a",
  "#6a3d86",
  "#1c1c1c",
  "#ececec",
] as const;
export const HAIR_COLORS = [
  "#3a271c",
  "#6b4428",
  "#c49a6c",
  "#1c1c1c",
  "#8a3a2a",
  "#e2c14b",
  "#ececec",
  "#4e8a3a",
] as const;
export const PANTS_COLORS = [
  "#24345f",
  "#2b2b2b",
  "#3a271c",
  "#3d6fd4",
  "#7d4ea3",
  "#4e8a3a",
  "#6b4428",
  "#5a5a5a",
] as const;
export const SHOE_COLORS = [
  "#3a271c",
  "#1c1c1c",
  "#ececec",
  "#c43737",
  "#2c4fa8",
  "#6a3d86",
  "#e07a32",
  "#8a5a32",
] as const;

export const HAT_NONE = HAT_COLORS.length;
export const HAT_GOLD = HAT_NONE + 1;
export const HAT_SUN = HAT_NONE + 2;

export function hatAvailable(index: number, owned: readonly string[]): boolean {
  if (!Number.isInteger(index) || index < 0) return false;
  if (index <= HAT_NONE) return true;
  return SHOP_CATALOG.some(item => item.hat === index && owned.includes(item.id));
}

export const SHIRT_LABELS = ["SAND", "RÖD", "BLÅ", "GUL", "LILA", "ORANGE", "SVART", "VIT"] as const;
export const HAT_LABELS = ["BRUN", "RÖD", "BLÅ", "GUL", "GRÖN", "LILA", "SVART", "VIT", "INGEN", "GULDMÖSSA", "SOLHATT"] as const;
export const HAIR_LABELS = ["MÖRK", "BRUN", "BLOND", "SVART", "RÖD", "GUL", "GRÅ", "GRÖN"] as const;
export const PANTS_LABELS = ["BLÅ", "SVART", "BRUN", "KORN", "LILA", "GRÖN", "KHAKI", "GRÅ"] as const;
export const SHOE_LABELS = ["BRUN", "SVART", "VIT", "RÖD", "BLÅ", "LILA", "ORANGE", "LÄDER"] as const;

export const SLOT_LABELS: Record<ClothesSlot, string> = {
  hat: "MÖSSA",
  hair: "HÅR",
  shirt: "TRÖJA",
  pants: "BYXOR",
  shoes: "SKOR",
};

export const SAVE_LABEL = "ENTER SPARA";
export const CLOSE_LABEL = "ESC STÄNG";
export const CLOTHES_HELP_ROW = "UPP NER RAD";
export const CLOTHES_HELP_COLOR = "VÄNSTER HÖGER FÄRG";
export const CLOTHES_HELP_SAVE = "ENTER SPARAR  ESC STÄNGER";
export const CLOTHES_HINT = "UPP NER RAD  VÄNSTER HÖGER FÄRG  ENTER";

export type ClothesLook = {
  hat: number;
  hair: number;
  shirt: number;
  pants: number;
  shoes: number;
};

export type UiRect = { x: number; y: number; w: number; h: number };

export type ClothesRowLayout = {
  slot: ClothesSlot;
  row: UiRect;
  prev: UiRect;
  next: UiRect;
};

export type ClothesLayout = {
  panel: UiRect;
  rows: ClothesRowLayout[];
  swatches: { index: number; rect: UiRect }[];
  saveBtn: UiRect;
  closeBtn: UiRect;
};

export type ClothesHit =
  | { type: "open" }
  | { type: "close" }
  | { type: "save" }
  | { type: "select"; slot: ClothesSlot }
  | { type: "set"; slot: ClothesSlot; index: number }
  | { type: "cycle"; slot: ClothesSlot; delta: -1 | 1 };

export type ClothesKey = "c" | "up" | "down" | "left" | "right" | "enter" | "esc";

export type ClothesCommand = "open" | "close" | "save" | "stay";

export type ResolvedClothes = {
  shirt: string;
  hat: string;
  hair: string;
  pants: string;
  shoes: string;
  hatOn: boolean;
  hatIndex: number;
};

export function labelWidth(text: string): number {
  return [...text].length * GLYPH;
}

export function wrapIndex(value: number, span: number): number {
  const remainder = value % span;
  return remainder < 0 ? remainder + span : remainder;
}

export function slotCount(slot: ClothesSlot): number {
  switch (slot) {
    case "hat":
      return HAT_LABELS.length;
    case "hair":
      return HAIR_COLORS.length;
    case "shirt":
      return SHIRT_COLORS.length;
    case "pants":
      return PANTS_COLORS.length;
    case "shoes":
      return SHOE_COLORS.length;
    default: {
      const _exhaustive: never = slot;
      return _exhaustive;
    }
  }
}

export function slotColors(slot: ClothesSlot): readonly string[] {
  switch (slot) {
    case "hat":
      return HAT_COLORS;
    case "hair":
      return HAIR_COLORS;
    case "shirt":
      return SHIRT_COLORS;
    case "pants":
      return PANTS_COLORS;
    case "shoes":
      return SHOE_COLORS;
    default: {
      const _exhaustive: never = slot;
      return _exhaustive;
    }
  }
}

export function slotValueLabel(slot: ClothesSlot, index: number): string {
  const wrapped = wrapIndex(index, slotCount(slot));
  switch (slot) {
    case "hat":
      return HAT_LABELS[wrapped] ?? "INGEN";
    case "hair":
      return HAIR_LABELS[wrapped] ?? HAIR_LABELS[0];
    case "shirt":
      return SHIRT_LABELS[wrapped] ?? SHIRT_LABELS[0];
    case "pants":
      return PANTS_LABELS[wrapped] ?? PANTS_LABELS[0];
    case "shoes":
      return SHOE_LABELS[wrapped] ?? SHOE_LABELS[0];
    default: {
      const _exhaustive: never = slot;
      return _exhaustive;
    }
  }
}

export function swatchHex(slot: ClothesSlot, index: number): string | null {
  if (slot === "hat") {
    if (index === HAT_NONE) return null;
    if (index === HAT_GOLD) return "#ffba20";
    if (index === HAT_SUN) return "#28bdb3";
  }
  return slotColors(slot)[wrapIndex(index, slotColors(slot).length)] ?? null;
}

export function defaultLook(): ClothesLook {
  return { hat: 1, hair: 0, shirt: 0, pants: 0, shoes: 0 };
}

export function wrapLook(look: ClothesLook): ClothesLook {
  return {
    hat: wrapIndex(look.hat, slotCount("hat")),
    hair: wrapIndex(look.hair, slotCount("hair")),
    shirt: wrapIndex(look.shirt, slotCount("shirt")),
    pants: wrapIndex(look.pants, slotCount("pants")),
    shoes: wrapIndex(look.shoes, slotCount("shoes")),
  };
}

export function lookFromProfile(profile: {
  owned?: readonly string[];
  hat: number;
  shirt: number;
  hair?: number;
  pants?: number;
  shoes?: number;
}): ClothesLook {
  return wrapLook({
    hat: hatAvailable(profile.hat, profile.owned ?? []) ? profile.hat : defaultLook().hat,
    hair: profile.hair ?? 0,
    shirt: profile.shirt,
    pants: profile.pants ?? 0,
    shoes: profile.shoes ?? 0,
  });
}

export function resolveClothes(look: ClothesLook): ResolvedClothes {
  const wrapped = wrapLook(look);
  const hatOn = wrapped.hat !== HAT_NONE;
  const hair = HAIR_COLORS[wrapped.hair] ?? HAIR_COLORS[0];
  return {
    shirt: SHIRT_COLORS[wrapped.shirt] ?? SHIRT_COLORS[0],
    hat: swatchHex("hat", wrapped.hat) ?? hair,
    hatIndex: wrapped.hat,
    hair,
    pants: PANTS_COLORS[wrapped.pants] ?? PANTS_COLORS[0],
    shoes: SHOE_COLORS[wrapped.shoes] ?? SHOE_COLORS[0],
    hatOn,
  };
}

export function slotByDelta(slot: ClothesSlot, delta: number): ClothesSlot {
  const index = CLOTHES_SLOTS.indexOf(slot);
  return CLOTHES_SLOTS[wrapIndex(index + delta, CLOTHES_SLOTS.length)]!;
}

export function clothesLayout(owned: readonly string[] = []): ClothesLayout {
  const panel: UiRect = { x: 312, y: 8, w: 192, h: 252 };
  const rows: ClothesRowLayout[] = CLOTHES_SLOTS.map((slot, i) => {
    const y = panel.y + 22 + i * 16;
    return {
      slot,
      row: { x: panel.x + 4, y, w: panel.w - 8, h: 15 },
      prev: { x: panel.x + 14, y: y + 1, w: 12, h: 12 },
      next: { x: panel.x + 104, y: y + 1, w: 12, h: 12 },
    };
  });
  const swatchY = panel.y + 106;
  const maxSwatches = slotCount("hat");
  const swatches = Array.from({ length: maxSwatches }, (_, i) => i)
    .filter((index) => hatAvailable(index, owned))
    .map((index, i) => ({
      index,
      rect: { x: panel.x + 8 + i * 12, y: swatchY, w: 10, h: 10 } satisfies UiRect,
    }));
  const saveBtn: UiRect = {
    x: panel.x + 8,
    y: panel.y + 124,
    w: labelWidth(SAVE_LABEL) + 12,
    h: 13,
  };
  const closeBtn: UiRect = {
    x: panel.x + 8,
    y: saveBtn.y + 16,
    w: labelWidth(CLOSE_LABEL) + 12,
    h: 13,
  };
  return { panel, rows, swatches, saveBtn, closeBtn };
}

export function pointInRect(x: number, y: number, rect: UiRect): boolean {
  return x >= rect.x && y >= rect.y && x < rect.x + rect.w && y < rect.y + rect.h;
}

export function hitClothes(
  x: number,
  y: number,
  open: boolean,
  cursor: ClothesSlot = "hat",
  owned: readonly string[] = [],
): ClothesHit | null {
  const layout = clothesLayout(owned);
  // Open via bottom-strip KLÄDER / C — floating open chip removed to declutter course chrome.
  if (!open) return null;
  if (pointInRect(x, y, layout.saveBtn)) return { type: "save" };
  if (pointInRect(x, y, layout.closeBtn)) return { type: "close" };
  const visible = slotCount(cursor);
  for (const swatch of layout.swatches) {
    if (swatch.index >= visible) continue;
    if (pointInRect(x, y, swatch.rect)) {
      return { type: "set", slot: cursor, index: swatch.index };
    }
  }
  for (const row of layout.rows) {
    if (pointInRect(x, y, row.prev)) return { type: "cycle", slot: row.slot, delta: -1 };
    if (pointInRect(x, y, row.next)) return { type: "cycle", slot: row.slot, delta: 1 };
    if (pointInRect(x, y, row.row)) return { type: "select", slot: row.slot };
  }
  return null;
}

export function clothesHitFromKey(
  key: ClothesKey,
  open: boolean,
  cursor: ClothesSlot,
): ClothesHit | null {
  if (!open) {
    return key === "c" ? { type: "open" } : null;
  }
  switch (key) {
    case "c":
    case "esc":
      return { type: "close" };
    case "enter":
      return { type: "save" };
    case "up":
      return { type: "select", slot: slotByDelta(cursor, -1) };
    case "down":
      return { type: "select", slot: slotByDelta(cursor, 1) };
    case "left":
      return { type: "cycle", slot: cursor, delta: -1 };
    case "right":
      return { type: "cycle", slot: cursor, delta: 1 };
    default: {
      const _exhaustive: never = key;
      return _exhaustive;
    }
  }
}

export function applyClothesHit(
  look: ClothesLook,
  cursor: ClothesSlot,
  hit: ClothesHit,
  owned: readonly string[] = [],
): { look: ClothesLook; cursor: ClothesSlot; command: ClothesCommand } {
  switch (hit.type) {
    case "open":
      return { look, cursor, command: "open" };
    case "close":
      return { look, cursor, command: "close" };
    case "save":
      return { look, cursor, command: "save" };
    case "select":
      return { look, cursor: hit.slot, command: "stay" };
    case "set":
      if (hit.slot === "hat" && !hatAvailable(wrapIndex(hit.index, slotCount("hat")), owned)) {
        return { look, cursor, command: "stay" };
      }
      return {
        look: wrapLook({ ...look, [hit.slot]: hit.index }),
        cursor: hit.slot,
        command: "stay",
      };
    case "cycle": {
      let next = wrapIndex(look[hit.slot] + hit.delta, slotCount(hit.slot));
      while (hit.slot === "hat" && !hatAvailable(next, owned)) {
        next = wrapIndex(next + hit.delta, slotCount(hit.slot));
      }
      return { look: { ...look, [hit.slot]: next }, cursor: hit.slot, command: "stay" };
    }
    default: {
      const _exhaustive: never = hit;
      return _exhaustive;
    }
  }
}

export function pointerToHud(
  clientX: number,
  clientY: number,
  rect: { left: number; top: number; width: number; height: number },
): { x: number; y: number } {
  if (rect.width === 0 || rect.height === 0) return { x: 0, y: 0 };
  return {
    x: ((clientX - rect.left) / rect.width) * GAME_VIEW.w,
    y: ((clientY - rect.top) / rect.height) * GAME_VIEW.h,
  };
}

export function hexColor(value: string): number {
  return Number.parseInt(value.replace("#", ""), 16);
}
