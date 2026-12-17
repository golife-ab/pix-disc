import { describe, expect, test } from "vitest";
import {
  FRIENDS_FIREBASE_RUM,
  FRIENDS_LOKALT_RUM,
  friendsFirebaseMissingMessage,
  friendsRoomNetworkGateMessage,
  friendsRumGateMessage,
} from "@/cloud/friends-gate";

describe("friends-gate", () => {
  test("FIREBASE RUM passes", () => {
    expect(friendsRumGateMessage(FRIENDS_FIREBASE_RUM, "host")).toBeNull();
  });

  test("LOKALT RUM fails with clear friends message", () => {
    const msg = friendsRumGateMessage(FRIENDS_LOKALT_RUM, "host");
    expect(msg).toMatch(/Friends gate FAILED \(host\)/);
    expect(msg).toMatch(/LOKALT RUM/);
    expect(msg).toMatch(/local Map fiction/);
    expect(msg).toMatch(/FIREBASE RUM/);
  });

  test("other labels fail clearly", () => {
    const msg = friendsRumGateMessage("INGET MOLN", "guest");
    expect(msg).toMatch(/Friends gate FAILED \(guest\)/);
    expect(msg).toMatch(/INGET MOLN/);
  });

  test("roomNetwork rtdb passes; local/null fail with LOKALT hint", () => {
    expect(friendsRoomNetworkGateMessage("rtdb", "host")).toBeNull();
    expect(friendsRoomNetworkGateMessage("local", "host")).toMatch(/LOKALT RUM/);
    expect(friendsRoomNetworkGateMessage(null, "guest")).toMatch(/expected rtdb/);
  });

  test("missing Firebase in CI fails hard (no skip wording)", () => {
    const msg = friendsFirebaseMissingMessage(false, { CI: "true" });
    expect(msg).toMatch(/Friends CI gate FAILED/);
    expect(msg).toMatch(/LOKALT RUM/);
    expect(msg).toMatch(/\.env\.example/);
  });

  test("missing Firebase locally suggests copy env", () => {
    const msg = friendsFirebaseMissingMessage(false, {});
    expect(msg).toMatch(/copy \.env\.example/);
    expect(friendsFirebaseMissingMessage(true, { CI: "true" })).toBeNull();
  });
});
