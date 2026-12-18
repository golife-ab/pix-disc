import { expect, test } from "vitest";
import { PROFILE_COLLECTION, profileDocPath } from "@/cloud/firestore-paths";
import {
  bindProfileId,
  parseRemoteProfile,
  pickNewerProfile,
  profileClothesRecord,
  profileRecord,
  resolveCloudProfile,
} from "@/cloud/profile-sync";
import type { Profile } from "@/profile/profile";

const base: Profile = {
  profileId: "local-1",
  name: "Spelare",
  hat: 1,
  hair: 2,
  shirt: 3,
  pants: 4,
  shoes: 5,
  discSlot: 1,
  klirr: 60,
  owned: [],
  bagSlots: 5,
  updatedAt: "2026-12-17T12:00:00.000Z",
};

test("Firestore-sökväg är profiles/uid", () => {
  expect(PROFILE_COLLECTION).toBe("profiles");
  expect(profileDocPath("u1")).toBe("profiles/u1");
});

test("köpt disc behåller sin plats vid profilsynk utan att klienten skriver lager", () => {
  const profile: Profile = { ...base, discSlot: 4, owned: ["driver", "hat-sun", "curve-driver"] };
  const payload = profileClothesRecord(profile, "uid");
  expect(payload.discSlot).toBe(4);
  expect(payload).not.toHaveProperty("owned");
  expect(parseRemoteProfile({ ...profile, ...payload })?.discSlot).toBe(4);
});

test("uid binds utan att radera kläder", () => {
  expect(bindProfileId(base, "uid-9")).toEqual({ ...base, profileId: "uid-9" });
});

test("nyare remote vinner", () => {
  const remote = { ...base, shirt: 7, updatedAt: "2026-12-17T13:00:00.000Z" };
  expect(pickNewerProfile(base, remote).shirt).toBe(7);
});

test("lokal cache vinner om den är nyare, och ska skrivas upp", () => {
  const remote = { ...base, profileId: "uid-9", shirt: 0, updatedAt: "2026-12-17T11:00:00.000Z" };
  const resolved = resolveCloudProfile(base, remote, "uid-9");
  expect(resolved?.profile.shirt).toBe(3);
  expect(resolved?.profile.profileId).toBe("uid-9");
  expect(resolved?.push).toBe(true);
});

test("saknad cache tar remote", () => {
  const remote = { ...base, profileId: "uid-9", updatedAt: "2026-12-17T11:00:00.000Z" };
  const resolved = resolveCloudProfile(null, remote, "uid-9");
  expect(resolved?.profile.profileId).toBe("uid-9");
  expect(resolved?.push).toBe(false);
});

test("saknad remote tar cache och pushar", () => {
  const resolved = resolveCloudProfile(base, null, "uid-9");
  expect(resolved?.profile.hair).toBe(2);
  expect(resolved?.push).toBe(true);
});

test("gammal remote utan hår får 0", () => {
  const parsed = parseRemoteProfile({
    profileId: "uid-9",
    name: "Kim",
    shirt: 2,
    hat: 3,
    updatedAt: "2026-12-17T00:00:00.000Z",
  });
  expect(parsed).toMatchObject({
    hair: 0,
    pants: 0,
    shoes: 0,
    discSlot: 2,
    klirr: 60,
    owned: [],
    bagSlots: 5,
    profileId: "uid-9",
  });
});

test("profileRecord tvingar uid och klipper namn", () => {
  const record = profileRecord({ ...base, name: "ABCDEFGHIJKLMNOPQRSTUVWXYZ" }, "uid-9");
  expect(record.profileId).toBe("uid-9");
  expect(record.name).toBe("ABCDEFGHIJKLMNOPQRSTUVWX");
  expect(record.bests).toEqual({});
  expect(record.klirr).toBe(60);
});

test("remote med klirr och owned parsas", () => {
  const parsed = parseRemoteProfile({
    ...base,
    profileId: "uid-9",
    klirr: 25,
    owned: ["approach", "driver"],
    bagSlots: 10,
  });
  expect(parsed).toMatchObject({ klirr: 25, owned: ["approach", "driver"], bagSlots: 10 });
});

test("nyare remote kläder behåller lokal bättre personbästa", () => {
  const local = {
    ...base,
    bests: { practice: { total: 16, toPar: -5, finishedAt: "2026-12-17T10:00:00.000Z" } },
  };
  const remote = {
    ...base,
    profileId: "uid-9",
    shirt: 7,
    updatedAt: "2026-12-17T13:00:00.000Z",
    bests: { practice: { total: 20, toPar: -1, finishedAt: "2026-12-16T10:00:00.000Z" } },
  };
  const resolved = resolveCloudProfile(local, remote, "uid-9");
  expect(resolved?.profile.shirt).toBe(7);
  expect(resolved?.profile.bests?.practice?.total).toBe(16);
  expect(resolved?.push).toBe(true);
});

test("hydrate slår ihop klirr/owned även när remote kläder vinner", () => {
  const local: Profile = {
    ...base,
    klirr: 40,
    owned: ["approach"],
    bagSlots: 5,
    updatedAt: "2026-12-17T10:00:00.000Z",
  };
  const remote: Profile = {
    ...base,
    profileId: "uid-9",
    shirt: 7,
    klirr: 90,
    owned: ["driver"],
    bagSlots: 10,
    updatedAt: "2026-12-17T13:00:00.000Z",
  };
  const resolved = resolveCloudProfile(local, remote, "uid-9");
  expect(resolved?.profile.shirt).toBe(7);
  expect(resolved?.profile.klirr).toBe(90);
  expect(resolved?.profile.owned).toEqual(["approach", "driver"]);
  expect(resolved?.profile.bagSlots).toBe(10);
  // Fas 4: wallet drift must not trigger a client push (rules lock wallet writes).
  expect(resolved?.push).toBe(false);
});

test("profileClothesRecord omits wallet fields", () => {
  const record = profileClothesRecord(
    { ...base, owned: ["approach"], klirr: 99, bagSlots: 10, bests: undefined },
    "uid-9",
  );
  expect(record).toEqual({
    profileId: "uid-9",
    name: "Spelare",
    hat: 1,
    hair: 2,
    shirt: 3,
    pants: 4,
    shoes: 5,
    discSlot: 1,
    updatedAt: "2026-12-17T12:00:00.000Z",
  });
  expect(record).not.toHaveProperty("klirr");
  expect(record).not.toHaveProperty("owned");
  expect(record).not.toHaveProperty("bagSlots");
});

test("wallet-only local drift does not push when remote clothes are newer", () => {
  const local: Profile = {
    ...base,
    klirr: 999,
    owned: ["approach"],
    updatedAt: "2026-12-17T10:00:00.000Z",
  };
  const remote: Profile = {
    ...base,
    profileId: "uid-9",
    updatedAt: "2026-12-17T13:00:00.000Z",
  };
  const resolved = resolveCloudProfile(local, remote, "uid-9");
  expect(resolved?.push).toBe(false);
  expect(resolved?.profile.klirr).toBe(999);
});

test("sparar bara upplåsta butikshattar vid synkning", () => {
  const purchased: Profile = { ...base, hat: 10, owned: ["hat-sun"] };
  expect(parseRemoteProfile(purchased)?.hat).toBe(10);
  expect(profileClothesRecord(purchased, base.profileId).hat).toBe(10);
  expect(parseRemoteProfile({ ...purchased, owned: ["hat-gold"] })?.hat).toBe(1);
});
