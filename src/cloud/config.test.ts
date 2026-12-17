import { expect, test } from "vitest";
import {
  isFirebaseConfigured,
  isFirebaseProfileConfigured,
  readFirebaseProfileConfig,
  readFirebaseWebConfig,
} from "@/cloud/config";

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

test("lobby kräver DATABASE_URL", () => {
  const env = {
    ...profileEnv,
    NEXT_PUBLIC_FIREBASE_DATABASE_URL: "https://pixdisc-golife-default-rtdb.firebaseio.com",
  };
  expect(isFirebaseConfigured(env)).toBe(true);
  expect(readFirebaseWebConfig(env)?.databaseURL).toContain("firebaseio.com");
});
