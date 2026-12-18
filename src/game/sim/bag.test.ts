import { describe, expect, test } from "vitest";
import { bagDiscs, discById, SHOP_DISCS } from "@/content/discs";
import { defaultWallet } from "@/content/shop";
import { buyShopItem } from "@/game/sim/shop";
import { simulateThrow } from "@/game/sim/flight";
import { suggestDiscSlot } from "@/game/sim/autoDisc";
import {
  bagMenuActive,
  bagMenuRows,
  canOpenBag,
  canSwapDisc,
  closeBag,
  moveBagCursor,
  openBag,
  pickSlot,
  pickUpDisc,
  releaseAfterThrow,
  selectFromBag,
  selectedDisc,
  starterBagState,
  wrapSlot,
} from "@/game/sim/bag";

describe("väska", () => {
  test("köpta discar går att välja i köpordning utan dubbletter eller kosmetik", () => {
    const purchase = buyShopItem(defaultWallet(), "curve-driver");
    expect(purchase.ok).toBe(true);
    if (!purchase.ok) return;
    const discs = bagDiscs([...purchase.wallet.owned, "hat-gold", "driver", "curve-driver"]);
    expect(discs.map((disc) => disc.id)).toEqual(["putter", "mid", "fairway", "curve-driver", "driver"]);
    const bag = selectFromBag(moveBagCursor(openBag(starterBagState(2, discs)), 1));
    expect(selectedDisc(bag)).toMatchObject({ id: "curve-driver", stats: purchase.item.stats });
    expect(selectedDisc(pickSlot(bag, 4)).id).toBe("driver");
    expect(moveBagCursor(openBag(bag), 2).cursor).toBe(0);
    expect(discs[suggestDiscSlot(15000, discs)]?.id).toBe("driver");
  });

  test("alla butikens formar är spelbara och de två drivrarna böjer åt olika håll", () => {
    const discs = bagDiscs(SHOP_DISCS.map((disc) => disc.id));
    const bag = openBag(starterBagState(0, discs));
    for (const [i, disc] of SHOP_DISCS.entries()) {
      expect(selectedDisc(pickSlot(bag, i + 3))).toEqual(discById(disc.id));
    }
    const input = { x: 0, y: 0, aimDegrees: 0, hyzer: 0, nose: 0, power: 100, wind: { x: 0, y: 0 } };
    const normal = simulateThrow({ ...input, disc: discById("driver").stats });
    const curve = simulateThrow({ ...input, disc: discById("curve-driver").stats });
    expect(normal.landing.y).toBeLessThan(0);
    expect(curve.landing.y).toBeGreaterThan(0);
    expect(curve.landing.x).toBeLessThan(normal.landing.x);
  });

  test("startar med fairway i handen", () => {
    const bag = starterBagState();
    expect(bag.slot).toBe(2);
    expect(bag.holding).toBe(true);
    expect(bag.open).toBe(false);
    expect(selectedDisc(bag).id).toBe("fairway");
  });

  test("wrapSlot wrappar runt tre platser", () => {
    expect(wrapSlot(0)).toBe(0);
    expect(wrapSlot(3)).toBe(0);
    expect(wrapSlot(-1)).toBe(2);
  });

  test("öppna väska visar meny med markör på vald disc", () => {
    const bag = openBag(starterBagState(1));
    expect(bag.open).toBe(true);
    expect(bag.cursor).toBe(1);
    const rows = bagMenuRows(bag);
    expect(rows.map((row) => row.disc.id)).toEqual(["putter", "mid", "fairway"]);
    expect(rows[1]?.cursor).toBe(true);
    expect(rows[1]?.selected).toBe(true);
  });

  test("bläddra wrappar och byter inte förrän valet bekräftas", () => {
    let bag = openBag(starterBagState(2));
    bag = moveBagCursor(bag, 1);
    expect(bag.cursor).toBe(0);
    expect(bag.slot).toBe(2);
    expect(bag.holding).toBe(true);
    bag = moveBagCursor(bag, -1);
    expect(bag.cursor).toBe(2);
  });

  test("byte medan man håller en disc byter form och behåller greppet", () => {
    let bag = starterBagState(2);
    expect(bag.holding).toBe(true);
    bag = openBag(bag);
    bag = moveBagCursor(bag, 1);
    bag = selectFromBag(bag);
    expect(bag.open).toBe(false);
    expect(bag.holding).toBe(true);
    expect(bag.slot).toBe(0);
    expect(selectedDisc(bag).id).toBe("putter");
  });

  test("byte tomhänt tar discen i handen", () => {
    let bag = releaseAfterThrow(starterBagState(2));
    expect(bag.holding).toBe(false);
    bag = openBag(bag);
    bag = moveBagCursor(bag, -1);
    bag = selectFromBag(bag);
    expect(bag.holding).toBe(true);
    expect(selectedDisc(bag).id).toBe("mid");
  });

  test("1-3 byter direkt även medan man håller", () => {
    const bag = pickSlot(starterBagState(2), 0);
    expect(bag.holding).toBe(true);
    expect(bag.slot).toBe(0);
    expect(bag.open).toBe(false);
  });

  test("kast släpper discen, hämtning tar upp den", () => {
    let bag = releaseAfterThrow(starterBagState(0));
    expect(bag.holding).toBe(false);
    expect(bag.slot).toBe(0);
    bag = pickUpDisc(bag);
    expect(bag.holding).toBe(true);
    expect(bag.slot).toBe(0);
  });

  test("byte är stängt bara i luften", () => {
    expect(canSwapDisc("walk")).toBe(true);
    expect(canSwapDisc("aim")).toBe(true);
    expect(canSwapDisc("power")).toBe(true);
    expect(canSwapDisc("bag")).toBe(true);
    expect(canSwapDisc("clothes")).toBe(true);
    expect(canSwapDisc("fly")).toBe(false);
  });

  test("väska öppnas i walk/aim/power, inte i luften eller kläder", () => {
    expect(canOpenBag("walk")).toBe(true);
    expect(canOpenBag("aim")).toBe(true);
    expect(canOpenBag("power")).toBe(true);
    expect(canOpenBag("fly")).toBe(false);
    expect(canOpenBag("clothes")).toBe(false);
    expect(canOpenBag("bag")).toBe(false);
  });

  test("stäng utan val lämnar slot orörd", () => {
    let bag = openBag(starterBagState(2));
    bag = moveBagCursor(bag, 1);
    bag = closeBag(bag);
    expect(bag.open).toBe(false);
    expect(bag.slot).toBe(2);
    expect(bag.cursor).toBe(2);
  });

  test("samma kontroll öppnar och stänger", () => {
    let bag = starterBagState(2);
    expect(bag.open).toBe(false);
    bag = openBag(bag);
    expect(bag.open).toBe(true);
    bag = closeBag(bag);
    expect(bag.open).toBe(false);
    expect(bag.slot).toBe(2);
  });

  test("stängd väska flyttar inte markören", () => {
    const bag = starterBagState(2);
    expect(moveBagCursor(bag, -1)).toEqual(bag);
    expect(moveBagCursor(bag, 1)).toEqual(bag);
  });

  test("väskmeny är bara aktiv i bag-läge", () => {
    expect(bagMenuActive("walk")).toBe(false);
    expect(bagMenuActive("aim")).toBe(false);
    expect(bagMenuActive("power")).toBe(false);
    expect(bagMenuActive("fly")).toBe(false);
    expect(bagMenuActive("clothes")).toBe(false);
    expect(bagMenuActive("bag")).toBe(true);
  });
});
