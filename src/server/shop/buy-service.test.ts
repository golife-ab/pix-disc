import { describe, expect, test } from "vitest";
import { START_KLIRR } from "@/content/shop";
import { fullShopStock } from "@/content/shop-stock";
import { buyItemOnStore } from "@/server/shop/buy-service";
import { memoryStockStore } from "@/server/shop/stock-store";
import { memoryWalletStore } from "@/server/wallet/store";

describe("buyItemOnStore", () => {
  test("köper approach från katalogpris och minskar lager", async () => {
    const wallets = memoryWalletStore();
    const stockState = { stock: fullShopStock("t0") };
    const stock = memoryStockStore(stockState);
    const result = await buyItemOnStore(wallets, stock, "u1", "approach", "2026-12-17T21:00:00.000Z");
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.price).toBe(35);
    expect(result.wallet.klirr).toBe(START_KLIRR - 35);
    expect(result.wallet.owned).toEqual(["approach"]);
    expect(result.stock.counts.approach).toBe(11);
    expect(result.message).toBe("KÖPT APPROACH");

    const saved = await wallets.readWallet("u1");
    expect(saved?.klirr).toBe(START_KLIRR - 35);
    expect(stockState.stock?.counts.approach).toBe(11);
  });

  test("nekas när saldo saknas", async () => {
    const wallets = memoryWalletStore({
      wallets: new Map([
        ["u1", { klirr: 10, owned: [], bagSlots: 5, updatedAt: "2026-12-17T20:00:00.000Z" }],
      ]),
      ledger: new Map(),
    });
    const stock = memoryStockStore();
    const result = await buyItemOnStore(wallets, stock, "u1", "driver", "2026-12-17T21:00:00.000Z");
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error).toBe("buy_denied");
    expect(result.message).toBe("FÖR DYR");
    expect(result.wallet?.klirr).toBe(10);
  });

  test("nekas när lager är slut", async () => {
    const wallets = memoryWalletStore();
    const empty = fullShopStock("t0");
    empty.counts.approach = 0;
    const stock = memoryStockStore({ stock: empty });
    const result = await buyItemOnStore(wallets, stock, "u1", "approach", "2026-12-17T21:00:00.000Z");
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.message).toBe("SLUT");
    const saved = await wallets.readWallet("u1");
    expect(saved?.owned ?? []).toEqual([]);
  });

  test("ogiltigt itemId", async () => {
    const result = await buyItemOnStore(
      memoryWalletStore(),
      memoryStockStore(),
      "u1",
      "nope",
      "2026-12-17T21:00:00.000Z",
    );
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error).toBe("bad_item");
  });

  test("andra köpet av samma disc nekas", async () => {
    const wallets = memoryWalletStore();
    const stock = memoryStockStore();
    const first = await buyItemOnStore(wallets, stock, "u1", "approach", "2026-12-17T21:00:00.000Z");
    expect(first.ok).toBe(true);
    const second = await buyItemOnStore(wallets, stock, "u1", "approach", "2026-12-17T21:01:00.000Z");
    expect(second.ok).toBe(false);
    if (second.ok) return;
    expect(second.message).toBe("ÄGD");
  });
});
