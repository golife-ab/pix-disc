import { describe, expect, test } from "vitest";
import {
  buildReadyGroup,
  readyPadLabel,
  togglePadReady,
} from "@/game/sim/ready-pad";

describe("ready-pad", () => {
  test("allReady kräver alla närvarande", () => {
    const partial = buildReadyGroup(
      [
        { uid: "u1", name: "Ada", ready: true },
        { uid: "u2", name: "Bo", ready: false },
      ],
      "practice",
      () => 0.5,
    );
    expect(partial.allReady).toBe(false);
    expect(partial.readyCount).toBe(1);
    expect(partial.total).toBe(2);
    expect(partial.firstTeeOrder).toEqual([]);

    const full = buildReadyGroup(
      [
        { uid: "u1", name: "Ada", ready: true },
        { uid: "u2", name: "Bo", ready: true },
      ],
      "jarva-front9",
      () => 0.1,
    );
    expect(full.allReady).toBe(true);
    expect(full.courseId).toBe("jarva-front9");
    expect(full.playerIds).toEqual(["u1", "u2"]);
    expect(full.names).toEqual(["Ada", "Bo"]);
    expect(full.firstTeeOrder).toHaveLength(2);
    expect(new Set(full.firstTeeOrder)).toEqual(new Set(["u1", "u2"]));
  });

  test("tom grupp är inte klar", () => {
    const empty = buildReadyGroup([], "practice");
    expect(empty.allReady).toBe(false);
    expect(empty.total).toBe(0);
  });

  test("etiketter och toggle", () => {
    expect(togglePadReady(false)).toBe(true);
    expect(togglePadReady(true)).toBe(false);
    expect(readyPadLabel({ ...buildReadyGroup([], "practice"), total: 0 }, false)).toBe("REDO?");
    expect(
      readyPadLabel(
        buildReadyGroup(
          [
            { uid: "a", name: "A", ready: true },
            { uid: "b", name: "B", ready: true },
          ],
          "practice",
          () => 0.5,
        ),
        true,
      ),
    ).toBe("KLARA 2/2");
  });
});
