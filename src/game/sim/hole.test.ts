import { describe, expect, test } from "vitest";
import { recordBasket, recordThrow, startHole } from "@/game/sim/hole";

describe("hål", () => {
  test("nytt hål börjar på noll slag och är inte klart", () => {
    expect(startHole()).toEqual({ strokes: 0, complete: false });
  });

  test("varje kast räknas som ett slag", () => {
    const after = recordThrow(recordThrow(startHole()));
    expect(after.strokes).toBe(2);
    expect(after.complete).toBe(false);
  });

  test("korg gör hålet klart", () => {
    const done = recordBasket(recordThrow(startHole()));
    expect(done).toEqual({ strokes: 1, complete: true });
  });

  test("klart hål tar inte emot fler slag", () => {
    const done = recordBasket(recordThrow(startHole()));
    expect(recordThrow(done)).toEqual(done);
  });
});
