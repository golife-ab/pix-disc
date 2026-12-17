import { flightLabelForShop, type ShopItem } from "@/content/shop";
import type { ShopShelf } from "@/content/shop-floor";
import { paintText, textWidth } from "@/game/phaser/font";
import { type HudButton } from "@/game/phaser/hudButtons";
import {
  UI,
  VIEW_H,
  VIEW_W,
  drawCursor,
  drawWindow,
  hexColor,
  type PixelGfx,
} from "@/game/phaser/pixelUi";
import { WORLD } from "@/game/phaser/worldArt";
import { buyReason, type ShopWallet } from "@/game/sim/shop";

const SHOP_FLOOR_A = hexColor(WORLD.woodShade);
const SHOP_FLOOR_B = hexColor(WORLD.wood);
const SHOP_WALL = hexColor(WORLD.wall);
const SHOP_WALL_SHADE = hexColor(WORLD.wallShade);
const SHOP_WALL_EDGE = hexColor(WORLD.wallEdge);
const SHOP_PATH = hexColor(WORLD.path);
const SHOP_PATH_EDGE = hexColor(WORLD.pathEdge);
const SHOP_ROOF = hexColor(WORLD.roof);
const SHOP_MAT = hexColor(WORLD.awningB);

/** Fit shelf plate text to pixel width; ellipsis only when needed (no hard slice(0,7)). */
export function fitShelfLabel(label: string, maxWidthPx: number, scale = 1): string {
  const raw = label.trim();
  if (!raw) return "";
  if (textWidth(raw, scale) <= maxWidthPx) return raw;
  const dot = ".";
  const budget = maxWidthPx - textWidth(dot, scale);
  if (budget <= 0) return dot;
  let out = "";
  for (const ch of raw) {
    if (textWidth(out + ch, scale) > budget) break;
    out += ch;
  }
  return out ? `${out}${dot}` : dot;
}

export type ShopLaunch = {
  roomCode: string | null;
  returnTo: "lobby" | "practice" | "clubhouse";
};

export function shopActionButtons(input: {
  atShelf: boolean;
  inspecting: boolean;
  canBuy: boolean;
}): HudButton[] {
  const y = VIEW_H - 20;
  return [
    {
      id: "shop:space",
      x: 4,
      y,
      w: 140,
      h: 16,
      label: input.inspecting ? (input.canBuy ? "KÖP" : "LÅST") : input.atShelf ? "TITTA" : "GÅ",
      shortcut: "SPACE",
      enabled: input.inspecting ? input.canBuy : input.atShelf,
    },
    {
      id: "shop:leave",
      x: 148,
      y,
      w: 120,
      h: 16,
      label: "LÄMNA",
      shortcut: "K",
      enabled: true,
    },
    {
      id: "shop:esc",
      x: 272,
      y,
      w: 236,
      h: 16,
      label: input.inspecting ? "STÄNG HYLLA" : "TILLBAKA",
      shortcut: "ESC",
      enabled: true,
    },
  ];
}

export function drawShopChrome(
  g: PixelGfx,
  wallet: ShopWallet,
  message: string | null,
  online: boolean,
) {
  drawWindow(g, 8, 8, 200, 36);
  paintText(g, "BUTIK", 16, 14, UI.rust, 1);
  const klirr = `${wallet.klirr} KLIRR`;
  paintText(g, klirr, 16, 26, UI.ink, 1);
  const bag = `${wallet.bagSlots} PLATS`;
  paintText(g, bag, 120, 26, UI.navy, 1);

  const net = online ? "ONLINE" : "BARA DENNA FLIK";
  paintText(g, net, VIEW_W - 8 - textWidth(net), 12, online ? UI.gold : UI.cream, 1);
  if (message) {
    paintText(g, message, Math.round((VIEW_W - textWidth(message)) / 2), 48, UI.rust, 1);
  }
}

export function drawShelfInspect(
  g: PixelGfx,
  item: ShopItem,
  wallet: ShopWallet,
  remaining?: number | null,
) {
  const status = buyReason(wallet, item, remaining);
  drawWindow(g, 120, 88, 272, 110);
  paintText(g, item.name, 136, 98, UI.rust, 1);
  paintText(g, item.blurb, 136, 112, UI.ink, 1);
  const flight = flightLabelForShop(item);
  if (flight) paintText(g, `FLYKT  ${flight}`, 136, 126, UI.navy, 1);
  paintText(g, `PRIS  ${item.price} KLIRR`, 136, 140, UI.ink, 1);
  const kvar =
    remaining === undefined || remaining === null ? null : `KVAR  ${remaining}`;
  if (kvar) paintText(g, kvar, 240, 140, UI.navy, 1);
  paintText(g, status, 136, 154, status === "KÖP" ? UI.gold : UI.muted, 1);
  paintText(g, "SPACE KÖP   ESC STÄNG", 136, 176, UI.muted, 1);
}

export function drawShelfHint(g: PixelGfx, label: string, x: number, y: number) {
  const tw = textWidth(label);
  const lx = x - Math.floor(tw / 2);
  const ly = y - 6;
  g.fillStyle(UI.ink, 1);
  g.fillRect(lx - 4, ly - 2, tw + 8, 11);
  drawCursor(g, lx - 14, ly);
  paintText(g, label, lx, ly, UI.cream, 1);
}

function paintShopCrate(g: PixelGfx, x: number, y: number) {
  g.fillStyle(SHOP_WALL_EDGE, 1);
  g.fillRect(x, y, 20, 16);
  g.fillStyle(SHOP_FLOOR_B, 1);
  g.fillRect(x + 1, y + 1, 18, 14);
  g.fillStyle(SHOP_PATH_EDGE, 1);
  g.fillRect(x + 1, y + 7, 18, 1);
  g.fillStyle(SHOP_FLOOR_A, 1);
  g.fillRect(x + 3, y + 3, 4, 3);
}

/** Walkable butik: FireRed wood floor, plaster wall, aisle, counter, crates. */
export function paintShopRoom(g: PixelGfx, w: number, h: number) {
  g.fillStyle(SHOP_FLOOR_A, 1);
  g.fillRect(0, 0, w, h);
  g.fillStyle(SHOP_FLOOR_B, 1);
  for (let y = 88; y < h; y += 16) {
    for (let x = 0; x < w; x += 16) {
      if (((x + y) / 16) % 2 === 0) g.fillRect(x, y, 16, 16);
    }
  }
  // Center aisle toward shelves
  g.fillStyle(SHOP_PATH_EDGE, 1);
  g.fillRect(232, 120, 48, h - 120);
  g.fillStyle(SHOP_PATH, 1);
  g.fillRect(234, 122, 44, h - 122);

  // Shelf runner rugs (one under each catalog bay)
  for (const sx of [40, 114, 188, 262, 336, 410]) {
    g.fillStyle(SHOP_PATH_EDGE, 1);
    g.fillRect(sx + 4, 114, 56, 6);
    g.fillStyle(hexColor(WORLD.awningA), 1);
    g.fillRect(sx + 6, 115, 52, 4);
  }

  // Door mat + exit door at spawn
  g.fillStyle(SHOP_MAT, 1);
  g.fillRect(236, 248, 40, 12);
  g.fillStyle(SHOP_WALL_EDGE, 1);
  g.fillRect(236, 248, 40, 1);
  g.fillStyle(hexColor(WORLD.door), 1);
  g.fillRect(244, 268, 24, 14);
  g.fillStyle(hexColor(WORLD.roofEdge), 1);
  g.fillRect(244, 268, 24, 2);
  g.fillStyle(UI.gold, 1);
  g.fillRect(262, 276, 2, 2);

  // Back wall + shelf ledge
  g.fillStyle(SHOP_WALL_SHADE, 1);
  g.fillRect(0, 0, w, 88);
  g.fillStyle(SHOP_WALL, 1);
  g.fillRect(0, 0, w, 80);
  g.fillStyle(SHOP_ROOF, 1);
  g.fillRect(0, 0, w, 10);
  g.fillStyle(SHOP_WALL_EDGE, 1);
  g.fillRect(0, 80, w, 8);
  // Windows
  for (const wx of [48, 200, 352, 440]) {
    g.fillStyle(hexColor(WORLD.window), 1);
    g.fillRect(wx, 28, 28, 20);
    g.fillStyle(hexColor(WORLD.roofHi), 1);
    g.fillRect(wx + 2, 30, 10, 6);
  }

  // Service counter (left flank — clear of aisle walk)
  g.fillStyle(UI.ink, 1);
  g.fillRect(8, 140, 60, 30);
  g.fillStyle(SHOP_FLOOR_A, 1);
  g.fillRect(9, 141, 58, 28);
  g.fillStyle(SHOP_FLOOR_B, 1);
  g.fillRect(10, 142, 56, 10);
  g.fillStyle(SHOP_WALL_EDGE, 1);
  g.fillRect(10, 152, 56, 1);
  // Clerk silhouette behind the desk
  g.fillStyle(UI.navy, 1);
  g.fillRect(30, 126, 12, 16);
  g.fillStyle(UI.cream, 1);
  g.fillRect(32, 120, 8, 8);
  g.fillStyle(UI.gold, 1);
  g.fillRect(34, 122, 4, 2);

  // Side crates / stock piles
  paintShopCrate(g, 460, 156);
  paintShopCrate(g, 478, 178);
  paintShopCrate(g, 12, 200);
  paintShopCrate(g, 34, 214);
}

export function paintShopShelf(g: PixelGfx, shelf: ShopShelf) {
  // Soft drop shadow under shelf
  g.fillStyle(UI.shadow, 1);
  g.fillRect(shelf.x + 2, shelf.y + shelf.h, shelf.w - 2, 3);
  g.fillStyle(UI.ink, 1);
  g.fillRect(shelf.x, shelf.y, shelf.w, shelf.h);
  g.fillStyle(SHOP_FLOOR_A, 1);
  g.fillRect(shelf.x + 1, shelf.y + 1, shelf.w - 2, shelf.h - 2);
  g.fillStyle(SHOP_FLOOR_B, 1);
  g.fillRect(shelf.x + 2, shelf.y + 2, shelf.w - 4, shelf.h - 4);
  // Tag plate
  g.fillStyle(UI.cream, 1);
  g.fillRect(shelf.x + 4, shelf.y + shelf.h - 14, shelf.w - 8, 10);
  g.fillStyle(UI.sky, 1);
  g.fillRect(shelf.x + 4, shelf.y + shelf.h - 14, shelf.w - 8, 1);
  // Display goods
  g.fillStyle(UI.gold, 1);
  g.fillRect(shelf.x + 10, shelf.y + 10, 12, 8);
  g.fillRect(shelf.x + shelf.w - 22, shelf.y + 10, 12, 8);
  g.fillStyle(hexColor(WORLD.roofHi), 1);
  g.fillRect(shelf.x + 12, shelf.y + 12, 4, 2);
  g.fillRect(shelf.x + shelf.w - 20, shelf.y + 12, 4, 2);
}
