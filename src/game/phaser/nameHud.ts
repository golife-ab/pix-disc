import { type HudButton } from "@/game/phaser/hudButtons";

/** Home bottom row: NAMN | KONTO | KLUBB (see accountHud.lobbyShopButton). */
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

export { lobbyRoomNameButton } from "@/game/phaser/seatChrome";
