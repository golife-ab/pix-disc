import { describe, expect, test } from "vitest";
import { makeRoundId } from "@/cloud/wallet-api";

describe("makeRoundId", () => {
  test("builds a stable short id", () => {
    const id = makeRoundId("jarva-front9", "2026-12-17T21:00:00.000Z", "abcdefghijklmnop");
    expect(id.length).toBeGreaterThanOrEqual(8);
    expect(id.length).toBeLessThanOrEqual(64);
    expect(id).toContain("jarva-front9");
    expect(id).toContain("abcdefghijkl");
  });
});
