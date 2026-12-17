import { courseHolePars } from "@/server/wallet/course-pars";
import type { HoleScore, RoundScorecard } from "@/game/sim/scorecard";

/** Client-submitted hole strokes. Server attaches course pars — never trusts client par. */
export type ScoreLogHole = {
  hole: number;
  strokes: number;
};

export type ScoreLog = {
  courseId: string;
  holes: ScoreLogHole[];
  finishedAt: string;
  /** Idempotency key — one payout per uid+roundId. */
  roundId: string;
};

export type ScoreLogError =
  | "practice"
  | "unknown_course"
  | "incomplete"
  | "bad_strokes"
  | "bad_finished_at"
  | "bad_round_id";

export type ScoreLogResult =
  | { ok: true; card: RoundScorecard; roundId: string }
  | { ok: false; error: ScoreLogError };

function isIsoFinishedAt(value: string): boolean {
  if (value.length < 20 || value.length > 40) return false;
  const ms = Date.parse(value);
  return Number.isFinite(ms);
}

function isRoundId(value: string): boolean {
  return value.length >= 8 && value.length <= 64 && /^[A-Za-z0-9_-]+$/.test(value);
}

/**
 * Rebuild a scorecard from the client's stroke log using **server** pars.
 * Practice and unknown courses are rejected (payout 0 / no credit).
 */
export function scorecardFromLog(log: ScoreLog): ScoreLogResult {
  if (log.courseId === "practice") return { ok: false, error: "practice" };
  if (!isRoundId(log.roundId)) return { ok: false, error: "bad_round_id" };
  if (!isIsoFinishedAt(log.finishedAt)) return { ok: false, error: "bad_finished_at" };

  const pars = courseHolePars(log.courseId);
  if (!pars) return { ok: false, error: "unknown_course" };
  if (log.holes.length !== pars.length) return { ok: false, error: "incomplete" };

  const byHole = new Map<number, number>();
  for (const entry of log.holes) {
    if (!Number.isInteger(entry.hole) || !Number.isInteger(entry.strokes)) {
      return { ok: false, error: "bad_strokes" };
    }
    if (entry.strokes < 1 || entry.strokes > 20) return { ok: false, error: "bad_strokes" };
    if (byHole.has(entry.hole)) return { ok: false, error: "incomplete" };
    byHole.set(entry.hole, entry.strokes);
  }

  const holes: HoleScore[] = [];
  for (const expected of pars) {
    const strokes = byHole.get(expected.hole);
    if (strokes === undefined) return { ok: false, error: "incomplete" };
    holes.push({ hole: expected.hole, par: expected.par, strokes });
  }

  return {
    ok: true,
    roundId: log.roundId,
    card: {
      courseId: log.courseId,
      holes,
      finishedAt: log.finishedAt,
    },
  };
}
