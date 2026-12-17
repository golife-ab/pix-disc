import { describe, expect, test } from "vitest";
import {
  buildResultsSummary,
  formatToParLabel,
  resultsActionLabel,
  resultsActions,
  resultsLaunchFromRound,
} from "@/game/sim/round-results";
import { emptyScorecard, finishRound, recordHole } from "@/game/sim/scorecard";

describe("round-results", () => {
  test("formats to-par labels", () => {
    expect(formatToParLabel(0)).toBe("E");
    expect(formatToParLabel(2)).toBe("+2");
    expect(formatToParLabel(-1)).toBe("-1");
  });

  test("builds resultattavla summary with hole rows", () => {
    let card = emptyScorecard("jarva-front9");
    card = recordHole(card, 1, 3, 4);
    card = recordHole(card, 2, 3, 2);
    card = finishRound(card, "2026-12-17T20:00:00.000Z");
    const launch = resultsLaunchFromRound({
      scorecard: card,
      klirrEarned: 12,
      personalBest: {
        courseId: "jarva-front9",
        total: 5,
        toPar: -1,
        finishedAt: "2026-12-17T20:00:00.000Z",
      },
      playerName: "Anton",
      launch: {
        courseId: "jarva-front9",
        guest: true,
        roomCode: "K7PM",
        online: true,
      },
    });
    const summary = buildResultsSummary(launch);
    expect(summary.title).toBe("RESULTATTAVLA");
    expect(summary.courseLabel).toBe("FRONT9");
    expect(summary.holes).toEqual([
      { hole: 1, strokes: 4, par: 3, toParLabel: "+1" },
      { hole: 2, strokes: 2, par: 3, toParLabel: "-1" },
    ]);
    expect(summary.totalLabel).toBe("6 SLAG");
    expect(summary.toParLabel).toBe("E");
    expect(summary.klirrLine).toBe("+12 KLIRR");
    expect(summary.bestLine).toBe("BÄSTA 5 (-1)");
    expect(summary.hasRoom).toBe(true);
  });

  test("room games offer till rum + lämna; solo offers ny runda + lämna", () => {
    expect(resultsActions(true)).toEqual(["room", "leave"]);
    expect(resultsActions(false)).toEqual(["again", "leave"]);
    expect(resultsActionLabel("room")).toBe("TILL RUM");
    expect(resultsActionLabel("leave")).toBe("LÄMNA");
    expect(resultsActionLabel("again")).toBe("NY RUNDA");
  });
});
