import { describe, expect, test } from "vitest";
import { SHOP_CATALOG, defaultWallet, shopItemById } from "@/content/shop";
import { shelfLabelMaxWidth, shopShelves } from "@/content/shop-floor";
import { textWidth } from "@/game/phaser/font";
import { hitHudButton } from "@/game/phaser/hudButtons";
import { fitShelfLabel, shopActionButtons } from "@/game/phaser/shopHud";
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
