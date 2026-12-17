import type { RoundScorecard } from "@/game/sim/scorecard";
import { toPar, totalStrokes } from "@/game/sim/scorecard";

/** PLAN: par → 25, under par +10/slag (tak 80), over par → 15, ess +20. */
export const KLIRR_PAR_PAYOUT = 25;
export const KLIRR_UNDER_PAR_BONUS = 10;
export const KLIRR_UNDER_PAR_CAP = 80;
export const KLIRR_OVER_PAR_PAYOUT = 15;
export const KLIRR_ACE_BONUS = 20;

/**
 * Klirr for a finished card. Practice (övning) pays 0 — PLAN: offline practice earns nothing.
 * Client-side stub until fas 4 server recompute; never trust this alone for production economy.
 */
export function klirrForFinishedRound(card: RoundScorecard): number {
  if (card.courseId === "practice") return 0;
  if (!card.finishedAt || card.holes.length === 0) return 0;

  const relative = toPar(card);
  let payout =
    relative === 0
      ? KLIRR_PAR_PAYOUT
      : relative < 0
        ? Math.min(KLIRR_UNDER_PAR_CAP, KLIRR_PAR_PAYOUT + -relative * KLIRR_UNDER_PAR_BONUS)
        : KLIRR_OVER_PAR_PAYOUT;

  const aces = card.holes.filter((hole) => hole.strokes === 1).length;
  payout += aces * KLIRR_ACE_BONUS;

  // Guard: absurd cards pay nothing.
  if (totalStrokes(card) < 1) return 0;
  return Math.max(0, Math.min(99999, payout));
}

export function creditKlirr(balance: number, amount: number): number {
  if (amount <= 0) return Math.max(0, Math.floor(balance));
  return Math.max(0, Math.min(99999, Math.floor(balance) + Math.floor(amount)));
}
