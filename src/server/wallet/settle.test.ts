import { describe, expect, test } from "vitest";
import { settleScoreLog } from "@/server/wallet/settle";
import { settleRoundOnStore } from "@/server/wallet/settle-service";
import { memoryWalletStore } from "@/server/wallet/store";

const finishedAt = "2026-12-17T21:00:00.000Z";
const roundId = "jarva-front9_20261217210000_uid1";

function parRound() {
  return {
    courseId: "jarva-front9",
    finishedAt,
    roundId,
    holes: Array.from({ length: 9 }, (_, index) => ({ hole: index + 1, strokes: 3 })),
  };
}

describe("settleScoreLog", () => {
  test("credits par payout once", () => {
    const result = settleScoreLog({
      log: parRound(),
      wallet: { klirr: 60, owned: [], bagSlots: 5 },
      ledger: { alreadyPaid: false },
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.amount).toBe(25);
    expect(result.wallet.klirr).toBe(85);
    expect(result.duplicate).toBe(false);
  });

  test("duplicate round does not double-pay", () => {
    const result = settleScoreLog({
      log: parRound(),
      wallet: { klirr: 85, owned: [], bagSlots: 5 },
      ledger: { alreadyPaid: true, previousAmount: 25 },
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.duplicate).toBe(true);
    expect(result.wallet.klirr).toBe(85);
    expect(result.amount).toBe(25);
  });

  test("practice is rejected", () => {
    const result = settleScoreLog({
      log: {
        courseId: "practice",
        finishedAt,
        roundId: "practice_round_1",
        holes: [{ hole: 1, strokes: 3 }],
      },
      wallet: { klirr: 60, owned: [], bagSlots: 5 },
      ledger: { alreadyPaid: false },
    });
    expect(result).toEqual({ ok: false, error: "practice" });
  });
});

describe("settleRoundOnStore", () => {
  test("writes ledger and wallet", async () => {
    const store = memoryWalletStore();
    const first = await settleRoundOnStore(store, "uid1", parRound(), finishedAt);
    expect(first.ok).toBe(true);
    if (!first.ok) return;
    expect(first.wallet.klirr).toBe(85);

    const second = await settleRoundOnStore(store, "uid1", parRound(), finishedAt);
    expect(second.ok).toBe(true);
    if (!second.ok) return;
    expect(second.duplicate).toBe(true);
    expect(second.wallet.klirr).toBe(85);
  });
});
