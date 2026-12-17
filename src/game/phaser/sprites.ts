// PixDisc overworld sprites — Gen-3 GBA / FireRed-readable silhouettes.
// Original character (not Nintendo IP). Keys `t` (shirt) and `h` (hat) stay palette-swappable.

const FRONT = [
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
];

const BACK = [
  "................",
  "....hhhhhhhh....",
  "...hhhhhhhhhh...",
  "...hhhhhhhhhh...",
  "..ooossssssooo..",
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
];

const SIDE = [
  "................",
  ".....hhhhhhh....",
  "....hhhhhhhh....",
  "....hhhoooo.....",
  "...oossssso.....",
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
];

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

export type Pose = "front" | "back" | "side";

const POSES: Record<Pose, string[]> = {
  front: FRONT,
  back: BACK,
  side: SIDE,
};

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

export function paintPlayer(
  ctx: CanvasRenderingContext2D,
  pose: Pose,
  shirt: string,
  hat: string,
) {
  paintSprite(ctx, POSES[pose], {
    h: hat,
    o: "#1c140f",
    s: "#f0c29a",
    e: "#1c140f",
    t: shirt,
    n: "#24345f",
    b: "#3a271c",
  });
}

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
