import { type HudButton } from "@/game/phaser/hudButtons";
import { type AccountSnapshot } from "@/cloud/account";

/** Full-width KONTO — kept for tests; home screen uses nameHud + shop split. */
export function lobbyAccountButton(): HudButton {
  return {
    id: "account",
    x: 128,
    y: 178,
    w: 256,
    h: 18,
    label: "KONTO",
    shortcut: "A",
    enabled: true,
  };
}

/** Home bottom row third slot after NAMN + KONTO — opens klubbhus (Fas 6). */
export function lobbyShopButton(): HudButton {
  return {
    id: "clubhouse",
    x: 304,
    y: 178,
    w: 80,
    h: 18,
    label: "KLUBB",
    shortcut: "K",
    enabled: true,
  };
}

export function accountPanelButtons(cursor: number, busy: boolean): HudButton[] {
  return [
    {
      id: "account:google",
      x: 128,
      y: 148,
      w: 256,
      h: 18,
      label: "GOOGLE",
      shortcut: "G",
      enabled: !busy,
      selected: cursor === 0,
    },
    {
      id: "account:email",
      x: 128,
      y: 168,
      w: 256,
      h: 18,
      label: "E-POST",
      shortcut: "E",
      enabled: !busy,
      selected: cursor === 1,
    },
    {
      id: "account:back",
      x: 128,
      y: 188,
      w: 256,
      h: 18,
      label: "TILLBAKA",
      shortcut: "ESC",
      enabled: true,
      selected: cursor === 2,
    },
  ];
}

export function accountStatusLine(account: AccountSnapshot): string {
  if (account.kind === "offline") return "INGET KONTO";
  if (account.durable) return `KONTO  ${account.headline}`;
  return "GÄST  A KONTO";
}

export function wrapAccountCursor(cursor: number, delta: number): number {
  const next = (cursor + delta) % 3;
  return next < 0 ? next + 3 : next;
}
