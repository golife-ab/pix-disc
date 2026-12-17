import { describe, expect, test } from "vitest";
import {
  START_BAG_SLOTS,
  START_KLIRR,
  SHOP_CATALOG,
  defaultWallet,
  mergeWallets,
  normalizeWallet,
} from "@/content/shop";
import {
  buyShopItem,
  canBuyItem,
  closeShop,
  closedShop,
  moveShopCursor,
  openShop,
  shopRows,
} from "@/game/sim/shop";

describe("butik", () => {
  test("startväska har 60 klirr och 5 platser", () => {
    expect(defaultWallet()).toEqual({
      klirr: START_KLIRR,
      owned: [],
      bagSlots: START_BAG_SLOTS,
    });
  });

  test("gammal plånbok utan fält får defaults", () => {
    expect(normalizeWallet({})).toEqual(defaultWallet());
    expect(normalizeWallet({ klirr: 12.9, owned: ["driver", "driver", "nope"], bagSlots: 99 })).toEqual({
      klirr: 12,
      owned: ["driver"],
      bagSlots: 16,
    });
  });

  test("öppna, flytta markör, stäng", () => {
    let state = openShop(closedShop());
    expect(state.open).toBe(true);
    expect(state.cursor).toBe(0);
    state = moveShopCursor(state, 1);
    expect(state.cursor).toBe(1);
    state = moveShopCursor(state, -2);
    expect(state.cursor).toBe(SHOP_CATALOG.length - 1);
    state = closeShop(state);
    expect(state.open).toBe(false);
  });

  test("köp approach drar klirr och markerar ägd", () => {
    const wallet = defaultWallet();
    const result = buyShopItem(wallet, "approach");
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.wallet.klirr).toBe(START_KLIRR - 35);
    expect(result.wallet.owned).toEqual(["approach"]);
    expect(result.message).toBe("KÖPT APPROACH");
    expect(canBuyItem(result.wallet, result.item)).toBe(false);
  });

  test("för dyr eller redan ägd nekas", () => {
    const poor = normalizeWallet({ klirr: 10 });
    const denied = buyShopItem(poor, "driver");
    expect(denied.ok).toBe(false);
    expect(denied.message).toBe("FÖR DYR");

    const rich = normalizeWallet({ klirr: 200, owned: ["driver"] });
    const again = buyShopItem(rich, "driver");
    expect(again.ok).toBe(false);
    expect(again.message).toBe("ÄGD");
  });

  test("väska uppgraderar bara till större", () => {
    const wallet = normalizeWallet({ klirr: 500, bagSlots: 10, owned: ["bag-round"] });
    expect(buyShopItem(wallet, "bag-round").ok).toBe(false);
    const tour = buyShopItem(wallet, "bag-tour");
    expect(tour.ok).toBe(true);
    if (!tour.ok) return;
    expect(tour.wallet.bagSlots).toBe(16);
    expect(tour.wallet.owned).toContain("bag-tour");
  });

  test("full väska blockerar disc men inte mössa", () => {
    const full = normalizeWallet({
      klirr: 500,
      bagSlots: 5,
      owned: ["approach", "turn-mid"],
    });
    expect(buyShopItem(full, "driver").ok).toBe(false);
    expect(buyShopItem(full, "driver").message).toBe("FULL");
    const hat = buyShopItem(full, "hat-gold");
    expect(hat.ok).toBe(true);
    if (!hat.ok) return;
    expect(hat.wallet.owned).toContain("hat-gold");
  });

  test("slut i lager nekar köp", () => {
    const wallet = defaultWallet();
    expect(buyShopItem(wallet, "approach", 0).ok).toBe(false);
    expect(buyShopItem(wallet, "approach", 0).message).toBe("SLUT");
    expect(buyShopItem(wallet, "approach", 2).ok).toBe(true);
  });

  test("rader visar status per vara", () => {
    const wallet = normalizeWallet({ klirr: 40, owned: ["approach"] });
    const rows = shopRows(wallet, openShop());
    expect(rows[0]?.status).toBe("ÄGD");
    expect(rows.find((row) => row.item.id === "hat-gold")?.status).toBe("KÖP");
    expect(rows.find((row) => row.item.id === "driver")?.status).toBe("FÖR DYR");
  });

  test("slå ihop plånböcker behåller mest klirr och ägda", () => {
    const a = normalizeWallet({ klirr: 20, owned: ["approach"], bagSlots: 5 });
    const b = normalizeWallet({ klirr: 80, owned: ["driver"], bagSlots: 10 });
    expect(mergeWallets(a, b)).toEqual({
      klirr: 80,
      owned: ["approach", "driver"],
      bagSlots: 10,
    });
  });
});
