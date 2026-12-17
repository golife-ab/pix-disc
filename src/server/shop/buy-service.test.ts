import { describe, expect, test } from "vitest";
import { START_KLIRR } from "@/content/shop";
import { buyItemOnStore } from "@/server/shop/buy-service";
import { memoryWalletStore } from "@/server/wallet/store";

describe("buyItemOnStore", () => {
  test("köper approach från katalogpris och skriver plånbok", async () => {
    const store = memoryWalletStore();
    const result = await buyItemOnStore(store, "u1", "approach", "2026-12-17T21:00:00.000Z");
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.price).toBe(35);
    expect(result.wallet.klirr).toBe(START_KLIRR - 35);
    expect(result.wallet.owned).toEqual(["approach"]);
    expect(result.message).toBe("KÖPT APPROACH");

    const saved = await store.readWallet("u1");
    expect(saved?.klirr).toBe(START_KLIRR - 35);
    expect(saved?.owned).toEqual(["approach"]);
  });

  test("nekas när saldo saknas", async () => {
    const store = memoryWalletStore({
      wallets: new Map([
        [
          "u1",
          { klirr: 10, owned: [], bagSlots: 5, updatedAt: "2026-12-17T20:00:00.000Z" },
        ],
      ]),
      ledger: new Map(),
    });
    const result = await buyItemOnStore(store, "u1", "driver", "2026-12-17T21:00:00.000Z");
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error).toBe("buy_denied");
    expect(result.message).toBe("FÖR DYR");
    expect(result.wallet?.klirr).toBe(10);
  });

  test("ogiltigt itemId", async () => {
    const store = memoryWalletStore();
    const result = await buyItemOnStore(store, "u1", "nope", "2026-12-17T21:00:00.000Z");
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error).toBe("bad_item");
  });

  test("andra köpet av samma disc nekas", async () => {
    const store = memoryWalletStore();
    const first = await buyItemOnStore(store, "u1", "approach", "2026-12-17T21:00:00.000Z");
    expect(first.ok).toBe(true);
    const second = await buyItemOnStore(store, "u1", "approach", "2026-12-17T21:01:00.000Z");
    expect(second.ok).toBe(false);
    if (second.ok) return;
    expect(second.message).toBe("ÄGD");
  });
});
