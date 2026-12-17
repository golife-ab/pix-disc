import { creditKlirr, klirrForFinishedRound } from "@/game/sim/klirr";
import type { ShopWallet } from "@/content/shop";
import { normalizeWallet } from "@/content/shop";
import { scorecardFromLog, type ScoreLog, type ScoreLogError } from "@/server/wallet/score-log";

export type SettleLedger = {
  /** True when this uid+roundId was already paid. */
  alreadyPaid: boolean;
  previousAmount?: number;
};

export type SettleInput = {
  log: ScoreLog;
  wallet: ShopWallet;
  ledger: SettleLedger;
};

export type SettleError = ScoreLogError | "already_paid";

export type SettleResult =
  | {
      ok: true;
      amount: number;
      wallet: ShopWallet;
      duplicate: boolean;
    }
  | { ok: false; error: SettleError };

/**
 * Recompute Klirr from the score log (server pars) and credit once per roundId.
 * Practice / unknown course → error (caller pays nothing).
 */
export function settleScoreLog(input: SettleInput): SettleResult {
  const parsed = scorecardFromLog(input.log);
  if (!parsed.ok) return { ok: false, error: parsed.error };

  const amount = klirrForFinishedRound(parsed.card);
  if (input.ledger.alreadyPaid) {
    return {
      ok: true,
      amount: input.ledger.previousAmount ?? amount,
      wallet: normalizeWallet(input.wallet),
      duplicate: true,
    };
  }

  return {
    ok: true,
    amount,
    wallet: normalizeWallet({
      ...input.wallet,
      klirr: creditKlirr(input.wallet.klirr, amount),
    }),
    duplicate: false,
  };
}
