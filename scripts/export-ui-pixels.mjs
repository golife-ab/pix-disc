import { deflateSync } from "node:zlib";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const INK = 0x1a1420;
const NAVY = 0x243878;
const SKY = 0x7aa0e8;
const CREAM = 0xf7eed4;
const PAPER = 0xfff8ec;
const GOLD = 0xd49a18;
const RUST = 0xc43028;

const root = dirname(fileURLToPath(import.meta.url));
const outDir = join(root, "..", "public", "ui");

function crc32(buf) {
  let c = ~0;
  for (const b of buf) {
    c ^= b;
    for (let i = 0; i < 8; i += 1) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
  }
  return ~c >>> 0;
}

function chunk(type, data) {
  const t = Buffer.from(type);
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const payload = Buffer.concat([t, data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(payload));
  return Buffer.concat([len, payload, crc]);
}

function writePng(path, w, h, rgba) {
  const stride = w * 4 + 1;
  const raw = Buffer.alloc(stride * h);
  for (let y = 0; y < h; y += 1) {
    raw[y * stride] = 0;
    rgba.copy(raw, y * stride + 1, y * w * 4, (y + 1) * w * 4);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  const png = Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw)),
    chunk("IEND", Buffer.alloc(0)),
  ]);
  writeFileSync(path, png);
}

function rgbaBuffer(pixels, w, h) {
  const buf = Buffer.alloc(w * h * 4);
  for (let i = 0; i < pixels.length; i += 1) {
    const px = pixels[i] ?? 0;
    const o = i * 4;
    if (px === 0) continue;
    buf[o] = (px >> 16) & 0xff;
    buf[o + 1] = (px >> 8) & 0xff;
    buf[o + 2] = px & 0xff;
    buf[o + 3] = 0xff;
  }
  return buf;
}

function windowSlice() {
  const size = 16;
  const pixels = new Array(size * size).fill(CREAM);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const edge = Math.min(x, y, size - 1 - x, size - 1 - y);
      const i = y * size + x;
      if (edge === 0) pixels[i] = INK;
      else if (edge === 1) pixels[i] = NAVY;
      else if (edge === 2) pixels[i] = SKY;
    }
  }
  return { w: size, h: size, pixels };
}

function cursor() {
  const size = 8;
  const pixels = new Array(size * size).fill(0);
  const on = (x, y) => {
    pixels[y * size + x] = RUST;
  };
  for (let y = 1; y <= 5; y += 1) on(0, y);
  for (let y = 2; y <= 4; y += 1) {
    on(1, y);
    on(2, y);
  }
  on(3, 3);
  on(4, 3);
  return { w: size, h: size, pixels };
}

function miniDisc(fill) {
  const size = 8;
  const pixels = new Array(size * size).fill(0);
  const ink = [
    [2, 0], [3, 0], [4, 0], [5, 0],
    [1, 1], [6, 1],
    [0, 2], [7, 2],
    [0, 3], [7, 3],
    [0, 4], [7, 4],
    [0, 5], [7, 5],
    [1, 6], [6, 6],
    [2, 7], [3, 7], [4, 7], [5, 7],
  ];
  for (const [x, y] of ink) pixels[y * size + x] = INK;
  for (let y = 1; y <= 6; y += 1) {
    for (let x = 1; x <= 6; x += 1) {
      if (pixels[y * size + x] === INK) continue;
      if ((x === 1 || x === 6) && (y === 1 || y === 6)) continue;
      pixels[y * size + x] = fill;
    }
  }
  pixels[2 * size + 3] = PAPER;
  pixels[2 * size + 4] = PAPER;
  return { w: size, h: size, pixels };
}

mkdirSync(outDir, { recursive: true });
const assets = {
  "window-9slice.png": windowSlice(),
  "cursor.png": cursor(),
  "disc-putter.png": miniDisc(PAPER),
  "disc-mid.png": miniDisc(GOLD),
  "disc-fairway.png": miniDisc(RUST),
};

for (const [name, asset] of Object.entries(assets)) {
  writePng(join(outDir, name), asset.w, asset.h, rgbaBuffer(asset.pixels, asset.w, asset.h));
}

const readme = `# PixDisc UI pixels

Crisp FireRed/GBA-adjacent chrome. Integer pixels, no blur.

| File | Use |
| --- | --- |
| window-9slice.png | 16×16, 3 px ink/navy/sky border, cream fill |
| cursor.png | 8×8 rust menu triangle |
| disc-*.png | 8×8 bag chips |

Runtime HUD is drawn with the same palette in \`src/game/phaser/pixelUi.ts\` (integer \`fillRect\`).
Regenerate: \`node scripts/export-ui-pixels.mjs\`

Blender 5.2.1 is on the mini; Sculta (https://github.com/wrong-nebula/sculta) is the 3D sculpt tool if needed. This pass is 2D UI chrome, so neither was used to author these sheets.
`;
writeFileSync(join(outDir, "README.md"), readme);
console.log(`exported ${Object.keys(assets).length} pngs → ${outDir}`);
