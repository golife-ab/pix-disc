import { describe, expect, test } from "vitest";
import { discBySlot, STARTER_BAG } from "@/content/discs";

describe("startväska", () => {
  test("har putter, mid och fairway", () => {
    expect(STARTER_BAG.map((disc) => disc.id)).toEqual(["putter", "mid", "fairway"]);
  });

  test("slot wrappar runt väskan", () => {
    expect(discBySlot(0).id).toBe("putter");
    expect(discBySlot(2).id).toBe("fairway");
    expect(discBySlot(3).id).toBe("putter");
    expect(discBySlot(-1).id).toBe("fairway");
  });
});
