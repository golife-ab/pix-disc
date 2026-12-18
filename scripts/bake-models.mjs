// Orthographic sprite baker for Sculta's flat, Y-up GLB scene exports.
// Only the tiny indexed sprite sheets are bundled with the game.
import { readFileSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";

const models = {
  "disc-rack": [54, 21],
  bag: [22, 20],
  "tour-bag": [26, 20],
  "gold-hat": [24, 19],
  "sun-hat": [28, 19],
  counter: [60, 30],
  crate: [22, 18],
  bulletin: [120, 40],
  "shop-door": [40, 56],
  trophy: [24, 28],
  plant: [26, 36],
  clubhouse: [46, 34, 18],
  cabin: [34, 30, 16],
  shed: [28, 22, 18],
  oak: [16, 24, 12, 0x163820],
  spruce: [16, 24, 10, 0x163820],
  birch: [16, 24, 10, 0x163820],
  target: [16, 24, 8],
  pennant: [16, 32],
  reeds: [14, 14, 12, 0x26583a],
  satchel: [20, 20],
  flyer: [42, 18, 15],
  player: [34, 52, 4],
};

// Sculta can instance parts with the same shape using a glTF quaternion.
function transform(node, coords) {
  const scale = node.scale ?? [1, 1, 1],
    offset = node.translation ?? [0, 0, 0];
  const [a, b, c, d] = node.rotation ?? [0, 0, 0, 1];
  const result = new Float64Array(coords.length);
  for (let i = 0; i < coords.length; i += 3) {
    const x = coords[i] * scale[0],
      y = coords[i + 1] * scale[1],
      z = coords[i + 2] * scale[2];
    const u = 2 * (b * z - c * y),
      v = 2 * (c * x - a * z),
      w = 2 * (a * y - b * x);
    result[i] = x + d * u + b * w - c * v + offset[0];
    result[i + 1] = y + d * v + c * u - a * w + offset[1];
    result[i + 2] = z + d * w + a * v - b * u + offset[2];
  }
  return result;
}

function readMesh(path) {
  const file = readFileSync(path);
  const end = 20 + file.readUInt32LE(12);
  const gltf = JSON.parse(file.toString("utf8", 20, end));
  function data(index) {
    const a = gltf.accessors[index];
    const v = gltf.bufferViews[a.bufferView];
    const Type = { 5126: Float32Array, 5123: Uint16Array, 5125: Uint32Array }[a.componentType];
    if (!Type || v.byteStride) throw Error("Unsupported accessor in " + path);
    return new Type(
      file.buffer,
      file.byteOffset + end + 8 + (v.byteOffset ?? 0) + (a.byteOffset ?? 0),
      a.count * (a.type === "VEC3" ? 3 : 1),
    );
  }
  return gltf.nodes.flatMap((node) => {
    if (node.matrix || node.children) throw Error("Bake transforms before export: " + path);
    return gltf.meshes[node.mesh].primitives.map((p) => {
      const m = gltf.materials[p.material];
      const rgb = m.pbrMetallicRoughness.baseColorFactor
        .slice(0, 3)
        .map((c) => Math.round(255 * (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055)));
      return {
        positions: transform(node, data(p.attributes.POSITION)),
        indices: data(p.indices),
        name: m.name,
        rgb,
      };
    });
  });
}

function bake(meshes, width, height, elevation = 12, outline = 0x202035) {
  const pitch = (elevation * Math.PI) / 180;
  const c = Math.cos(pitch),
    s = Math.sin(pitch);
  let left = Infinity,
    top = Infinity,
    right = -Infinity,
    bottom = -Infinity;
  for (const mesh of meshes) {
    const p = mesh.positions;
    mesh.vertices = [];
    for (let i = 0; i < p.length; i += 3) {
      const x = p[i],
        y = -p[i + 1] * c + p[i + 2] * s,
        z = p[i + 1] * s + p[i + 2] * c;
      left = Math.min(left, x);
      right = Math.max(right, x);
      top = Math.min(top, y);
      bottom = Math.max(bottom, y);
      mesh.vertices.push([x, y, z]);
    }
  }
  const scale = Math.min((width - 2) / (right - left), (height - 2) / (bottom - top));
  const depth = new Float64Array(width * height).fill(-Infinity);
  const pixels = Array(width * height).fill(".");
  const colors = [outline],
    materials = ["outline"];
  for (const mesh of meshes) {
    const points = mesh.vertices.map(([x, y, z]) => [
      (x - (left + right) / 2) * scale + width / 2,
      (y - (top + bottom) / 2) * scale + height / 2,
      z * scale,
    ]);
    const ids = mesh.indices;
    for (let i = 0; i < ids.length; i += 3) {
      const [ax, ay, az] = points[ids[i]],
        [bx, by, bz] = points[ids[i + 1]],
        [cx, cy, cz] = points[ids[i + 2]];
      const ux = bx - ax,
        uy = by - ay,
        uz = bz - az,
        vx = cx - ax,
        vy = cy - ay,
        vz = cz - az;
      const det = ux * vy - uy * vx;
      if (Math.abs(det) < 1e-8) continue;
      // Four discrete bands of light. Keep forward faces at their authored colour.
      const nx = (uy * vz - uz * vy) / det,
        ny = (uz * vx - ux * vz) / det;
      const light = (0.65 - nx * 0.45 - ny * 0.65) / Math.hypot(nx, ny, 1);
      const shade = light > 0.91 ? 1.16 : light > 0.45 ? 1 : light > 0 ? 0.8 : 0.61;
      const color = mesh.rgb.reduce(
        (n, channel) => 256 * n + Math.min(255, Math.round(channel * shade)),
        0,
      );
      let index = colors.findIndex((value, k) => value === color && materials[k] === mesh.name);
      if (index < 0) {
        index = colors.length;
        colors.push(color);
        materials.push(mesh.name);
      }
      for (let y = Math.floor(Math.min(ay, by, cy)); y < Math.max(ay, by, cy); y++) {
        for (let x = Math.floor(Math.min(ax, bx, cx)); x < Math.max(ax, bx, cx); x++) {
          const u = ((x + 0.5 - ax) * vy - (y + 0.5 - ay) * vx) / det;
          const v = ((y + 0.5 - ay) * ux - (x + 0.5 - ax) * uy) / det;
          if (u < -1e-7 || v < -1e-7 || u + v > 1.0000001) continue;
          const k = y * width + x;
          const z = az + u * uz + v * vz;
          if (z <= depth[k]) continue;
          depth[k] = z;
          pixels[k] = String.fromCharCode(65 + index);
        }
      }
    }
  }
  const rows = [];
  for (let y = 0; y < height; y++) {
    let row = "";
    for (let x = 0; x < width; x++) {
      const k = y * width + x;
      const edge = [k - 1, k + 1, k - width, k + width].some((i) => depth[i] > -Infinity);
      row += pixels[k] === "." && edge ? "A" : pixels[k];
    }
    rows.push(row);
  }
  if (!pixels.some((p) => p !== ".")) throw Error("Empty projection");
  return { colors, materials, rows };
}

const sheet = {};
for (const [id, settings] of Object.entries(models)) {
  const path = "assets/sculta/" + id;
  if (!process.argv.includes("--glb-only")) {
    execFileSync("sculta", [
      "eval",
      "--strict",
      "--scene",
      "--unit",
      "mm",
      "--out",
      path + ".glb",
      path + ".sculta",
    ]);
  }
  sheet[id] = bake(readMesh(path + ".glb"), ...settings);
}
for (const [id, model, ...settings] of [
  ["lodge", "clubhouse", 88, 66, 18],
  ["boathouse", "cabin", 62, 54, 16],
  ["champion", "trophy", 58, 68],
  ["fir", "spruce", 34, 54, 10, 0x163820],
  ["maple", "oak", 40, 58, 12, 0x163820],
  ["driver", "flyer", 28, 22, 38],
  ["groundStarter", "satchel", 12, 12],
  ["groundRound", "bag", 13, 12],
  ["groundTour", "tour-bag", 14, 12],
  ["tote", "satchel", 6, 6],
  ["sling", "bag", 7, 7],
  ["pack", "tour-bag", 8, 8],
]) {
  sheet[id] = bake(readMesh("assets/sculta/" + model + ".glb"), ...settings);
}
// Same camera and framing when trying on a shop hat or choosing no cap.
const bare = readMesh("assets/sculta/player.glb");
for (const part of bare) {
  if (["hat", "cream", "logo"].includes(part.name)) part.indices = [];
}
sheet.bare = bake(bare, ...models.player);
writeFileSync("src/game/phaser/modelSprites.json", JSON.stringify(sheet, null, 2) + "\n");
