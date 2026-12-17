import { describe, expect, test } from "vitest";
import { SHOP_CATALOG, defaultWallet, shopItemById } from "@/content/shop";
import { shelfLabelMaxWidth, shopShelves } from "@/content/shop-floor";
import { textWidth } from "@/game/phaser/font";
import { hitHudButton } from "@/game/phaser/hudButtons";
import { UI, hexColor } from "@/game/phaser/pixelUi";
import {
  fitShelfLabel,
  paintShopRoom,
  paintShopShelf,
  shopActionButtons,
} from "@/game/phaser/shopHud";
import { WORLD } from "@/game/phaser/worldArt";
import { canBuyItem } from "@/game/sim/shop";

describe("butiks-HUD", () => {
  test("fitShelfLabel behåller korta namn och ellipsis bara vid trångd", () => {
    expect(fitShelfLabel("DRIVER", 48)).toBe("DRIVER");
    expect(fitShelfLabel("APPROACH", 48)).toBe("APPROACH");
    expect(fitShelfLabel("RUNDVÄSKA", 42).endsWith(".")).toBe(true);
    expect(textWidth(fitShelfLabel("RUNDVÄSKA", 42))).toBeLessThanOrEqual(42);
  });

  test("katalognamn ryms på hyllorna utan slice(0,7)", () => {
    for (const shelf of shopShelves()) {
      const fitted = fitShelfLabel(shelf.label, shelfLabelMaxWidth(shelf.w));
      expect(fitted).toBe(shelf.label);
      expect(textWidth(fitted)).toBeLessThanOrEqual(shelfLabelMaxWidth(shelf.w));
    }
    expect(shopShelves().map((s) => s.label)).toEqual(SHOP_CATALOG.map((item) => item.name));
  });

  test("butiksgolvet använder WORLD-trä, inte muddy 0x6b4a2e", () => {
    const rects: Array<{ color: number }> = [];
    const gfx = {
      fillStyle: (color: number) => {
        rects.push({ color });
      },
      fillRect: () => undefined,
    };
    paintShopRoom(gfx, 512, 288);
    const colors = new Set(rects.map((r) => r.color));
    expect(colors.has(hexColor(WORLD.wood))).toBe(true);
    expect(colors.has(hexColor(WORLD.wall))).toBe(true);
    expect(colors.has(hexColor(WORLD.path))).toBe(true);
    expect(colors.has(hexColor(WORLD.door))).toBe(true);
    expect(colors.has(hexColor(WORLD.awningA))).toBe(true);
    expect(colors.has(0x6b4a2e)).toBe(false);
    // Counter rim + clerk use ink/navy; muddy shop browns stay banned
    expect(colors.has(UI.navy)).toBe(true);
  });

  test("hylla kastar skugga under sig", () => {
    const rects: Array<{ color: number; h: number }> = [];
    const gfx = {
      fillStyle: (color: number) => {
        rects.push({ color, h: 0 });
      },
      fillRect: (_x: number, _y: number, _w: number, h: number) => {
        const last = rects[rects.length - 1];
        if (last) last.h = h;
      },
    };
    paintShopShelf(gfx, { id: "approach", x: 40, y: 72, w: 64, h: 40, label: "APPROACH" });
    expect(rects.some((r) => r.color === UI.shadow && r.h === 3)).toBe(true);
  });

  test("knappar: titta, lämna, esc", () => {
    const buttons = shopActionButtons({ atShelf: true, inspecting: false, canBuy: false });
    expect(buttons.map((btn) => btn.id)).toEqual(["shop:space", "shop:leave", "shop:esc"]);
    expect(hitHudButton(buttons, 10, 276)).toBe("shop:space");
    expect(hitHudButton(buttons, 160, 276)).toBe("shop:leave");
  });

  test("köp aktiveras när plånboken räcker", () => {
    const item = shopItemById("approach")!;
    expect(canBuyItem(defaultWallet(), item)).toBe(true);
    const buttons = shopActionButtons({ atShelf: true, inspecting: true, canBuy: true });
    expect(buttons[0]?.label).toBe("KÖP");
    expect(buttons[0]?.enabled).toBe(true);
  });
});
