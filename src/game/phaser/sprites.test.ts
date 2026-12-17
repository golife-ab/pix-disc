import { describe, expect, test } from "vitest";
import {
  paintPlayer,
  playerRows,
  poseFromAim,
  poseFromWalk,
  tickWalkClock,
  walkFrameAt,
  WALK_FRAME_SEC,
  type PlayerFrame,
  type Pose,
} from "@/game/phaser/sprites";

const POSES: Pose[] = ["front", "back", "side"];
const WALK_FRAMES = ["idle", "stepA", "stepB"] as const;
const ALL_FRAMES: PlayerFrame[] = ["idle", "stepA", "stepB", "hold", "windup", "release"];
const PLAYER_CHARS = new Set([".", "h", "o", "s", "e", "t", "n", "b", "d"]);

function bCells(rows: string[]): string {
  const cells: string[] = [];
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x += 1) {
      if (row[x] === "b") cells.push(`${String(x)},${String(y)}`);
    }
  });
  return cells.join(" ");
}

function hasChar(rows: string[], ch: string): boolean {
  return rows.some((row) => row.includes(ch));
}

function maxBootRow(rows: string[], side: "left" | "right"): number {
  let max = -1;
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x += 1) {
      if (row[x] !== "b") continue;
      if (side === "left" && x < 8) max = Math.max(max, y);
      if (side === "right" && x >= 8) max = Math.max(max, y);
    }
  });
  return max;
}

function paintSample(
  pose: Pose,
  shirt: string,
  hat: string,
  frame: PlayerFrame,
): { hat: string | undefined; shirt: string | undefined } {
  const pixels = new Map<string, string>();
  let fillStyle = "";
  const ctx = {
    canvas: { width: 16, height: 16 },
    clearRect() {},
    set fillStyle(value: string) {
      fillStyle = value;
    },
    get fillStyle() {
      return fillStyle;
    },
    fillRect(x: number, y: number) {
      pixels.set(`${String(x)},${String(y)}`, fillStyle);
    },
  };
  paintPlayer(ctx as unknown as CanvasRenderingContext2D, pose, shirt, hat, frame);
  const rows = playerRows(pose, frame);
  const hatAt = findChar(rows, "h");
  const shirtAt = findChar(rows, "t");
  return {
    hat: pixels.get(`${String(hatAt.x)},${String(hatAt.y)}`),
    shirt: pixels.get(`${String(shirtAt.x)},${String(shirtAt.y)}`),
  };
}

function findChar(rows: string[], ch: string): { x: number; y: number } {
  for (let y = 0; y < rows.length; y += 1) {
    const x = rows[y]?.indexOf(ch) ?? -1;
    if (x >= 0) return { x, y };
  }
  throw new Error(`Saknar ${ch}`);
}

describe("spelarsprites", () => {
  test("alla rutor är 16×16 med kända tecken", () => {
    for (const pose of POSES) {
      for (const frame of ALL_FRAMES) {
        const rows = playerRows(pose, frame);
        expect(rows).toHaveLength(16);
        for (const row of rows) {
          expect(row).toHaveLength(16);
          for (const ch of row) {
            expect(PLAYER_CHARS.has(ch)).toBe(true);
          }
        }
      }
    }
  });

  test("idle front/back/side är samma stillbilder som förut", () => {
    expect(playerRows("front", "idle").join("\n")).toBe(
      [
        "................",
        "....hhhhhhhh....",
        "...hhhhhhhhhh...",
        "...hhhoooohhh...",
        "..ooossssssooo..",
        "..ooseseesssoo..",
        "..oossssssssoo..",
        "...oottttttoo...",
        "..otttttttttto..",
        "..ot.tttttt.to..",
        "...oonnnnnnoo...",
        "....onnnnno.....",
        "....obbbbbo.....",
        ".....bb..bb.....",
        ".....bb..bb.....",
        "................",
      ].join("\n"),
    );
    expect(playerRows("back", "idle")[5]).toBe("..oossssssssoo..");
    expect(playerRows("side", "idle")[13]).toBe("....obb.bb......");
  });

  test("varje pose har h och t för palettbyte, även i steg", () => {
    for (const pose of POSES) {
      for (const frame of WALK_FRAMES) {
        const rows = playerRows(pose, frame);
        expect(hasChar(rows, "h")).toBe(true);
        expect(hasChar(rows, "t")).toBe(true);
      }
    }
  });

  test("steg flyttar b-pixlar och gör motsatt ben 1 px kortare", () => {
    for (const pose of POSES) {
      const idle = bCells(playerRows(pose, "idle"));
      const stepA = playerRows(pose, "stepA");
      const stepB = playerRows(pose, "stepB");
      expect(bCells(stepA)).not.toBe(idle);
      expect(bCells(stepB)).not.toBe(idle);
      expect(bCells(stepA)).not.toBe(bCells(stepB));
      if (pose === "side") {
        expect(maxBootRow(stepA, "right")).toBeGreaterThan(maxBootRow(stepA, "left"));
        expect(maxBootRow(stepB, "left")).toBeGreaterThan(maxBootRow(stepB, "right"));
      } else {
        expect(maxBootRow(stepA, "left")).toBeGreaterThan(maxBootRow(stepA, "right"));
        expect(maxBootRow(stepB, "right")).toBeGreaterThan(maxBootRow(stepB, "left"));
      }
    }
  });

  test("paintPlayer mappar h till mössa och t till tröja, default idle", () => {
    const painted = paintSample("front", "#d64545", "#2c4fa8", "idle");
    expect(painted.hat).toBe("#2c4fa8");
    expect(painted.shirt).toBe("#d64545");
    const fourArg = paintSample("side", "#e07a32", "#4e8a3a", "idle");
    expect(fourArg.hat).toBe("#4e8a3a");
    expect(fourArg.shirt).toBe("#e07a32");
  });

  test("hold ritar disc-blob, release på SIDE har ingen disc kvar", () => {
    for (const pose of POSES) {
      expect(hasChar(playerRows(pose, "hold"), "d")).toBe(true);
    }
    expect(hasChar(playerRows("side", "windup"), "d")).toBe(true);
    expect(hasChar(playerRows("side", "release"), "d")).toBe(false);
    expect(playerRows("front", "windup")).toEqual(playerRows("front", "hold"));
  });
});

describe("gångklocka", () => {
  test("8 fps: contact, stepA, contact, stepB", () => {
    expect(WALK_FRAME_SEC).toBe(0.125);
    expect(walkFrameAt(0)).toBe("idle");
    expect(walkFrameAt(0.125)).toBe("stepA");
    expect(walkFrameAt(0.25)).toBe("idle");
    expect(walkFrameAt(0.375)).toBe("stepB");
    expect(walkFrameAt(0.5)).toBe("idle");
  });

  test("första steget hoppar till stepA, släpp nollställer", () => {
    expect(tickWalkClock(0, 0.016, false)).toBe(0);
    expect(tickWalkClock(0, 0.016, true)).toBe(WALK_FRAME_SEC);
    expect(tickWalkClock(WALK_FRAME_SEC, 0.016, true)).toBeCloseTo(0.141, 3);
    expect(tickWalkClock(0.2, 0.016, false)).toBe(0);
  });
});

describe("gångvändning", () => {
  test("pilar styr pose, stillastående ger null", () => {
    expect(poseFromWalk(0, 0)).toBeNull();
    expect(poseFromWalk(1, 0)).toEqual({ pose: "side", facingLeft: false });
    expect(poseFromWalk(-1, 0)).toEqual({ pose: "side", facingLeft: true });
    expect(poseFromWalk(0, 1)).toEqual({ pose: "front", facingLeft: false });
    expect(poseFromWalk(0, -1)).toEqual({ pose: "back", facingLeft: false });
  });

  test("gångriktning är inte kastvinkel", () => {
    expect(poseFromWalk(1, 1)).toEqual({ pose: "front", facingLeft: false });
    expect(poseFromWalk(-1, -1)).toEqual({ pose: "back", facingLeft: false });
    expect(poseFromWalk(-1, 0)).toEqual({ pose: "side", facingLeft: true });
    expect(poseFromAim(0)).toEqual({ pose: "side", facingLeft: false });
  });
});

describe("kastvändning", () => {
  test("0 höger, 90 fram, 180 vänster, 270 bak", () => {
    expect(poseFromAim(0)).toEqual({ pose: "side", facingLeft: false });
    expect(poseFromAim(90)).toEqual({ pose: "front", facingLeft: false });
    expect(poseFromAim(180)).toEqual({ pose: "side", facingLeft: true });
    expect(poseFromAim(270)).toEqual({ pose: "back", facingLeft: false });
  });
});
