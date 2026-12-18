// PixDisc overworld sprites — Gen-3 GBA / FireRed-readable silhouettes.
// Original character (not Nintendo IP).
// Palette keys: `h` hat, `a` hair, `t` shirt, `n` pants, `b` shoes.
// `d` is a baked disc blob on hold / windup frames only.

import { HAT_GOLD, HAT_NONE, HAT_SUN } from "@/profile/clothes";
import {
  discColorsFor,
  discRows,
  REST_DISC_VIEW,
  type DiscMoldId,
  type DiscView,
} from "@/game/phaser/discView";

function sheet(rows: string[]): string[] {
  if (rows.length !== 16) {
    throw new Error(`Spelarspriten ska vara 16 rader, inte ${String(rows.length)}.`);
  }
  for (const row of rows) {
    if (row.length !== 16) {
      throw new Error(`Spelarspriten ska vara 16 px bred: "${row}"`);
    }
  }
  return rows;
}

const FRONT_IDLE = sheet([
  "................",
  "....hhhhhhhh....",
  "...hhhhhhhhhh...",
  "...hhhaaaahhh...",
  "..aoossssssooa..",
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
]);

const FRONT_STEP_A = sheet([
  "................",
  "....hhhhhhhh....",
  "...hhhhhhhhhh...",
  "...hhhaaaahhh...",
  "..aoossssssooa..",
  "..ooseseesssoo..",
  "..oossssssssoo..",
  "...oottttttoo...",
  "..otttttttttto..",
  ".ot.ttttttt.to..",
  "...oonnnnnnoo...",
  "....onnnnno.....",
  "....obbbbbo.....",
  "....bb...bb.....",
  "....bb..........",
  "....bb..........",
]);

const FRONT_STEP_B = sheet([
  "................",
  "....hhhhhhhh....",
  "...hhhhhhhhhh...",
  "...hhhaaaahhh...",
  "..aoossssssooa..",
  "..ooseseesssoo..",
  "..oossssssssoo..",
  "...oottttttoo...",
  "..otttttttttto..",
  "..ot.ttttttt.to.",
  "...oonnnnnnoo...",
  "....onnnnno.....",
  "....obbbbbo.....",
  ".....bb...bb....",
  "..........bb....",
  "..........bb....",
]);

const FRONT_HOLD = sheet([
  "................",
  "....hhhhhhhh....",
  "...hhhhhhhhhh...",
  "...hhhaaaahhh...",
  "..aoossssssooa..",
  "..ooseseesssoo..",
  "..oossssssssoo..",
  "...oottttttoo...",
  "..ottttttttttodd",
  "..ot.tttttt.ddd.",
  "...oonnnnnnoo...",
  "....onnnnno.....",
  "....obbbbbo.....",
  ".....bb..bb.....",
  ".....bb..bb.....",
  "................",
]);

const BACK_IDLE = sheet([
  "................",
  "....hhhhhhhh....",
  "...hhhhhhhhhh...",
  "...ahhhhhhhha...",
  "..aoossssssooa..",
  "..oossssssssoo..",
  "..oossssssssoo..",
  "...oottttttoo...",
  "..otttttttttto..",
  "..otttttttttto..",
  "...oonnnnnnoo...",
  "....onnnnno.....",
  "....obbbbbo.....",
  ".....bb..bb.....",
  ".....bb..bb.....",
  "................",
]);

const BACK_STEP_A = sheet([
  "................",
  "....hhhhhhhh....",
  "...hhhhhhhhhh...",
  "...ahhhhhhhha...",
  "..aoossssssooa..",
  "..oossssssssoo..",
  "..oossssssssoo..",
  "...oottttttoo...",
  "..otttttttttto..",
  ".otttttttttto...",
  "...oonnnnnnoo...",
  "....onnnnno.....",
  "....obbbbbo.....",
  "....bb...bb.....",
  "....bb..........",
  "....bb..........",
]);

const BACK_STEP_B = sheet([
  "................",
  "....hhhhhhhh....",
  "...hhhhhhhhhh...",
  "...ahhhhhhhha...",
  "..aoossssssooa..",
  "..oossssssssoo..",
  "..oossssssssoo..",
  "...oottttttoo...",
  "..otttttttttto..",
  "...otttttttttto.",
  "...oonnnnnnoo...",
  "....onnnnno.....",
  "....obbbbbo.....",
  ".....bb...bb....",
  "..........bb....",
  "..........bb....",
]);

const BACK_HOLD = sheet([
  "................",
  "....hhhhhhhh....",
  "...hhhhhhhhhh...",
  "...ahhhhhhhha...",
  "..aoossssssooa..",
  "..oossssssssoo..",
  "..oossssssssoo..",
  "...oottttttoo...",
  "..ottttttttttodd",
  "..ottttttttttodd",
  "...oonnnnnnoo...",
  "....onnnnno.....",
  "....obbbbbo.....",
  ".....bb..bb.....",
  ".....bb..bb.....",
  "................",
]);

const SIDE_IDLE = sheet([
  "................",
  "....ahhhhhhh....",
  "...ahhhhhhhh....",
  "...ahhhaooo.....",
  "...aossssso.....",
  "...osesssoo.....",
  "...ossssso......",
  "....ottttto.....",
  "...otttttto.....",
  "...ot.ttt.to....",
  "....onnnno......",
  "....onnnno......",
  "....obbbbo......",
  "....obb.bb......",
  "....obb.bb......",
  "................",
]);

const SIDE_STEP_A = sheet([
  "................",
  "....ahhhhhhh....",
  "...ahhhhhhhh....",
  "...ahhhaooo.....",
  "...aossssso.....",
  "...osesssoo.....",
  "...ossssso......",
  "....ottttto.....",
  "...otttttto.....",
  "...ot.ttt.to....",
  "....onnnno......",
  "....onnnno......",
  "....obbbbo......",
  "...obb...bb.....",
  "..........bb....",
  "..........bb....",
]);

const SIDE_STEP_B = sheet([
  "................",
  "....ahhhhhhh....",
  "...ahhhhhhhh....",
  "...ahhhaooo.....",
  "...aossssso.....",
  "...osesssoo.....",
  "...ossssso......",
  "....ottttto.....",
  "...otttttto.....",
  "...ot.ttt.to....",
  "....onnnno......",
  "....onnnno......",
  "....obbbbo......",
  "....bb..obb.....",
  "....bb..........",
  "....bb..........",
]);

const SIDE_HOLD = sheet([
  "................",
  "....ahhhhhhh....",
  "...ahhhhhhhh....",
  "...ahhhaooo.....",
  "...aossssso.....",
  "...osesssoo.....",
  "...ossssso......",
  "....ottttto.....",
  "...ottttttodd...",
  "...ot.ttt.dd....",
  "....onnnno......",
  "....onnnno......",
  "....obbbbo......",
  "....obb.bb......",
  "....obb.bb......",
  "................",
]);

const SIDE_WINDUP = sheet([
  "................",
  "...ahhhhhhh.....",
  "..ahhhhhhhh.....",
  "..ahhhaooo......",
  "..aossssso......",
  "..osesssoo......",
  "..ossssso.......",
  ".ddottttto......",
  ".ddtttttto......",
  ".dd.ttt.to......",
  "....onnnno......",
  "....onnnno......",
  "....obbbbo......",
  "...obb..bb......",
  "...obb..........",
  "................",
]);

const SIDE_RELEASE = sheet([
  "................",
  ".....ahhhhhhh...",
  "....ahhhhhhhh...",
  "....ahhhaooo....",
  "....aossssso....",
  "....osesssoo....",
  "....ossssso.....",
  "....ottttto.....",
  "....otttttttoo..",
  "....ot.ttt.oo...",
  "....onnnno......",
  "....onnnno......",
  "....obbbbo......",
  ".....bb..obb....",
  "..........obb...",
  "................",
]);

// Kneel beside the bag, leaning forward with both hands on the open flap.
const CHECK_BAG = sheet([
  "................",
  "................",
  ".......ohhhhho..",
  "......oahhhhhho.",
  "......oahhhhhho.",
  "......oaassssso.",
  ".....otaaasseoo.",
  "....otttasssso..",
  "...otttttosso...",
  "...onttttttttss.",
  "..oonnnttttoss..",
  "..obnnnnnnno....",
  "..obbooonnno....",
  "....oo..obbbbo..",
  "........oooooo..",
  "................",
]);

export type Pose = "front" | "back" | "side";
export type WalkFrame = "idle" | "stepA" | "stepB";
export type PlayerFrame = WalkFrame | "hold" | "windup" | "release";

type PoseSheets = {
  idle: string[];
  stepA: string[];
  stepB: string[];
  hold: string[];
  windup?: string[];
  release?: string[];
};

const PLAYER: Record<Pose, PoseSheets> = {
  front: { idle: FRONT_IDLE, stepA: FRONT_STEP_A, stepB: FRONT_STEP_B, hold: FRONT_HOLD },
  back: { idle: BACK_IDLE, stepA: BACK_STEP_A, stepB: BACK_STEP_B, hold: BACK_HOLD },
  side: {
    idle: SIDE_IDLE,
    stepA: SIDE_STEP_A,
    stepB: SIDE_STEP_B,
    hold: SIDE_HOLD,
    windup: SIDE_WINDUP,
    release: SIDE_RELEASE,
  },
};

const PLAYER_COLORS = {
  o: "#1c140f",
  s: "#f0c29a",
  e: "#1c140f",
  n: "#24345f",
  b: "#3a271c",
  d: "#d64545",
} as const;

const DEFAULT_HAIR = "#3a271c";
const DEFAULT_HAT = "#8a5a32";

/** 4-beat GBA walk: contact / stepA / contact / stepB. */
export const WALK_FPS = 8;
export const WALK_FRAME_SEC = 1 / WALK_FPS;

export function playerRows(pose: Pose, frame: PlayerFrame = "idle"): string[] {
  const sheets = PLAYER[pose];
  switch (frame) {
    case "idle":
      return sheets.idle;
    case "stepA":
      return sheets.stepA;
    case "stepB":
      return sheets.stepB;
    case "hold":
      return sheets.hold;
    case "windup":
      return sheets.windup ?? sheets.hold;
    case "release":
      return sheets.release ?? sheets.hold;
    default: {
      const _exhaustive: never = frame;
      return _exhaustive;
    }
  }
}

export function walkFrameAt(elapsedSec: number): WalkFrame {
  const beat = Math.floor(elapsedSec / WALK_FRAME_SEC) % 4;
  if (beat === 1) return "stepA";
  if (beat === 3) return "stepB";
  return "idle";
}

export function tickWalkClock(clock: number, dt: number, moving: boolean): number {
  if (!moving) return 0;
  if (clock === 0) return WALK_FRAME_SEC;
  return clock + dt;
}

/** Walk facing from movement only. Aim is a separate throw-mode heading. */
export function poseFromWalk(mx: number, my: number): { pose: Pose; facingLeft: boolean } | null {
  if (mx === 0 && my === 0) return null;
  if (Math.abs(mx) > Math.abs(my)) return { pose: "side", facingLeft: mx < 0 };
  return { pose: my < 0 ? "back" : "front", facingLeft: false };
}

export function poseFromAim(aimDegrees: number): { pose: Pose; facingLeft: boolean } {
  const deg = ((Math.round(aimDegrees) % 360) + 360) % 360;
  if (deg < 45 || deg >= 315) return { pose: "side", facingLeft: false };
  if (deg < 135) return { pose: "front", facingLeft: false };
  if (deg < 225) return { pose: "side", facingLeft: true };
  return { pose: "back", facingLeft: false };
}

export function paintSprite(
  ctx: CanvasRenderingContext2D,
  rows: string[],
  colors: Record<string, string>,
) {
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  rows.forEach((row, y) => {
    if (row.length !== rows[0]?.length) {
      throw new Error("Spriteraden är inte lika bred som den första.");
    }
    for (let x = 0; x < row.length; x += 1) {
      const color = colors[row[x] ?? ""];
      if (!color) continue;
      ctx.fillStyle = color;
      ctx.fillRect(x, y, 1, 1);
    }
  });
}

export type PlayerPaint = {
  shirt: string;
  hat: string;
  hair?: string;
  pants?: string;
  shoes?: string;
  hatIndex?: number;
  checkingBag?: boolean;
};

const PLAYER_FRAMES: readonly PlayerFrame[] = ["idle", "stepA", "stepB", "hold", "windup", "release"];

function isPlayerFrame(value: unknown): value is PlayerFrame {
  return typeof value === "string" && (PLAYER_FRAMES as readonly string[]).includes(value);
}

export function paintPlayer(
  ctx: CanvasRenderingContext2D,
  pose: Pose,
  shirtOrPaint: string | PlayerPaint,
  hatOrFrame: string | PlayerFrame = "idle",
  frame: PlayerFrame = "idle",
) {
  const paint =
    typeof shirtOrPaint === "object"
      ? {
          shirt: shirtOrPaint.shirt,
          hat: shirtOrPaint.hat,
          hair: shirtOrPaint.hair ?? DEFAULT_HAIR,
          pants: shirtOrPaint.pants ?? PLAYER_COLORS.n,
          shoes: shirtOrPaint.shoes ?? PLAYER_COLORS.b,
        }
      : {
          shirt: shirtOrPaint,
          hat: isPlayerFrame(hatOrFrame) ? DEFAULT_HAT : hatOrFrame,
          hair: DEFAULT_HAIR,
          pants: PLAYER_COLORS.n,
          shoes: PLAYER_COLORS.b,
        };
  const resolvedFrame: PlayerFrame =
    typeof shirtOrPaint === "object"
      ? isPlayerFrame(hatOrFrame)
        ? hatOrFrame
        : "idle"
      : isPlayerFrame(hatOrFrame)
        ? hatOrFrame
        : frame;

  const checking = typeof shirtOrPaint === "object" && shirtOrPaint.checkingBag;
  const rows = checking ? CHECK_BAG : playerRows(pose, resolvedFrame);
  paintSprite(ctx, rows, {
    h: paint.hat,
    a: paint.hair,
    t: paint.shirt,
    n: paint.pants,
    b: paint.shoes,
    o: PLAYER_COLORS.o,
    s: PLAYER_COLORS.s,
    e: PLAYER_COLORS.e,
    d: PLAYER_COLORS.d,
  });
  if (typeof shirtOrPaint !== "object" || shirtOrPaint.hatIndex === undefined) return;
  const hat = shirtOrPaint.hatIndex;
  const cy = checking ? 1 : 0;
  const cx = checking ? 10 : pose !== "side" ? 8 : resolvedFrame === "windup" ? 6 : resolvedFrame === "release" ? 8 : 7;
  if (hat === HAT_GOLD) {
    ctx.fillStyle = "#ffed92";
    ctx.fillRect(cx - 1, cy, 3, 2);
    ctx.fillStyle = "#cc701b";
    ctx.fillRect(cx - 5, cy + 3, 10, 1);
    ctx.fillStyle = "#ffe995";
    ctx.fillRect(cx - 4, cy + 2, 8, 1);
  } else if (hat === HAT_SUN) {
    ctx.fillStyle = "#142842";
    ctx.fillRect(cx - 5, cy + 2, 10, 1);
    ctx.fillStyle = "#176469";
    ctx.fillRect(cx - 6, cy + 3, 12, 1);
    ctx.fillStyle = "#ffd73e";
    ctx.fillRect(cx + 2, cy + 2, 2, 1);
  } else if (hat !== HAT_NONE) {
    ctx.fillStyle = "#fff1bd";
    ctx.fillRect(cx + (pose === "side" ? 2 : -1), cy + 1, 2, 2);
    if (pose === "side") {
      ctx.fillStyle = paint.hat;
      ctx.fillRect(cx + 3, cy + 3, 3, 1);
    }
  }
  if (pose === "back") {
    ctx.fillStyle = paint.hair;
    ctx.fillRect(4, 4, 8, 3);
  } else if (!checking) {
    ctx.fillStyle = "#ef8860";
    ctx.fillRect(cx - 2, 6, 2, 1);
    if (pose === "front") ctx.fillRect(10, 6, 2, 1);
    ctx.fillStyle = "#ffda6d";
    ctx.fillRect(cx + 1, 8, 1, 1);
  }
}

export function paintDisc(
  ctx: CanvasRenderingContext2D,
  view: DiscView = REST_DISC_VIEW,
  mold: DiscMoldId = "fairway",
) {
  paintSprite(ctx, discRows(view, mold), discColorsFor(mold));
}

export {
  paintBasket,
  paintGrass,
  paintShadow,
  paintTree,
  BASKET_H,
  BASKET_W,
  SHADOW_H,
  SHADOW_W,
  TREE_H,
  TREE_W,
} from "@/game/phaser/worldArt";
