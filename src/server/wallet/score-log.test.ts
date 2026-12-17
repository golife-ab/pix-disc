import { describe, expect, test } from "vitest";
import { scorecardFromLog } from "@/server/wallet/score-log";

const finishedAt = "2026-12-17T21:00:00.000Z";
const roundId = "jarva-front9_20261217210000_abc";

function front9Log(strokes: number[]) {
  return {
    courseId: "jarva-front9",
    finishedAt,
    roundId,
    holes: strokes.map((value, index) => ({ hole: index + 1, strokes: value })),
  };
}

describe("scorecardFromLog", () => {
  test("rebuilds card with server pars", () => {
    const result = scorecardFromLog(front9Log([3, 3, 3, 3, 3, 3, 3, 3, 3]));
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.card.holes).toHaveLength(9);
    expect(result.card.holes.every((hole) => hole.par === 3)).toBe(true);
    expect(result.card.courseId).toBe("jarva-front9");
  });

  test("rejects practice", () => {
    const result = scorecardFromLog({
      ...front9Log([3]),
      courseId: "practice",
      holes: [{ hole: 1, strokes: 3 }],
    });
    expect(result).toEqual({ ok: false, error: "practice" });
  });

  test("rejects incomplete Front9", () => {
    const result = scorecardFromLog(front9Log([3, 3, 3]));
    expect(result).toEqual({ ok: false, error: "incomplete" });
  });

  test("rejects absurd strokes", () => {
    const strokes = [3, 3, 3, 3, 3, 3, 3, 3, 0];
    expect(scorecardFromLog(front9Log(strokes))).toEqual({ ok: false, error: "bad_strokes" });
  });

  test("ignores client-supplied par by rebuilding from course", () => {
    const result = scorecardFromLog(front9Log([2, 3, 3, 3, 3, 3, 3, 3, 3]));
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.card.holes[0]).toEqual({ hole: 1, par: 3, strokes: 2 });
  });
});
