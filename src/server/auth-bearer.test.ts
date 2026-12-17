import { describe, expect, test } from "vitest";
import { readBearerToken } from "@/server/auth-bearer";

describe("readBearerToken", () => {
  test("parses Bearer header", () => {
    expect(readBearerToken("Bearer abc.def")).toBe("abc.def");
    expect(readBearerToken("bearer xyz")).toBe("xyz");
  });

  test("rejects missing or malformed", () => {
    expect(readBearerToken(null)).toBeNull();
    expect(readBearerToken("")).toBeNull();
    expect(readBearerToken("Basic nope")).toBeNull();
  });
});
