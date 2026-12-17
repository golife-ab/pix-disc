import { expect, test } from "vitest";
import {
  hydrateProfile,
  pushProfileRemote,
  switchHydrateProfile,
  type ProfileRemote,
} from "@/cloud/profile-remote";
import { BEST_PREFIX } from "@/game/sim/scorecard";
import { PROFILE_KEY, type Profile, type ProfileStore } from "@/profile/profile";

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

function memoryRemote(): ProfileRemote & { docs: Map<string, Profile> } {
  const docs = new Map<string, Profile>();
  return {
    docs,
    async get(uid) {
      return docs.get(uid) ?? null;
    },
    async set(uid, value) {
      docs.set(uid, value);
    },
  };
}

const now = "2026-12-17T12:00:00.000Z";

test("utan remote blir det localStorage-profil", async () => {
  const store = memoryStore();
  const profile = await hydrateProfile({
    store,
    remote: null,
    uid: null,
    now,
    createId: () => "id-1",
  });
  expect(profile.profileId).toBe("id-1");
  expect(store.getItem(PROFILE_KEY)).toBe(JSON.stringify(profile));
});

test("första molnsynk skriver kläder till Firestore", async () => {
  const store = memoryStore();
  store.setItem(
    PROFILE_KEY,
    JSON.stringify({
      profileId: "local-1",
      name: "Spelare",
      hat: 6,
      hair: 1,
      shirt: 2,
      pants: 3,
      shoes: 4,
      discSlot: 0,
      updatedAt: "2026-12-17T11:00:00.000Z",
    }),
  );
  const remote = memoryRemote();
  const profile = await hydrateProfile({
    store,
    remote,
    uid: "uid-9",
    now,
    createId: () => "nope",
  });
  expect(profile.profileId).toBe("uid-9");
  expect(profile.hat).toBe(6);
  expect(remote.docs.get("uid-9")?.shirt).toBe(2);
});

test("nyare Firestore vinner över cache", async () => {
  const store = memoryStore();
  store.setItem(
    PROFILE_KEY,
    JSON.stringify({
      profileId: "uid-9",
      name: "Spelare",
      hat: 1,
      hair: 0,
      shirt: 0,
      pants: 0,
      shoes: 0,
      discSlot: 2,
      updatedAt: "2026-12-17T10:00:00.000Z",
    }),
  );
  const remote = memoryRemote();
  remote.docs.set("uid-9", {
    profileId: "uid-9",
    name: "Kim",
    hat: 8,
    hair: 7,
    shirt: 6,
    pants: 5,
    shoes: 4,
    discSlot: 1,
    klirr: 60,
    owned: [],
    bagSlots: 5,
    updatedAt: "2026-12-17T11:00:00.000Z",
  });
  const profile = await hydrateProfile({
    store,
    remote,
    uid: "uid-9",
    now,
    createId: () => "nope",
  });
  expect(profile.name).toBe("Kim");
  expect(profile.hat).toBe(8);
  expect(profile.hair).toBe(7);
  expect(JSON.parse(store.getItem(PROFILE_KEY) ?? "{}").shirt).toBe(6);
});

test("push skriver uid som dokument-id", async () => {
  const remote = memoryRemote();
  await pushProfileRemote(
    remote,
    "uid-9",
    {
      profileId: "local",
      name: "Bo",
      hat: 2,
      hair: 3,
      shirt: 4,
      pants: 5,
      shoes: 6,
      discSlot: 2,
      klirr: 60,
      owned: [],
      bagSlots: 5,
      updatedAt: now,
    },
  );
  expect(remote.docs.get("uid-9")?.profileId).toBe("uid-9");
  expect(remote.docs.get("uid-9")?.name).toBe("Bo");
});

test("trasig remote lämnar cache orörd", async () => {
  const store = memoryStore();
  const cached = {
    profileId: "uid-9",
    name: "Spelare",
    hat: 1,
    hair: 0,
    shirt: 3,
    pants: 0,
    shoes: 0,
    discSlot: 2,
    updatedAt: now,
  };
  store.setItem(PROFILE_KEY, JSON.stringify(cached));
  const remote: ProfileRemote = {
    async get() {
      throw new Error("offline");
    },
    async set() {
      throw new Error("offline");
    },
  };
  const profile = await hydrateProfile({
    store,
    remote,
    uid: "uid-9",
    now,
    createId: () => "nope",
  });
  expect(profile.shirt).toBe(3);
});

test("personbästa i localStorage följer med upp till Firestore", async () => {
  const store = memoryStore();
  store.setItem(
    `${BEST_PREFIX}practice`,
    JSON.stringify({
      courseId: "practice",
      total: 17,
      toPar: -4,
      finishedAt: "2026-12-17T09:00:00.000Z",
    }),
  );
  const remote = memoryRemote();
  const profile = await hydrateProfile({
    store,
    remote,
    uid: "uid-9",
    now,
    createId: () => "id-1",
  });
  expect(profile.bests?.practice?.total).toBe(17);
  expect(remote.docs.get("uid-9")?.bests?.practice?.total).toBe(17);
});

test("byte av uid slår ihop kläder och personbästa utan att nolla dest", async () => {
  const store = memoryStore();
  const remote = memoryRemote();
  remote.docs.set("google", {
    profileId: "google",
    name: "Kim",
    hat: 8,
    hair: 1,
    shirt: 2,
    pants: 3,
    shoes: 4,
    discSlot: 1,
    klirr: 60,
    owned: [],
    bagSlots: 5,
    updatedAt: "2026-12-16T00:00:00.000Z",
    bests: { "jarva-front9": { total: 32, toPar: 5, finishedAt: "2026-12-16T00:00:00.000Z" } },
  });
  const source: Profile = {
    profileId: "anon",
    name: "Anton",
    hat: 6,
    hair: 2,
    shirt: 7,
    pants: 0,
    shoes: 1,
    discSlot: 0,
    klirr: 40,
    owned: ["approach"],
    bagSlots: 5,
    updatedAt: "2026-12-17T12:00:00.000Z",
    bests: { practice: { total: 18, toPar: -3, finishedAt: "2026-12-17T11:00:00.000Z" } },
  };
  const profile = await switchHydrateProfile({
    store,
    remote,
    toUid: "google",
    source,
    now,
  });
  expect(profile.profileId).toBe("google");
  expect(profile.shirt).toBe(7);
  expect(profile.name).toBe("Kim");
  expect(profile.bests?.practice?.total).toBe(18);
  expect(profile.bests?.["jarva-front9"]?.total).toBe(32);
  expect(remote.docs.get("google")?.shirt).toBe(7);
});
