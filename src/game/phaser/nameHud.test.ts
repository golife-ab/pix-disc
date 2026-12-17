import { expect, test } from "vitest";
import { lobbyShopButton } from "@/game/phaser/accountHud";
import { hitHudButton } from "@/game/phaser/hudButtons";
import {
  lobbyAccountButtonBesideName,
  lobbyNameButton,
} from "@/game/phaser/nameHud";
import { lobbyRoomNameButton, lobbyRoomShopButton } from "@/game/phaser/seatChrome";

test("NAMN KONTO BUTIK delar bottenraden utan overlap", () => {
  const name = lobbyNameButton();
  const account = lobbyAccountButtonBesideName();
  const shop = lobbyShopButton();
  const row = [name, account, shop];
  expect(hitHudButton(row, 140, 180)).toBe("name");
  expect(hitHudButton(row, 240, 180)).toBe("account");
  expect(hitHudButton(row, 330, 180)).toBe("shop");
  expect(hitHudButton(row, 256, 89)).toBeNull();
  expect(name.x + name.w).toBeLessThanOrEqual(account.x);
  expect(account.x + account.w).toBeLessThanOrEqual(shop.x);
});

test("rum-NAMN visar namn och delar botten med BUTIK", () => {
  const btn = lobbyRoomNameButton("Kim");
  const shop = lobbyRoomShopButton();
  expect(btn.id).toBe("name");
  expect(btn.label).toBe("KIM");
  expect(btn.y).toBe(shop.y);
  expect(btn.x + btn.w).toBeLessThanOrEqual(shop.x);
});
