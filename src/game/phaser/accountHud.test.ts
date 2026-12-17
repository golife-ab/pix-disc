import { expect, test } from "vitest";
import { hitHudButton } from "@/game/phaser/hudButtons";
import {
  accountPanelButtons,
  accountStatusLine,
  lobbyAccountButton,
  wrapAccountCursor,
} from "@/game/phaser/accountHud";
import { accountFromUser } from "@/cloud/account";

test("hem-KONTO ligger under de fyra meny raderna", () => {
  const btn = lobbyAccountButton();
  expect(btn.y).toBeGreaterThan(158);
  expect(hitHudButton([btn], 130, 180)).toBe("account");
  expect(hitHudButton([btn], 256, 89)).toBeNull();
});

test("konto-panelen har google, e-post och tillbaka", () => {
  const buttons = accountPanelButtons(0, false);
  expect(buttons.map((btn) => btn.id)).toEqual(["account:google", "account:email", "account:back"]);
  expect(hitHudButton(buttons, 140, 152)).toBe("account:google");
  expect(hitHudButton(buttons, 140, 172)).toBe("account:email");
  expect(wrapAccountCursor(0, -1)).toBe(2);
});

test("statusrad för gäst och sparat konto", () => {
  expect(
    accountStatusLine(
      accountFromUser({
        uid: "a",
        isAnonymous: true,
        email: null,
        displayName: null,
        providerData: [],
      }),
    ),
  ).toContain("GÄST");
  expect(
    accountStatusLine(
      accountFromUser({
        uid: "g",
        isAnonymous: false,
        email: "anton@golife.se",
        displayName: null,
        providerData: [{ providerId: "google.com" }],
      }),
    ),
  ).toContain("ANTON");
});
