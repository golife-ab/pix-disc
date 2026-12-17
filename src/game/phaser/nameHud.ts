import { type HudButton } from "@/game/phaser/hudButtons";

/** Home bottom row: NAMN | KONTO | BUTIK (see accountHud.lobbyShopButton). */
export function lobbyNameButton(): HudButton {
  return {
    id: "name",
    x: 128,
    y: 178,
    w: 80,
    h: 18,
    label: "NAMN",
    shortcut: "N",
    enabled: true,
  };
}

export function lobbyAccountButtonBesideName(): HudButton {
  return {
    id: "account",
    x: 216,
    y: 178,
    w: 80,
    h: 18,
    label: "KONTO",
    shortcut: "A",
    enabled: true,
  };
}

export function lobbyRoomNameButton(): HudButton {
  return {
    id: "name",
    x: 280,
    y: 108,
    w: 120,
    h: 18,
    label: "NAMN",
    shortcut: "N",
    enabled: true,
  };
}
