import { describe, expect, test } from "vitest";
import { hitHudButton } from "@/game/phaser/hudButtons";
import { shopActionButtons } from "@/game/phaser/shopHud";
import { defaultWallet } from "@/content/shop";
import { canBuyItem } from "@/game/sim/shop";
import { shopItemById } from "@/content/shop";

describe("butiks-HUD", () => {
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
