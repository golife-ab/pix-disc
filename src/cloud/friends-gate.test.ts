import { describe, expect, test } from "vitest";
import {
  FRIENDS_FIREBASE_RUM,
  FRIENDS_LOKALT_RUM,
  friendsFirebaseMissingMessage,
  friendsRoomNetworkGateMessage,
  friendsRumGateMessage,
} from "@/cloud/friends-gate";
import { LOBBY_LABEL_LOCAL, LOBBY_LABEL_ONLINE } from "@/game/sim/lobby-status";

describe("friends-gate", () => {
  test("ONLINE RUM passes", () => {
    expect(FRIENDS_FIREBASE_RUM).toBe(LOBBY_LABEL_ONLINE);
    expect(friendsRumGateMessage(FRIENDS_FIREBASE_RUM, "host")).toBeNull();
  });

  test("BARA DENNA FLIK fails with clear friends message", () => {
    expect(FRIENDS_LOKALT_RUM).toBe(LOBBY_LABEL_LOCAL);
    const msg = friendsRumGateMessage(FRIENDS_LOKALT_RUM, "host");
    expect(msg).toMatch(/Friends gate FAILED \(host\)/);
    expect(msg).toMatch(/BARA DENNA FLIK/);
    expect(msg).toMatch(/local Map fiction/);
    expect(msg).toMatch(/ONLINE RUM/);
  });

  test("other labels fail clearly", () => {
    const msg = friendsRumGateMessage("ONLINE SAKNAS", "guest");
    expect(msg).toMatch(/Friends gate FAILED \(guest\)/);
    expect(msg).toMatch(/ONLINE SAKNAS/);
  });

  test("roomNetwork rtdb passes; local/null fail with local-tab hint", () => {
    expect(friendsRoomNetworkGateMessage("rtdb", "host")).toBeNull();
    expect(friendsRoomNetworkGateMessage("local", "host")).toMatch(/BARA DENNA FLIK/);
    expect(friendsRoomNetworkGateMessage(null, "guest")).toMatch(/expected rtdb/);
  });

  test("missing Firebase in CI fails hard (no skip wording)", () => {
    const msg = friendsFirebaseMissingMessage(false, { CI: "true" });
    expect(msg).toMatch(/Friends CI gate FAILED/);
    expect(msg).toMatch(/BARA DENNA FLIK/);
    expect(msg).toMatch(/\.env\.example/);
  });

  test("missing Firebase locally suggests copy env", () => {
    const msg = friendsFirebaseMissingMessage(false, {});
    expect(msg).toMatch(/copy \.env\.example/);
    expect(friendsFirebaseMissingMessage(true, { CI: "true" })).toBeNull();
  });
});
