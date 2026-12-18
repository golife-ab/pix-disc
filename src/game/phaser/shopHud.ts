import { flightLabelForShop, type ShopItem, type ShopItemId } from "@/content/shop";
import { shelfLabelMaxWidth, type ShopShelf } from "@/content/shop-floor";
import { discColorsFor } from "@/game/phaser/discView";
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
import { paintInterior, paintRunner } from "@/game/phaser/interiorArt";
import { paintModel } from "@/game/phaser/models";
import { WORLD } from "@/game/phaser/worldArt";
import { buyReason, type ShopWallet } from "@/game/sim/shop";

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
  drawWindow(g, 8, 8, 200, 32);
  paintText(g, "BUTIK", 16, 13, UI.rust);
  paintText(g, `${wallet.klirr} KLIRR`, 16, 25, UI.ink);
  paintText(g, `${wallet.bagSlots} PLATS`, 120, 25, UI.navy);
  const net = online ? "ONLINE" : "BARA DENNA FLIK";
  drawWindow(g, VIEW_W - 112, 8, 104, 20);
  paintText(g, net, VIEW_W - 60 - textWidth(net) / 2, 14, UI.navy);
  const tip = message ?? "PILAR GÅ  SPACE TITTA";
  drawWindow(g, 212, 8, 184, 20);
  paintText(g, tip, 304 - textWidth(tip) / 2, 14, message ? UI.rust : UI.navy);
}

export function drawShelfInspect(
  g: PixelGfx,
  item: ShopItem,
  wallet: ShopWallet,
  remaining?: number | null,
) {
  const status = buyReason(wallet, item, remaining);
  drawWindow(g, 120, 88, 272, 110);
  paintGoods(g, item.id, 348, 97);
  paintText(g, item.name, 136, 98, UI.rust, 1);
  paintText(g, item.blurb, 136, 112, UI.ink, 1);
  const flight = flightLabelForShop(item);
  if (flight) paintText(g, `FLYKT  ${flight}`, 136, 126, UI.navy, 1);
  paintText(g, `PRIS  ${item.price} KLIRR`, 136, 140, UI.ink, 1);
  const kvar =
    remaining === undefined || remaining === null ? null : `KVAR  ${remaining}`;
  if (kvar) paintText(g, kvar, 240, 140, UI.navy, 1);
  if (item.kind === "cosmetic") {
    paintText(g, status === "ÄGD" ? "ÄGD - BYT I KLÄDER" : status === "KÖP" ? "SÄTTS PÅ VID KÖP" : status, 136, 154, UI.rust);
  } else if (status !== "KÖP") paintText(g, status, 136, 154, UI.rust);
  const hint = status === "KÖP" ? "SPACE KÖP   ESC STÄNG" : "ESC STÄNG";
  paintText(g, hint, 136, 176, UI.navy);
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

export function paintShopRoom(g: PixelGfx, w: number, h: number) {
  paintInterior(g, w, h, [28, 104, 176, 300, 374, 448]);
  paintRunner(g, 118, h, 0x346878);

  g.fillStyle(UI.shadow, 0.28);
  g.fillRect(10, 168, 60, 5);
  // Clerk, partly hidden by the till.
  g.fillStyle(UI.ink, 1);
  g.fillRect(32, 122, 13, 19);
  g.fillRect(30, 133, 17, 8);
  g.fillStyle(UI.navy, 1);
  g.fillRect(31, 134, 15, 9);
  g.fillStyle(UI.cream, 1);
  g.fillRect(36, 134, 5, 2);
  g.fillStyle(UI.gold, 1);
  g.fillRect(41, 136, 3, 2);
  g.fillStyle(0xf6c289, 1);
  g.fillRect(34, 124, 9, 9);
  g.fillRect(32, 138, 3, 4);
  g.fillRect(42, 138, 3, 4);
  g.fillStyle(UI.ink, 1);
  g.fillRect(36, 128, 1, 2);
  g.fillRect(40, 128, 1, 2);
  g.fillRect(37, 131, 3, 1);
  g.fillRect(30, 125, 17, 3);
  g.fillRect(33, 120, 11, 5);
  g.fillStyle(UI.rust, 1);
  g.fillRect(34, 121, 9, 5);
  g.fillRect(31, 125, 15, 2);
  g.fillStyle(UI.cream, 1);
  g.fillRect(37, 122, 3, 2);
  paintModel(g, "counter", 8, 140);
  for (const [x, y] of [[455, 156], [477, 160], [466, 144], [12, 208], [34, 212]] as const) {
    g.fillStyle(UI.shadow, 0.25);
    g.fillRect(x + 2, y + 16, 20, 4);
    paintModel(g, "crate", x, y);
  }
  for (const x of [6, 480]) paintModel(g, "plant", x, 72);
}

function paintGoods(g: PixelGfx, id: ShopItemId, center: number, y: number) {
  switch (id) {
    case "bag-round":
      return paintModel(g, "bag", center - 11, y + 1);
    case "bag-tour":
      return paintModel(g, "tour-bag", center - 13, y + 1);
    case "hat-sun":
      return paintModel(g, "sun-hat", center - 14, y + 2);
    case "hat-gold":
      return paintModel(g, "gold-hat", center - 12, y + 2);
    case "approach":
    case "turn-mid":
    case "curve-driver":
    case "driver": {
      const colors = discColorsFor(id);
      return paintModel(g, "disc-rack", center - 27, y, {
        disc: hexColor(colors.r),
        rim: hexColor(colors.d),
        stamp: hexColor(colors.s),
      });
    }
  }
}

export function paintShopShelf(g: PixelGfx, shelf: ShopShelf) {
  const { x, y, w, h } = shelf;
  g.fillStyle(UI.shadow, 1);
  g.fillRect(x + 2, y + h, w - 2, 3);
  g.fillStyle(UI.ink, 1);
  g.fillRect(x, y, w, h);
  g.fillStyle(hexColor(WORLD.woodShade), 1);
  g.fillRect(x + 1, y + 1, w - 2, h - 2);
  g.fillStyle(hexColor(WORLD.teeHi), 1);
  g.fillRect(x + 3, y + 3, w - 6, 21);
  paintGoods(g, shelf.id, x + w / 2, y + 3);
  g.fillStyle(hexColor(WORLD.awningA), 1);
  g.fillRect(x + 1, y + 1, w - 2, 2);
  g.fillRect(x + 1, y + 24, w - 2, 2);
  g.fillStyle(UI.cream, 1);
  g.fillRect(x + 4, y + h - 13, w - 8, 10);
  const label = fitShelfLabel(shelf.label, shelfLabelMaxWidth(w));
  paintText(g, label, x + (w - textWidth(label)) / 2, y + h - 11, UI.ink);
}
