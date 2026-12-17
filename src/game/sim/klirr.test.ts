import { describe, expect, test } from "vitest";
import { creditKlirr, klirrForFinishedRound } from "@/game/sim/klirr";
import { emptyScorecard, finishRound, recordHole } from "@/game/sim/scorecard";

describe("klirr payout", () => {
  test("övning ger 0", () => {
    let card = emptyScorecard("practice");
    card = recordHole(card, 1, 3, 3);
    card = finishRound(card, "2026-12-17T20:00:00.000Z");
    expect(klirrForFinishedRound(card)).toBe(0);
  });

  test("par ger 25", () => {
    let card = emptyScorecard("jarva-front9");
    for (let hole = 1; hole <= 9; hole += 1) card = recordHole(card, hole, 3, 3);
    card = finishRound(card, "2026-12-17T20:00:00.000Z");
    expect(klirrForFinishedRound(card)).toBe(25);
  });

  test("under par ger +10 per slag, tak 80", () => {
    let card = emptyScorecard("jarva-front9");
    // 9 under: 25 + 90 would exceed cap → 80
    for (let hole = 1; hole <= 9; hole += 1) card = recordHole(card, hole, 4, 3);
    card = finishRound(card, "2026-12-17T20:00:00.000Z");
    expect(klirrForFinishedRound(card)).toBe(80);
  });

  test("över par ger 15", () => {
    let card = emptyScorecard("jarva-front9");
    for (let hole = 1; hole <= 9; hole += 1) card = recordHole(card, hole, 3, 4);
    card = finishRound(card, "2026-12-17T20:00:00.000Z");
    expect(klirrForFinishedRound(card)).toBe(15);
  });

  test("ess ger +20", () => {
    let card = emptyScorecard("jarva-front9");
    card = recordHole(card, 1, 3, 1);
    for (let hole = 2; hole <= 9; hole += 1) card = recordHole(card, hole, 3, 3);
    card = finishRound(card, "2026-12-17T20:00:00.000Z");
    // toPar = (1+24) - 27 = -2 → 25 + 20 = 45, plus ace 20 → 65
    expect(klirrForFinishedRound(card)).toBe(65);
  });

  test("creditKlirr clamp", () => {
    expect(creditKlirr(50, 10)).toBe(60);
    expect(creditKlirr(50, -5)).toBe(50);
    expect(creditKlirr(99990, 100)).toBe(99999);
  });
});
