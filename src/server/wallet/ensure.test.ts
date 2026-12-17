import { describe, expect, test } from "vitest";
import { START_BAG_SLOTS, START_KLIRR } from "@/content/shop";
import { ensureStartPackage } from "@/server/wallet/ensure";

describe("ensureStartPackage", () => {
  test("seeds empty profile with PLAN start package", () => {
    const { wallet, seeded } = ensureStartPackage(null);
    expect(seeded).toBe(true);
    expect(wallet).toEqual({ klirr: START_KLIRR, owned: [], bagSlots: START_BAG_SLOTS });
  });

  test("does not lower an existing balance", () => {
    const { wallet, seeded } = ensureStartPackage({
      klirr: 120,
      owned: ["approach"],
      bagSlots: 10,
    });
    expect(seeded).toBe(false);
    expect(wallet.klirr).toBe(120);
    expect(wallet.bagSlots).toBe(10);
    expect(wallet.owned).toEqual(["approach"]);
  });

  test("fills missing klirr only", () => {
    const { wallet, seeded } = ensureStartPackage({
      owned: [],
      bagSlots: 5,
    });
    expect(seeded).toBe(true);
    expect(wallet.klirr).toBe(START_KLIRR);
    expect(wallet.bagSlots).toBe(5);
  });
});
