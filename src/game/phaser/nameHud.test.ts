import { expect, test } from "vitest";
import { lobbyShopButton } from "@/game/phaser/accountHud";
import { hitHudButton } from "@/game/phaser/hudButtons";
import {
  lobbyAccountButtonBesideName,
  lobbyNameButton,
  lobbyRoomNameButton,
} from "@/game/phaser/nameHud";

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

test("rum-NAMN sitter bredvid menyknapparna", () => {
  const btn = lobbyRoomNameButton();
  expect(btn.id).toBe("name");
  expect(btn.x).toBeGreaterThan(200);
});
