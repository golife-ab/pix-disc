import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

const bg = [15, 56, 15, 255];
const disc = [244, 241, 228, 255];
const band = [198, 68, 68, 255];

const art = [
  "................",
  "................",
  ".....oooooo.....",
  "...oo......oo...",
  "..o..........o..",
  ".o....rrrr....o.",
  ".o...rrrrrr...o.",
  "o....rrrrrr....o",
  "o....rrrrrr....o",
  ".o...rrrrrr...o.",
  ".o....rrrr....o.",
  "..o..........o..",
  "...oo......oo...",
  ".....oooooo.....",
  "................",
  "................",
];

function pixel(ch) {
  if (ch === "o") return disc;
  if (ch === "r") return band;
  return bg;
}

function image(size) {
  const scale = size / art.length;
  const rgba = Buffer.alloc(size * size * 4);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const color = pixel(art[Math.floor(y / scale)][Math.floor(x / scale)]);
      const i = (y * size + x) * 4;
      rgba[i] = color[0];
      rgba[i + 1] = color[1];
      rgba[i + 2] = color[2];
      rgba[i + 3] = color[3];
    }
  }
  return png(size, size, rgba);
}

function chunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length, 0);
  const body = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(zlib.crc32(body), 0);
  return Buffer.concat([length, body, crc]);
}

function png(width, height, rgba) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y += 1) {
    raw[y * (width * 4 + 1)] = 0;
    rgba.copy(raw, y * (width * 4 + 1) + 1, y * width * 4, (y + 1) * width * 4);
  }
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", ihdr),
    chunk("IDAT", zlib.deflateSync(raw)),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

const dir = path.resolve("public/icons");
fs.mkdirSync(dir, { recursive: true });
fs.writeFileSync(path.join(dir, "icon-192.png"), image(192));
fs.writeFileSync(path.join(dir, "icon-512.png"), image(512));
