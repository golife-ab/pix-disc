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
import { MAX_ROOM_SEATS, type RoomSeat } from "@/game/sim/lobby";

const seats: RoomSeat[] = [
  { uid: "u1", name: "Spelare", ready: true, you: true, empty: false },
  { uid: null, name: "LEDIG", ready: false, you: false, empty: true },
  { uid: null, name: "LEDIG", ready: false, you: false, empty: true },
  { uid: null, name: "LEDIG", ready: false, you: false, empty: true },
];

test("seat lines keep DU and LEDIG on separate rows", () => {
  const lines = seatChromeLines(seats);
  expect(lines).toHaveLength(MAX_ROOM_SEATS);
  expect(formatSeatLabel(lines[0]!)).toBe("DU SPELARE");
  expect(formatSeatLabel(lines[1]!)).toBe("-  LEDIG");
  expect(seatLineY(0)).toBe(ROOM_SEAT_CHROME.firstY);
  expect(seatLineY(1)).toBe(ROOM_SEAT_CHROME.firstY + ROOM_SEAT_CHROME.rowH);
  expect(seatLineY(1) - seatLineY(0)).toBeGreaterThanOrEqual(12);
});

test("rum NAMN visar display name och KLUBB ligger under sätena", () => {
  const name = lobbyRoomNameButton("Anton");
  const club = lobbyRoomShopButton();
  const lastSeatY = seatLineY(MAX_ROOM_SEATS - 1);
  expect(name.label).toBe("ANTON");
  expect(name.y).toBe(210);
  expect(club.y).toBe(210);
  expect(club.label).toBe("KLUBB");
  expect(club.y).toBeGreaterThan(lastSeatY + 8);
  expect(name.x + name.w).toBeLessThanOrEqual(club.x);
  expect(hitHudButton([name, club], 140, 214)).toBe("name");
  expect(hitHudButton([name, club], 300, 214)).toBe("clubhouse");
  // Seats sit above the bottom chrome, not under KLUBB.
  expect(ROOM_SEAT_CHROME.x).toBeLessThan(club.x + club.w);
  expect(lastSeatY + 7).toBeLessThan(club.y);
});

test("truncateHudName kortar långa namn", () => {
  expect(truncateHudName("Kim", 10)).toBe("KIM");
  expect(truncateHudName("SuperLångtNamnHär", 10)).toBe("SUPERLÅNG.");
  expect(truncateHudName("Spelare-JXI2", 10)).toBe("S-JXI2");
});
