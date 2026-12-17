import type { ScoreLog, ScoreLogHole } from "@/server/wallet/score-log";

export function parseScoreLog(body: unknown): ScoreLog | null {
  if (!body || typeof body !== "object") return null;
  const value = body as Record<string, unknown>;
  if (typeof value.courseId !== "string" || !value.courseId) return null;
  if (typeof value.finishedAt !== "string" || !value.finishedAt) return null;
  if (typeof value.roundId !== "string" || !value.roundId) return null;
  if (!Array.isArray(value.holes)) return null;

  const holes: ScoreLogHole[] = [];
  for (const entry of value.holes) {
    if (!entry || typeof entry !== "object") return null;
    const hole = entry as Record<string, unknown>;
    if (typeof hole.hole !== "number" || typeof hole.strokes !== "number") return null;
    holes.push({ hole: hole.hole, strokes: hole.strokes });
  }

  return {
    courseId: value.courseId,
    finishedAt: value.finishedAt,
    roundId: value.roundId,
    holes,
  };
}
