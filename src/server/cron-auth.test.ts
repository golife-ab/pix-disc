import { describe, expect, test } from "vitest";
import { verifyCronAuth } from "@/server/cron-auth";

describe("verifyCronAuth", () => {
  test("kräver CRON_SECRET", () => {
    expect(verifyCronAuth("Bearer x", {})).toEqual({
      ok: false,
      status: 503,
      error: "cron_unconfigured",
    });
  });

  test("accepterar matchande bearer", () => {
    expect(verifyCronAuth("Bearer secret", { CRON_SECRET: "secret" })).toEqual({ ok: true });
  });

  test("nekas vid fel token", () => {
    expect(verifyCronAuth("Bearer nope", { CRON_SECRET: "secret" }).ok).toBe(false);
    expect(verifyCronAuth(null, { CRON_SECRET: "secret" }).ok).toBe(false);
  });
});
