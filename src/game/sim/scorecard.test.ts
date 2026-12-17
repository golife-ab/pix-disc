import { describe, expect, test } from "vitest";
import {
  emptyScorecard,
  finishRound,
  loadBest,
  recordHole,
  saveBestIfBetter,
  toPar,
  totalStrokes,
} from "@/game/sim/scorecard";

function memoryStorage(): Storage {
  const map = new Map<string, string>();
  return {
    get length() {
      return map.size;
    },
    clear: () => map.clear(),
    getItem: (key) => map.get(key) ?? null,
    key: (index) => [...map.keys()][index] ?? null,
    removeItem: (key) => {
      map.delete(key);
    },
    setItem: (key, value) => {
      map.set(key, value);
    },
  };
}

describe("scorekort", () => {
  test("summerar slag och mot par", () => {
    let card = emptyScorecard("jarva-front9");
    card = recordHole(card, 1, 3, 4);
    card = recordHole(card, 2, 3, 2);
    expect(totalStrokes(card)).toBe(6);
    expect(toPar(card)).toBe(0);
  });

  test("sparar personbästa och byter bara vid bättre runda", () => {
    const storage = memoryStorage();
    let card = emptyScorecard("jarva-front9");
    card = recordHole(card, 1, 3, 3);
    card = finishRound(card, "2026-01-01T00:00:00.000Z");
    const first = saveBestIfBetter(storage, card, card.finishedAt!);
    expect(first.total).toBe(3);

    let worse = emptyScorecard("jarva-front9");
    worse = recordHole(worse, 1, 3, 5);
    worse = finishRound(worse, "2026-01-02T00:00:00.000Z");
    expect(saveBestIfBetter(storage, worse, worse.finishedAt!).total).toBe(3);

    let better = emptyScorecard("jarva-front9");
    better = recordHole(better, 1, 3, 2);
    better = finishRound(better, "2026-01-03T00:00:00.000Z");
    expect(saveBestIfBetter(storage, better, better.finishedAt!).total).toBe(2);
    expect(loadBest(storage, "jarva-front9")?.total).toBe(2);
  });
});
