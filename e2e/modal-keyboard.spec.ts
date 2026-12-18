import { expect, test, type Page } from "@playwright/test";

async function tap(page: Page, key: string) {
  await page.keyboard.press(key, { delay: 80 });
  await page.waitForTimeout(100);
}

test("textfält tar emot spelets kortkommandon och släpper tillbaka tangentbordet", async ({ page }) => {
  await page.goto("/");
  await page.waitForFunction(() => {
    const lobby = (window as Window & { __lobby?: { hydrating: boolean } }).__lobby;
    return lobby && !lobby.hydrating;
  });
  const name = page.locator("input[name=displayName]");
  await tap(page, "n");
  await expect(name).toBeFocused();
  // Real keystrokes exercise preventDefault. fill() would bypass the bug.
  await name.pressSequentially("anton berg 1234");
  await expect(name).toHaveValue("anton berg 1234");
  await name.press("Backspace");
  await expect(name).toHaveValue("anton berg 123");
  await name.press("Enter");
  await expect(name).toBeHidden();
  await tap(page, "n");
  await expect(name).toHaveValue("anton berg 123");
  await name.press("Escape");
  await tap(page, "a");
  await tap(page, "e");
  const email = page.locator("input[name=email]");
  await expect(email).toBeFocused();
  await email.pressSequentially("game123@example.org");
  await expect(email).toHaveValue("game123@example.org");
  await email.press("Tab");
  const password = page.locator("input[name=password]");
  await expect(password).toBeFocused();
  await password.pressSequentially("abc123 nge");
  await expect(password).toHaveValue("abc123 nge");
  await password.press("Escape");
  await expect(email).toBeHidden();
  await tap(page, "Escape");
  await tap(page, "1");
  await tap(page, "1");
  await page.waitForFunction(() => !!(window as Window & { __pix?: unknown }).__pix);
  await tap(page, "n");
  await expect(name).toBeFocused();
  await name.pressSequentially("viktor holm 123");
  await expect(name).toHaveValue("viktor holm 123");
  await name.press("Escape");
  await tap(page, "n");
  await expect(name).toBeFocused();
  await expect(name).toHaveValue("anton berg 123");
  await name.press("Escape");
});
