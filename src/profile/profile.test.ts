import { expect, test } from "vitest";
import {
  loadProfile,
  PROFILE_KEY,
  readStoredProfile,
  saveProfile,
  type ProfileStore,
} from "@/profile/profile";

function memoryStore(): ProfileStore & { raw: Map<string, string> } {
  const raw = new Map<string, string>();
  return {
    raw,
    getItem(key) {
      return raw.get(key) ?? null;
    },
    setItem(key, value) {
      raw.set(key, value);
    },
  };
}

test("saknad profil blir Spelare med tröja 0 och mössa 1", () => {
  const store = memoryStore();
  const profile = loadProfile(store, "2026-12-17T00:00:00.000Z", () => "id-1");

  expect(profile).toEqual({
    profileId: "id-1",
    name: "Spelare",
    shirt: 0,
    hat: 1,
    hair: 0,
    pants: 0,
    shoes: 0,
    discSlot: 2,
    klirr: 60,
    owned: [],
    bagSlots: 5,
    updatedAt: "2026-12-17T00:00:00.000Z",
  });
  expect(store.getItem(PROFILE_KEY)).toBe(JSON.stringify(profile));
});

test("tröja och mössa finns kvar efter sparning", () => {
  const store = memoryStore();
  const created = loadProfile(store, "2026-12-17T00:00:00.000Z", () => "id-1");
  saveProfile(store, {
    ...created,
    shirt: 3,
    hat: 6,
    hair: 2,
    pants: 4,
    shoes: 1,
    updatedAt: "2026-12-17T01:00:00.000Z",
  });

  const loaded = loadProfile(store, "2026-12-17T02:00:00.000Z", () => "annat-id");

  expect(loaded.profileId).toBe("id-1");
  expect(loaded.shirt).toBe(3);
  expect(loaded.hat).toBe(6);
  expect(loaded.hair).toBe(2);
  expect(loaded.pants).toBe(4);
  expect(loaded.shoes).toBe(1);
  expect(loaded.name).toBe("Spelare");
  expect(loaded.discSlot).toBe(2);
});

test("gammal profil utan discSlot får fairway", () => {
  const store = memoryStore();
  store.setItem(
    PROFILE_KEY,
    JSON.stringify({
      profileId: "id-1",
      name: "Spelare",
      shirt: 0,
      hat: 1,
      updatedAt: "2026-12-17T00:00:00.000Z",
    }),
  );

  const loaded = loadProfile(store, "2026-12-17T02:00:00.000Z", () => "annat-id");
  expect(loaded.discSlot).toBe(2);
  expect(loaded.hair).toBe(0);
  expect(loaded.pants).toBe(0);
  expect(loaded.shoes).toBe(0);
  expect(loaded.klirr).toBe(60);
  expect(loaded.owned).toEqual([]);
  expect(loaded.bagSlots).toBe(5);
  expect(loaded.profileId).toBe("id-1");
});

test("klirr och owned sparas i profilen", () => {
  const store = memoryStore();
  const created = loadProfile(store, "2026-12-17T00:00:00.000Z", () => "id-1");
  saveProfile(store, {
    ...created,
    klirr: 25,
    owned: ["approach"],
    discSlot: 3,
    bagSlots: 10,
    updatedAt: "2026-12-17T01:00:00.000Z",
  });
  const loaded = loadProfile(store, "2026-12-17T02:00:00.000Z", () => "annat-id");
  expect(loaded.klirr).toBe(25);
  expect(loaded.owned).toEqual(["approach"]);
  expect(loaded.discSlot).toBe(3);
  expect(loaded.bagSlots).toBe(10);
});

test("readStoredProfile är null när cachen saknas", () => {
  expect(readStoredProfile(memoryStore())).toBeNull();
});
