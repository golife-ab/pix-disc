import { normalizeWallet, type ShopWallet } from "@/content/shop";
import { settleScoreLog } from "@/server/wallet/settle";
import type { ScoreLog } from "@/server/wallet/score-log";
import { ensureWalletOnStore, type WalletStore } from "@/server/wallet/store";

export type SettleServiceResult =
  | {
      ok: true;
      amount: number;
      wallet: ShopWallet;
      duplicate: boolean;
    }
  | { ok: false; error: string; status: number };

export async function settleRoundOnStore(
  store: WalletStore,
  uid: string,
  log: ScoreLog,
  now: string,
): Promise<SettleServiceResult> {
  const ensured = await ensureWalletOnStore(store, uid, now);
  const ledger = await store.readLedger(uid, log.roundId);
  const settled = settleScoreLog({
    log,
    wallet: ensured.wallet,
    ledger: {
      alreadyPaid: Boolean(ledger),
      previousAmount: ledger?.amount,
    },
  });

  if (!settled.ok) {
    return { ok: false, error: settled.error, status: 400 };
  }

  if (!settled.duplicate) {
    await store.writeWallet(uid, settled.wallet, now);
    await store.writeLedger(uid, log.roundId, {
      courseId: log.courseId,
      amount: settled.amount,
      finishedAt: log.finishedAt,
      paidAt: now,
    });
  }

  return {
    ok: true,
    amount: settled.amount,
    wallet: normalizeWallet(settled.wallet),
    duplicate: settled.duplicate,
  };
}
