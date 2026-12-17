import { expect, test } from "vitest";
import {
  needsFriendsDisplayName,
  normalizeDisplayName,
  parseDisplayName,
} from "@/profile/display-name";

test("normalize tom → Spelare", () => {
  expect(normalizeDisplayName("")).toBe("Spelare");
  expect(normalizeDisplayName("   ")).toBe("Spelare");
});

test("needsFriendsDisplayName när default Spelare", () => {
  expect(needsFriendsDisplayName("")).toBe(true);
  expect(needsFriendsDisplayName("Spelare")).toBe(true);
  expect(needsFriendsDisplayName("  Spelare  ")).toBe(true);
  expect(needsFriendsDisplayName("Anton")).toBe(false);
});

test("normalize trimmar och kapar till 24", () => {
  expect(normalizeDisplayName("  Kim  ")).toBe("Kim");
  expect(normalizeDisplayName("ABCDEFGHIJKLMNOPQRSTUVWXYZ")).toBe("ABCDEFGHIJKLMNOPQRSTUVWX");
});

test("parseDisplayName accepterar svenska bokstäver", () => {
  expect(parseDisplayName("Åsa")).toEqual({ ok: true, name: "Åsa" });
  expect(parseDisplayName("Bo-Kim")).toEqual({ ok: true, name: "Bo-Kim" });
});

test("parseDisplayName avvisar tomt och konstiga tecken", () => {
  expect(parseDisplayName("")).toEqual({ ok: false, message: "TOM T NAMN" });
  expect(parseDisplayName("Kim😊")).toEqual({ ok: false, message: "BARA BOKSTÄVER" });
});
