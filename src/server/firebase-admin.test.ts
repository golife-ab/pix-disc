import { describe, expect, test } from "vitest";
import { isAdminConfigured, readAdminCredentials } from "@/server/firebase-admin";

describe("readAdminCredentials", () => {
  test("missing env → null", () => {
    expect(readAdminCredentials({})).toBeNull();
    expect(isAdminConfigured({})).toBe(false);
  });

  test("accepts full service account env", () => {
    const creds = readAdminCredentials({
      FIREBASE_ADMIN_PROJECT_ID: "pixdisc-golife",
      FIREBASE_ADMIN_CLIENT_EMAIL: "admin@pixdisc-golife.iam.gserviceaccount.com",
      FIREBASE_ADMIN_PRIVATE_KEY: "-----BEGIN PRIVATE KEY-----\\nABC\\n-----END PRIVATE KEY-----\\n",
    });
    expect(creds).not.toBeNull();
    expect(creds?.projectId).toBe("pixdisc-golife");
    expect(creds?.privateKey).toContain("BEGIN PRIVATE KEY");
    expect(creds?.privateKey).toContain("\n");
  });

  test("falls back to NEXT_PUBLIC project id", () => {
    const creds = readAdminCredentials({
      NEXT_PUBLIC_FIREBASE_PROJECT_ID: "pixdisc-golife",
      FIREBASE_ADMIN_CLIENT_EMAIL: "admin@pixdisc-golife.iam.gserviceaccount.com",
      FIREBASE_ADMIN_PRIVATE_KEY: "-----BEGIN PRIVATE KEY-----\nABC\n-----END PRIVATE KEY-----\n",
    });
    expect(creds?.projectId).toBe("pixdisc-golife");
  });
});
