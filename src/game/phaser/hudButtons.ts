import {
  COURSE_LABELS,
  HOME_ITEMS,
  HOME_LABELS,
  PLAY_ITEMS,
  PLAY_LABELS,
  ROOM_ITEMS,
  joinCodeSlots,
  type LobbyState,
} from "@/game/sim/lobby";
import { hudButtonPaint } from "@/game/phaser/hudContrast";
import { UI, VIEW_H, VIEW_W, type PixelGfx } from "@/game/phaser/pixelUi";
import { paintText, textWidth } from "@/game/phaser/font";

export type HudButton = {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  label: string;
  shortcut: string;
  enabled: boolean;
  selected?: boolean;
};

export function drawHudButton(g: PixelGfx, btn: HudButton) {
  const paint = hudButtonPaint(btn.enabled, Boolean(btn.selected));
  g.fillStyle(UI.ink, 1);
  g.fillRect(btn.x, btn.y, btn.w, btn.h);
  g.fillStyle(paint.fill, 1);
  g.fillRect(btn.x + 1, btn.y + 1, btn.w - 2, btn.h - 2);
  // FireRed lip (same language as paintPixelButton) — crisp, not flat ink+cream.
  const lip = !btn.enabled ? UI.muted : btn.selected ? UI.gold : UI.sky;
  g.fillStyle(lip, 1);
  g.fillRect(btn.x + 1, btn.y + 1, btn.w - 2, 1);
  g.fillStyle(btn.enabled ? UI.navy : UI.muted, 1);
  g.fillRect(btn.x + 1, btn.y + btn.h - 2, btn.w - 2, 1);
  const menu = btn.id.startsWith("home:") || btn.id.startsWith("play:");
  if (menu && btn.selected) {
    g.fillStyle(0xffdf8b, 1);
    g.fillRect(btn.x + 1, btn.y + 2, btn.w - 2, btn.h - 4);
    paintText(g, ">", btn.x + 6, btn.y + 4, UI.rust);
  }
  paintText(g, btn.label, btn.x + (menu ? 18 : 4), btn.y + 4, paint.ink, 1);
  paintText(
    g,
    btn.shortcut,
    btn.x + btn.w - 4 - textWidth(btn.shortcut),
    btn.y + 4,
    paint.shortcut,
    1,
  );
}

export function hitHudButton(buttons: readonly HudButton[], x: number, y: number): string | null {
  for (const btn of buttons) {
    if (!btn.enabled) continue;
    if (x >= btn.x && x < btn.x + btn.w && y >= btn.y && y < btn.y + btn.h) return btn.id;
  }
  return null;
}

export function lobbyHomeButtons(state: LobbyState): HudButton[] {
  // Three rows + NAMN/KONTO/KLUBB at y=178 — keep menu above the bottom chrome.
  return HOME_ITEMS.map((item, index) => ({
    id: `home:${item}`,
    x: 128,
    y: 80 + index * 20,
    w: 256,
    h: 18,
    label: HOME_LABELS[item],
    shortcut: String(index + 1),
    enabled: true,
    selected: state.cursor === index,
  }));
}

/** Spela bana: banlista till vänster; översikt ritas separat i LobbyScene. */
export function lobbyPlayButtons(state: LobbyState): HudButton[] {
  return PLAY_ITEMS.map((item, index) => ({
    id: `play:${item}`,
    x: 72,
    y: 80 + index * 18,
    w: 148,
    h: 16,
    label: PLAY_LABELS[item],
    shortcut: item === "back" ? "ESC" : String(index + 1),
    enabled: true,
    selected: state.cursor === index,
  }));
}

export function lobbyJoinButtons(): HudButton[] {
  return [
    { id: "join:go", x: 128, y: 148, w: 84, h: 18, label: "GÅ MED", shortcut: "ENTER", enabled: true },
    { id: "join:erase", x: 214, y: 148, w: 80, h: 18, label: "RADERA", shortcut: "BS", enabled: true },
    { id: "join:back", x: 296, y: 148, w: 88, h: 18, label: "TILLBAKA", shortcut: "ESC", enabled: true },
  ];
}

export function lobbyJoinSlots(state: LobbyState): HudButton[] {
  return joinCodeSlots(state.joinCode).map((ch, index) => ({
    id: `join:slot:${index}`,
    x: 148 + index * 36,
    y: 108,
    w: 32,
    h: 22,
    label: ch,
    shortcut: String(index + 1),
    enabled: true,
  }));
}

export function lobbyRoomButtons(state: LobbyState): HudButton[] {
  const room = state.room;
  const course = room ? COURSE_LABELS[room.courseId] : "";
  const guest = room?.guest ? "JA" : "NEJ";
  const labels: Record<(typeof ROOM_ITEMS)[number], string> = {
    start: "STARTA",
    course: `BANA ${course}`,
    guest: `GÄST ${guest}`,
    back: "TILLBAKA",
  };
  return ROOM_ITEMS.map((item, index) => ({
    id: `room:${item}`,
    x: 112,
    y: 108 + index * 20,
    w: 160,
    h: 18,
    label: labels[item],
    shortcut: item === "start" ? "ENTER" : item === "back" ? "ESC" : item === "course" ? "B" : "G",
    enabled: item === "course" || item === "guest" ? Boolean(room?.host) : true,
    selected: state.cursor === index,
  }));
}

export type PlayHudKind =
  | "space"
  | "bag"
  | "clothes"
  | "shop"
  | "guest"
  | "turn"
  | "lobby"
  | "jarva"
  | "practice"
  | "esc"
  | "aimLeft"
  | "aimRight"
  | "hyzerUp"
  | "hyzerDown";

export function playActionButtons(input: {
  mode: "walk" | "aim" | "power" | "fly" | "clothes" | "bag";
  twoPlayers: boolean;
  /** Local hot-seat chrome (GÄST/TUR). Hidden during online friends play. */
  hotSeat?: boolean;
  bagOpen: boolean;
  spaceLabel?: string;
  spaceEnabled?: boolean;
}): HudButton[] {
  const y = VIEW_H - 20;
  const hotSeat = input.hotSeat !== false;
  const walkCore: HudButton[] = [
    {
      id: "space",
      x: 4,
      y,
      w: 72,
      h: 16,
      label: input.spaceLabel ?? "KAST",
      shortcut: input.bagOpen ? "ENTER" : input.spaceEnabled === false ? "" : "SPACE",
      enabled: input.mode === "bag" ? true : (input.spaceEnabled ?? true),
    },
    { id: "bag", x: 78, y, w: 64, h: 16, label: "VÄSKA", shortcut: "V", enabled: true, selected: input.bagOpen },
    { id: "clothes", x: 144, y, w: 64, h: 16, label: "KLÄDER", shortcut: "C", enabled: true },
    { id: "shop", x: 210, y, w: 64, h: 16, label: "BUTIK", shortcut: "K", enabled: true },
  ];
  const walk: HudButton[] = hotSeat
    ? [
        ...walkCore,
        { id: "guest", x: 276, y, w: 56, h: 16, label: "GÄST", shortcut: "H", enabled: true },
        { id: "turn", x: 334, y, w: 56, h: 16, label: "TUR", shortcut: "T", enabled: input.twoPlayers },
        { id: "lobby", x: 392, y, w: 116, h: 16, label: "LOBBY", shortcut: "L", enabled: true },
      ]
    : [
        ...walkCore,
        { id: "lobby", x: 276, y, w: 232, h: 16, label: "LOBBY", shortcut: "L", enabled: true },
      ];
  switch (input.mode) {
    case "walk":
    case "bag":
      return walk;
    case "aim":
      return [
        { id: "space", x: 4, y, w: 120, h: 16, label: "HÅRDHET", shortcut: "SPACE", enabled: true },
        {
          id: "bag",
          x: 126,
          y,
          w: 64,
          h: 16,
          label: "VÄSKA",
          shortcut: "V",
          enabled: true,
          selected: input.bagOpen,
        },
        { id: "esc", x: 192, y, w: 100, h: 16, label: "AVBRYT", shortcut: "ESC", enabled: true },
        { id: "lobby", x: 294, y, w: 214, h: 16, label: "LOBBY", shortcut: "L", enabled: true },
      ];
    case "power":
      return [
        { id: "space", x: 4, y, w: 120, h: 16, label: "LÅS KAST", shortcut: "SPACE", enabled: true },
        {
          id: "bag",
          x: 126,
          y,
          w: 64,
          h: 16,
          label: "VÄSKA",
          shortcut: "V",
          enabled: true,
          selected: input.bagOpen,
        },
        { id: "esc", x: 192, y, w: 100, h: 16, label: "AVBRYT", shortcut: "ESC", enabled: true },
        { id: "lobby", x: 294, y, w: 214, h: 16, label: "LOBBY", shortcut: "L", enabled: true },
      ];
    case "fly":
      return [{ id: "space", x: 4, y, w: 504, h: 16, label: "I LUFTEN", shortcut: "", enabled: false }];
    case "clothes":
      return [
        { id: "clothes", x: 4, y, w: 200, h: 16, label: "SPARA", shortcut: "ENTER", enabled: true },
        { id: "esc", x: 206, y, w: 140, h: 16, label: "STÄNG", shortcut: "ESC", enabled: true },
        { id: "lobby", x: 348, y, w: 160, h: 16, label: "LOBBY", shortcut: "L", enabled: true },
      ];
    default: {
      const _exhaustive: never = input.mode;
      throw new Error(`Okänt läge: ${_exhaustive}`);
    }
  }
}

/** Course switcher sits under the score plate (pass Y from courseSwitcherY). */
export function courseButtons(courseId: string, y = 68): HudButton[] {
  const items = [
    { id: "practice", label: "ÖVNING", shortcut: "O", match: "practice", w: 56 },
    { id: "jarva", label: "FRONT9", shortcut: "B", match: "jarva-front9", w: 56 },
    { id: "skog", label: "SKOG", shortcut: "F", match: "skogsbana", w: 48 },
    { id: "back18", label: "10-27", shortcut: "M", match: "jarva-back18", w: 52 },
  ] as const;
  let x = 8;
  return items.map((item) => {
    const btn = {
      id: item.id,
      x,
      y,
      w: item.w,
      h: 14,
      label: item.label,
      shortcut: item.shortcut,
      enabled: true,
      selected: courseId === item.match,
    };
    x += item.w + 2;
    return btn;
  });
}

/** Omspelning av senaste kastet (ingen scoring). */
export function replayButton(enabled: boolean, y = 68): HudButton {
  return {
    id: "replay",
    x: 284,
    y,
    w: 44,
    h: 14,
    label: "OM",
    shortcut: "R",
    enabled,
  };
}

export function clothesSwatches(kind: "shirt" | "hat", count: number): HudButton[] {
  const y = kind === "shirt" ? 44 : 64;
  return Array.from({ length: count }, (_, i) => ({
    id: `${kind}:${i}`,
    x: 112 + i * 28,
    y,
    w: 24,
    h: 14,
    label: String(i + 1),
    shortcut: "",
    enabled: true,
  }));
}

export function drawButtons(g: PixelGfx, buttons: readonly HudButton[]) {
  for (const btn of buttons) drawHudButton(g, btn);
}

export { VIEW_W, VIEW_H };
