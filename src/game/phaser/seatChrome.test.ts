import { expect, test } from "vitest";
import { hitHudButton } from "@/game/phaser/hudButtons";
import {
  ROOM_SEAT_CHROME,
  formatSeatLabel,
  lobbyRoomNameButton,
  lobbyRoomShopButton,
  seatChromeLines,
  seatLineY,
  truncateHudName,
} from "@/game/phaser/seatChrome";
import { type RoomSeat } from "@/game/sim/lobby";

const seats: RoomSeat[] = [
  { uid: "u1", name: "Spelare", ready: true, you: true, empty: false },
  { uid: null, name: "LEDIG", ready: false, you: false, empty: true },
];

test("seat lines keep DU and LEDIG on separate rows", () => {
  const lines = seatChromeLines(seats);
  expect(lines).toHaveLength(2);
  expect(formatSeatLabel(lines[0]!)).toBe("DU SPELARE");
  expect(formatSeatLabel(lines[1]!)).toBe("-  LEDIG");
  expect(seatLineY(0)).toBe(ROOM_SEAT_CHROME.firstY);
  expect(seatLineY(1)).toBe(ROOM_SEAT_CHROME.firstY + ROOM_SEAT_CHROME.rowH);
  expect(seatLineY(1) - seatLineY(0)).toBeGreaterThanOrEqual(12);
});

test("rum NAMN visar display name och BUTIK ligger under sätena", () => {
  const name = lobbyRoomNameButton("Anton");
  const shop = lobbyRoomShopButton();
  expect(name.label).toBe("ANTON");
  expect(name.y).toBe(210);
  expect(shop.y).toBe(210);
  expect(shop.y).toBeGreaterThan(seatLineY(1) + 8);
  expect(name.x + name.w).toBeLessThanOrEqual(shop.x);
  expect(hitHudButton([name, shop], 140, 214)).toBe("name");
  expect(hitHudButton([name, shop], 300, 214)).toBe("shop");
  // Seats sit above the bottom chrome, not under BUTIK.
  expect(ROOM_SEAT_CHROME.x).toBeLessThan(shop.x + shop.w);
  expect(seatLineY(1) + 7).toBeLessThan(shop.y);
});

test("truncateHudName kortar långa namn", () => {
  expect(truncateHudName("Kim", 10)).toBe("KIM");
  expect(truncateHudName("SuperLångtNamnHär", 10)).toBe("SUPERLÅNG.");
  expect(truncateHudName("Spelare-JXI2", 10)).toBe("S-JXI2");
});
