import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { expect, test } from "vitest";
import {
  FIREBASE_PUBLIC_ENV_KEYS,
  isFirebaseConfigured,
  isFirebaseProfileConfigured,
  publicFirebaseEnv,
  readFirebaseProfileConfig,
  readFirebaseWebConfig,
} from "@/cloud/config";

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), "../..");

const profileEnv = {
  NEXT_PUBLIC_FIREBASE_API_KEY: "key",
  NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN: "pixdisc-golife.firebaseapp.com",
  NEXT_PUBLIC_FIREBASE_PROJECT_ID: "pixdisc-golife",
  NEXT_PUBLIC_FIREBASE_APP_ID: "1:1:web:abc",
};

test("utan env är Firebase av", () => {
  expect(readFirebaseWebConfig({})).toBeNull();
  expect(readFirebaseProfileConfig({})).toBeNull();
  expect(isFirebaseConfigured({})).toBe(false);
  expect(isFirebaseProfileConfigured({})).toBe(false);
});

test("profil räcker utan RTDB-url", () => {
  expect(isFirebaseProfileConfigured(profileEnv)).toBe(true);
  expect(isFirebaseConfigured(profileEnv)).toBe(false);
  expect(readFirebaseProfileConfig(profileEnv)?.projectId).toBe("pixdisc-golife");
});

test("Next inlinar bara statiska process.env.NEXT_PUBLIC_* i klienten", () => {
  const src = readFileSync(fileURLToPath(new URL("./config.ts", import.meta.url)), "utf8");
  expect(FIREBASE_PUBLIC_ENV_KEYS.length).toBe(5);
  for (const key of FIREBASE_PUBLIC_ENV_KEYS) {
    expect(src).toContain(`process.env.${key}`);
  }
  expect(src).toContain("export function publicFirebaseEnv");
});

test("publicFirebaseEnv speglar NEXT_PUBLIC-nycklarna", () => {
  const env = publicFirebaseEnv();
  for (const key of FIREBASE_PUBLIC_ENV_KEYS) {
    expect(Object.hasOwn(env, key)).toBe(true);
  }
});

test("lobby kräver DATABASE_URL", () => {
  const env = {
    ...profileEnv,
    NEXT_PUBLIC_FIREBASE_DATABASE_URL: "https://pixdisc-golife-default-rtdb.firebaseio.com",
  };
  expect(isFirebaseConfigured(env)).toBe(true);
  expect(readFirebaseWebConfig(env)?.databaseURL).toContain("firebaseio.com");
});

test(".env.example har alla FIREBASE-nycklar för pixdisc-golife", () => {
  const raw = readFileSync(join(repoRoot, ".env.example"), "utf8");
  const env: Record<string, string> = {};
  for (const line of raw.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq < 0) continue;
    env[trimmed.slice(0, eq)] = trimmed.slice(eq + 1);
  }
  for (const key of FIREBASE_PUBLIC_ENV_KEYS) {
    expect(env[key], key).toBeTruthy();
  }
  expect(env.NEXT_PUBLIC_FIREBASE_PROJECT_ID).toBe("pixdisc-golife");
  expect(env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN).toBe("pixdisc-golife.firebaseapp.com");
  expect(env.NEXT_PUBLIC_FIREBASE_DATABASE_URL).toBe(
    "https://pixdisc-golife-default-rtdb.firebaseio.com",
  );
  expect(env.NEXT_PUBLIC_FIREBASE_APP_ID).toContain("727991738117");
  expect(isFirebaseConfigured(env)).toBe(true);
});
