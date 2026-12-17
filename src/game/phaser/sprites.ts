// PixDisc overworld sprites — Gen-3 GBA / FireRed-readable silhouettes.
// Original character (not Nintendo IP).
// Palette keys: `h` hat, `a` hair, `t` shirt, `n` pants, `b` shoes.
// `d` is a baked disc blob on hold / windup frames only.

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
  const paint: Required<PlayerPaint> =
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

  paintSprite(ctx, playerRows(pose, resolvedFrame), {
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
}

const BASKET = [
  "................",
  "......oooo......",
  "....oooooooo....",
  "...oo......oo...",
  "...oo......oo...",
  "....oo....oo....",
  ".....oooooo.....",
  ".......bb.......",
  ".......bb.......",
  "......oooo......",
  ".....orrroo.....",
  "....orrrrroo....",
  "...or.rr.rro....",
  "...orrrrrrro....",
  "....orrrrro.....",
  ".....oooooo.....",
  ".......bb.......",
  ".......bb.......",
  ".......bb.......",
  "......bbbb......",
  ".....bbbbbb.....",
  "................",
  "................",
  "................",
];

const DISC = [
  "..oooo..",
  ".oorrro.",
  "oorrorro",
  "orrororo",
  "orrororo",
  "oorrorro",
  ".oorrro.",
  "..oooo..",
];

const SHADOW = ["..oooo..", ".oooooo.", ".oooooo.", "..oooo.."];

const TREE = [
  "......gggg......",
  "....ggglglgg....",
  "...gglggggglg...",
  "..ggggglgggggg..",
  ".gglggggggglggg.",
  ".ggggglgggggggg.",
  "gggggggggglggggg",
  "gglgggggggggglgg",
  ".ggggglggglgggg.",
  ".gglggggggggggg.",
  "..ggggggglgggg..",
  "...ggglgggggg...",
  "....gggggggg....",
  "......otto......",
  "......otto......",
  ".....oottoo.....",
];

export function paintBasket(ctx: CanvasRenderingContext2D) {
  paintSprite(ctx, BASKET, {
    o: "#e6e6d8",
    b: "#6b4428",
    r: "#c43737",
  });
}

export function paintDisc(ctx: CanvasRenderingContext2D) {
  paintSprite(ctx, DISC, {
    o: "#f4f1e4",
    r: "#d64545",
  });
}

export function paintShadow(ctx: CanvasRenderingContext2D) {
  paintSprite(ctx, SHADOW, {
    o: "#0c2414",
  });
}

export function paintTree(ctx: CanvasRenderingContext2D) {
  paintSprite(ctx, TREE, {
    g: "#2c6b33",
    l: "#3f8a44",
    t: "#6b4428",
    o: "#1c140f",
  });
}

export function paintGrass(ctx: CanvasRenderingContext2D, width: number, height: number) {
  ctx.fillStyle = "#2f8a3c";
  ctx.fillRect(0, 0, width, height);
  const tile = document.createElement("canvas");
  tile.width = 16;
  tile.height = 16;
  const tileCtx = tile.getContext("2d");
  if (!tileCtx) return;
  for (let variant = 0; variant < 4; variant += 1) {
    tileCtx.fillStyle = "#2f8a3c";
    tileCtx.fillRect(0, 0, 16, 16);
    tileCtx.fillStyle = variant % 2 === 0 ? "#27783a" : "#389643";
    tileCtx.fillRect((variant * 3) % 14, 4, 2, 1);
    tileCtx.fillRect(11, (variant * 5) % 13, 1, 2);
    tileCtx.fillStyle = "#8fbc4a";
    tileCtx.fillRect((variant * 7) % 14, 12, 1, 1);
    for (let y = 0; y < height; y += 16) {
      for (let x = 0; x < width; x += 16) {
        if (((x / 16 + y / 16) & 3) !== variant) continue;
        ctx.drawImage(tile, x, y);
      }
    }
  }
}
