import { describe, expect, test } from "vitest";
import { recordBasket, recordPenalty, recordThrow, startHole } from "@/game/sim/hole";

describe("hål", () => {
  test("nytt hål börjar på noll slag och är inte klart", () => {
    expect(startHole()).toEqual({ strokes: 0, complete: false, par: 3 });
  });

  test("varje kast räknas som ett slag", () => {
    const after = recordThrow(recordThrow(startHole()));
    expect(after.strokes).toBe(2);
    expect(after.complete).toBe(false);
  });

  test("korg gör hålet klart", () => {
    const done = recordBasket(recordThrow(startHole()));
    expect(done).toEqual({ strokes: 1, complete: true, par: 3 });
  });

  test("klart hål tar inte emot fler slag", () => {
    const done = recordBasket(recordThrow(startHole()));
    expect(recordThrow(done)).toEqual(done);
  });

  test("OB-straff lägger till ett slag", () => {
    const after = recordPenalty(recordThrow(startHole()));
    expect(after.strokes).toBe(2);
  });

  test("par plus fyra låser hålet", () => {
    let hole = startHole(3);
    for (let i = 0; i < 7; i += 1) hole = recordThrow(hole);
    expect(hole.strokes).toBe(7);
    expect(hole.complete).toBe(true);
  });
});
