import { buildResultsSummary, rankPlayers } from "@/game/sim/round-results";
import { describe, expect, test } from "vitest";
import { hitHudButton } from "@/game/phaser/hudButtons";
import { drawResultsBoard, resultsBoardButtons } from "@/game/phaser/resultsHud";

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

test("Järva 10–27 visar båda niohålskolumner utan överlapp", () => {
  const cells = new Set<string>();
  drawResultsBoard(
    {
      fillStyle() {},
      fillRect(x, y, w, h) {
        // Only glyph pixels. Ignore the panel, stripes and trophy.
        if (w === 1 && h === 1 && y >= 90 && y < 198 && x < 340) {
          const col = x < 210 ? 0 : 1;
          cells.add(col + "/" + Math.floor((y - 90) / 12));
        }
      },
    },
    {
      title: "RESULTATTAVLA",
      courseLabel: "10–27",
      playerName: "Anton",
      holes: Array.from({ length: 18 }, (_, i) => ({
        hole: i + 10,
        strokes: 3,
        par: 3,
        toParLabel: "E",
      })),
      totalLabel: "54 SLAG",
      toParLabel: "E",
      klirrLine: null,
      bestLine: null,
      hasRoom: false,
    },
  );
  expect(cells.size).toBe(18);
});

test("shows all 72 hole scores for four players on Järva 10–27", () => {
  const holes = Array.from({ length: 18 }, (_, i) => ({ hole: i + 10, strokes: 3, par: 3 }));
  const card = { courseId: "jarva-back18", holes, finishedAt: null };
  const standings = rankPlayers([0, 1, 2, 3].map(i => ({
    id: String(i), name: "A".repeat(24),
    card: { ...card, holes: holes.map(h => ({ ...h, strokes: h.strokes + i })) },
  })), "3");
  const cells = new Set<string>();
  drawResultsBoard({
    fillStyle() {},
    fillRect(x, y, w, h) {
      if (w !== 1 || h !== 1 || y < 76 || y >= 220 || x < 206 || x >= 426) return;
      cells.add(Math.floor((y - 76) / 36) + "/" + Math.floor((x - 206) * 18 / 220));
    },
  }, buildResultsSummary({
    standings, scorecard: card, courseId: "jarva-back18", roomCode: "TEST",
    online: true, playerName: "Alex", klirrEarned: 10, personalBest: null,
  }));
  expect(cells.size).toBe(72);
});
