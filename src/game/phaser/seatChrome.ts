import { type HudButton } from "@/game/phaser/hudButtons";
import { type RoomSeat } from "@/game/sim/lobby";
import { compactDisplayName } from "@/profile/display-name";

/** Right-column seat list inside the room window — clear of menu + bottom chrome. */
export const ROOM_SEAT_CHROME = {
  x: 284,
  headerY: 108,
  firstY: 124,
  rowH: 14,
  maxNameChars: 10,
} as const;

export type SeatChromeLine = {
  tag: string;
  name: string;
  you: boolean;
  empty: boolean;
};

/** Shorten for HUD buttons / plates without clipping mid-glyph. */
export function truncateHudName(name: string, maxChars: number): string {
  const upper = compactDisplayName(name);
  if (maxChars < 1) return "";
  if (upper.length <= maxChars) return upper;
  if (maxChars === 1) return upper.slice(0, 1);
  return `${upper.slice(0, maxChars - 1)}.`;
}

export function seatChromeLines(seats: readonly RoomSeat[]): SeatChromeLine[] {
  return seats.map((seat) => ({
    tag: seat.you ? "DU" : "-",
    name: truncateHudName(seat.name, ROOM_SEAT_CHROME.maxNameChars),
    you: seat.you,
    empty: seat.empty,
  }));
}

/** Stable label: fixed tag column + name (no DU/LEDIG overlap). */
export function formatSeatLabel(line: SeatChromeLine): string {
  const tag = line.tag.padEnd(2, " ");
  return `${tag} ${line.name}`;
}

export function seatLineY(index: number): number {
  return ROOM_SEAT_CHROME.firstY + index * ROOM_SEAT_CHROME.rowH;
}

/** Bottom-left rename — shows the live display name, not a blank NAMN plate. */
export function lobbyRoomNameButton(playerName: string): HudButton {
  return {
    id: "name",
    x: 112,
    y: 210,
    w: 160,
    h: 18,
    label: truncateHudName(playerName, 12),
    shortcut: "N",
    enabled: true,
  };
}

/** Bottom-right klubbhus — below seats, not on top of DU/LEDIG. */
export function lobbyRoomShopButton(): HudButton {
  return {
    id: "clubhouse",
    x: 280,
    y: 210,
    w: 120,
    h: 18,
    label: "KLUBB",
    shortcut: "K",
    enabled: true,
  };
}
