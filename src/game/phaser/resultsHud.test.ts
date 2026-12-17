import { describe, expect, test } from "vitest";
import { hitHudButton } from "@/game/phaser/hudButtons";
import { resultsBoardButtons } from "@/game/phaser/resultsHud";

describe("resultsHud", () => {
  test("room resultattavla has till rum and lämna", () => {
    const buttons = resultsBoardButtons(true);
    expect(buttons.map((btn) => btn.id)).toEqual(["results:room", "results:leave"]);
    expect(buttons[0]?.label).toBe("TILL RUM");
    expect(buttons[1]?.label).toBe("LÄMNA");
    expect(hitHudButton(buttons, buttons[0]!.x + 4, buttons[0]!.y + 4)).toBe("results:room");
    expect(hitHudButton(buttons, buttons[1]!.x + 4, buttons[1]!.y + 4)).toBe("results:leave");
  });

  test("solo resultattavla has ny runda and lämna", () => {
    const buttons = resultsBoardButtons(false);
    expect(buttons.map((btn) => btn.id)).toEqual(["results:again", "results:leave"]);
    expect(buttons[0]?.label).toBe("NY RUNDA");
    expect(buttons[0]?.shortcut).toBe("SPACE");
  });
});
