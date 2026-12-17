import { expect, test } from "vitest";
import {
  compactDisplayName,
  friendsConfirmNeedsDisplayName,
  friendsFallbackName,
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

test("friendsConfirmNeedsDisplayName: GÅ MED öppnar join utan namn; SKAPA RUM kräver", () => {
  expect(friendsConfirmNeedsDisplayName("home", "join", "Spelare")).toBe(false);
  expect(friendsConfirmNeedsDisplayName("home", "create", "Spelare")).toBe(true);
  expect(friendsConfirmNeedsDisplayName("join", null, "Spelare")).toBe(true);
  expect(friendsConfirmNeedsDisplayName("home", "create", "Anton")).toBe(false);
  expect(friendsConfirmNeedsDisplayName("join", null, "Anton")).toBe(false);
  expect(friendsConfirmNeedsDisplayName("home", "practice", "Spelare")).toBe(false);
});

test("friendsFallbackName ger unik Spelare-XXXX från uid", () => {
  expect(friendsFallbackName("abc-McABQIGpBeQSi1xJRmhSw7mmjXI2")).toBe("Spelare-JXI2");
  expect(needsFriendsDisplayName(friendsFallbackName("u1"))).toBe(false);
  expect(friendsFallbackName("!!!")).toBe("Spelare-GAST");
});

test("compactDisplayName behåller Spelare-XXXX-id", () => {
  expect(compactDisplayName("Spelare-JXI2")).toBe("S-JXI2");
  expect(compactDisplayName("Anton")).toBe("ANTON");
  expect(compactDisplayName("Spelare")).toBe("SPELARE");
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
