import { describe, expect, test } from "vitest";
import {
  buildResultsSummary,
  formatToParLabel,
  rankPlayers,
  recordGroupHole,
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

test("keeps all four scorecards by id across tee orders, replays and ties", () => {
  const players = [5, 2, 4, 3].map((strokes, i) => ({ id: String(i), name: "Alex", strokes }));
  const first = recordGroupHole([], "jarva-back18", 10, 3, players);
  const next = players.toReversed().map(p => ({ ...p, strokes: 3 }));
  const cards = recordGroupHole(first, "jarva-back18", 11, 3, next);
  expect(rankPlayers(cards, "0")).toMatchObject([
    { rank: 1, prize: "GULD", id: "1", total: 5, relative: "-1", you: false },
    { rank: 2, prize: "SILVER", id: "3", total: 6, relative: "E", you: false },
    { rank: 3, prize: "BRONS", id: "2", total: 7, relative: "+1", you: false },
    { rank: 4, prize: "TOAPAPPER", id: "0", total: 8, relative: "+2", you: true },
  ]);
  next[0]!.strokes = 2;
  const replay = recordGroupHole(cards, "jarva-back18", 11, 3, next);
  expect(replay[0]!.card.holes.map(h => h.strokes)).toEqual([3, 2]);
  expect(rankPlayers(replay, "3").map(p => [p.rank, p.prize])).toEqual([
    [1, "GULD"], [1, "GULD"], [3, "BRONS"], [4, "TOAPAPPER"],
  ]);
});
