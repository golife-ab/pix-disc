import { expect, test } from "vitest";
import { lobbyShopButton } from "@/game/phaser/accountHud";
import { hitHudButton } from "@/game/phaser/hudButtons";
import {
  lobbyAccountButtonBesideName,
  lobbyNameButton,
} from "@/game/phaser/nameHud";
import { lobbyRoomNameButton, lobbyRoomShopButton } from "@/game/phaser/seatChrome";

test("NAMN KONTO KLUBB delar bottenraden utan overlap", () => {
  const name = lobbyNameButton();
  const account = lobbyAccountButtonBesideName();
  const club = lobbyShopButton();
  const row = [name, account, club];
  expect(hitHudButton(row, 140, 180)).toBe("name");
  expect(hitHudButton(row, 240, 180)).toBe("account");
  expect(hitHudButton(row, 330, 180)).toBe("clubhouse");
  expect(hitHudButton(row, 256, 89)).toBeNull();
  expect(name.x + name.w).toBeLessThanOrEqual(account.x);
  expect(account.x + account.w).toBeLessThanOrEqual(club.x);
  expect(club.label).toBe("KLUBB");
});

test("rum-NAMN visar namn och delar botten med KLUBB", () => {
  const btn = lobbyRoomNameButton("Kim");
  const club = lobbyRoomShopButton();
  expect(btn.id).toBe("name");
  expect(btn.label).toBe("KIM");
  expect(btn.y).toBe(club.y);
  expect(btn.x + btn.w).toBeLessThanOrEqual(club.x);
  expect(club.id).toBe("clubhouse");
});
