import { expect, test } from "vitest";
import { mergeProfiles, withProfileBest } from "@/cloud/profile-merge";
import type { Profile } from "@/profile/profile";

const source: Profile = {
  profileId: "anon",
  name: "Anton",
  hat: 6,
  hair: 2,
  shirt: 3,
  pants: 4,
  shoes: 5,
  discSlot: 0,
  klirr: 40,
  owned: ["approach"],
  bagSlots: 5,
  updatedAt: "2026-12-17T12:00:00.000Z",
  bests: { practice: { total: 18, toPar: -3, finishedAt: "2026-12-17T11:00:00.000Z" } },
};

const dest: Profile = {
  profileId: "google",
  name: "Kim",
  hat: 8,
  hair: 7,
  shirt: 1,
  pants: 1,
  shoes: 1,
  discSlot: 1,
  klirr: 80,
  owned: ["driver"],
  bagSlots: 10,
  updatedAt: "2026-12-16T12:00:00.000Z",
  bests: { "jarva-front9": { total: 30, toPar: 3, finishedAt: "2026-12-16T10:00:00.000Z" } },
};

const blank: Profile = {
  profileId: "blank",
  name: "Spelare",
  hat: 1,
  hair: 0,
  shirt: 0,
  pants: 0,
  shoes: 0,
  discSlot: 2,
  klirr: 60,
  owned: [],
  bagSlots: 5,
  updatedAt: "2026-12-17T18:00:00.000Z",
};

test("gästkläder vinner över tomt google-konto", () => {
  const merged = mergeProfiles(source, blank, "google");
  expect(merged.profileId).toBe("google");
  expect(merged.shirt).toBe(3);
  expect(merged.name).toBe("Anton");
  expect(merged.bests?.practice?.total).toBe(18);
});

test("återställt konto vinner över default-gäst, men gästens personbästa följer med", () => {
  const guest = { ...blank, profileId: "anon", bests: source.bests };
  const merged = mergeProfiles(guest, dest, "google");
  expect(merged.shirt).toBe(1);
  expect(merged.name).toBe("Kim");
  expect(merged.bests?.practice?.total).toBe(18);
  expect(merged.bests?.["jarva-front9"]?.total).toBe(30);
});

test("två custom-konton: nyare kläder, båda personbästa, dest-namn", () => {
  const merged = mergeProfiles(source, dest, "google");
  expect(merged.shirt).toBe(3);
  expect(merged.name).toBe("Kim");
  expect(merged.bests?.practice?.total).toBe(18);
  expect(merged.bests?.["jarva-front9"]?.total).toBe(30);
  expect(merged.klirr).toBe(80);
  expect(merged.owned).toEqual(["approach", "driver"]);
  expect(merged.bagSlots).toBe(10);
});

test("bättre personbästa på samma bana vinner", () => {
  const worse = {
    ...dest,
    bests: { practice: { total: 22, toPar: 1, finishedAt: "2026-12-15T00:00:00.000Z" } },
  };
  const merged = mergeProfiles(source, worse, "google");
  expect(merged.bests?.practice?.total).toBe(18);
});

test("withProfileBest skriver bara om det är bättre", () => {
  const first = withProfileBest(blank, {
    courseId: "practice",
    total: 20,
    toPar: 0,
    finishedAt: "2026-12-17T10:00:00.000Z",
  });
  expect(first.bests?.practice?.total).toBe(20);
  const worse = withProfileBest(first, {
    courseId: "practice",
    total: 24,
    toPar: 4,
    finishedAt: "2026-12-17T11:00:00.000Z",
  });
  expect(worse.bests?.practice?.total).toBe(20);
  const better = withProfileBest(first, {
    courseId: "practice",
    total: 16,
    toPar: -4,
    finishedAt: "2026-12-17T12:00:00.000Z",
  });
  expect(better.bests?.practice?.total).toBe(16);
});
