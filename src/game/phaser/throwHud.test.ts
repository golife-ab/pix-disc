import { describe, expect, test } from "vitest";
import { hitThrowHud, throwHudRows } from "@/game/phaser/throwHud";

const FONT_OK = /^[A-ZÅÄÖ0-9 \->]*$/;

describe("kast-HUD", () => {
  test("visar sikte, hyzer, näsa, höjd och hårdhet med svenska genvägar", () => {
    const rows = throwHudRows({
      mode: "aim",
      aimDegrees: 37,
      hyzer: 0,
      nose: 0,
      power: 0,
    });

    expect(rows.map((row) => row.kind)).toEqual(["aim", "hyzer", "nose", "height", "power"]);
    expect(rows.map((row) => row.title)).toEqual(["SIKTE", "HYZER", "NÄSA", "HÖJD", "HÅRDHET"]);
    expect(rows.map((row) => row.shortcut)).toEqual(["VÄNSTER HÖGER", "UPP NER", "W S", "D LÄGRE   E HÖGRE", "SPACE"]);
    for (const row of rows) {
      expect(row.title).toMatch(FONT_OK);
      expect(row.shortcut).toMatch(FONT_OK);
      expect(row.valueLabel).toMatch(FONT_OK);
    }
  });

  test("siktet är aktivt i sikte, hårdheten i power", () => {
    const aim = throwHudRows({
      mode: "aim",
      aimDegrees: 0,
      hyzer: 0.4,
      nose: -0.2,
      power: 0,
    });
    const power = throwHudRows({
      mode: "power",
      aimDegrees: 0,
      hyzer: 0.4,
      nose: -0.2,
      power: 64,
    });

    expect(aim.find((row) => row.kind === "aim")?.active).toBe(true);
    expect(aim.find((row) => row.kind === "hyzer")?.active).toBe(true);
    expect(aim.find((row) => row.kind === "nose")?.active).toBe(true);
    expect(aim.find((row) => row.kind === "power")?.active).toBe(false);
    expect(aim.find((row) => row.kind === "power")?.valueLabel).toBe("--");

    expect(power.find((row) => row.kind === "power")?.active).toBe(true);
    expect(power.find((row) => row.kind === "power")?.valueLabel).toBe("64");
    expect(power.find((row) => row.kind === "aim")?.active).toBe(false);
  });

  test("hyzer- och näsetext följer vinkeln", () => {
    const rows = throwHudRows({
      mode: "aim",
      aimDegrees: 400,
      hyzer: 1,
      nose: -1,
      power: 10,
    });
    expect(rows.find((row) => row.kind === "aim")?.valueLabel).toBe("040");
    expect(rows.find((row) => row.kind === "hyzer")?.valueLabel).toBe("HYZER");
    expect(rows.find((row) => row.kind === "nose")?.valueLabel).toBe("NER");
    expect(rows.find((row) => row.kind === "hyzer")?.fill).toBe(1);
    expect(rows.find((row) => row.kind === "nose")?.fill).toBe(-1);
  });

  test("klick på vänster halva sänker, höger höjer", () => {
    const rows = throwHudRows({
      mode: "aim",
      aimDegrees: 0,
      hyzer: 0,
      nose: 0,
      power: 0,
    });
    expect(hitThrowHud(150, 14, rows)).toBe("aimLeft");
    expect(hitThrowHud(400, 42, rows)).toBe("noseUp");
  });
});
