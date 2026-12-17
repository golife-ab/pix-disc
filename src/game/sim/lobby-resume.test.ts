import { describe, expect, test } from "vitest";
import { createLocalLobbyBackend } from "@/cloud/lobby-local";
import { createLobbyState } from "@/game/sim/lobby";
import {
  applyLobbyResume,
  lobbyResumeHome,
  lobbyResumeRoom,
} from "@/game/sim/lobby-resume";

describe("lobby-resume", () => {
  test("home resume clears room", async () => {
    const backend = createLocalLobbyBackend();
    const room = await backend.create({
      hostUid: "u1",
      hostName: "Anton",
      courseId: "practice",
      code: "ABCD",
    });
    const seated = { ...createLobbyState("Anton", "u1"), screen: "room" as const, room };
    const next = await applyLobbyResume(seated, lobbyResumeHome(), backend);
    expect(next.screen).toBe("home");
    expect(next.room).toBeNull();
  });

  test("room resume rejoins and resets status to lobby", async () => {
    const backend = createLocalLobbyBackend();
    const created = await backend.create({
      hostUid: "u1",
      hostName: "Anton",
      courseId: "jarva-front9",
      code: "K7PM",
    });
    await backend.patch({ ...created, status: "playing" });

    const state = createLobbyState("Anton", "u1");
    const next = await applyLobbyResume(state, lobbyResumeRoom("k7pm"), backend);
    expect(next.screen).toBe("room");
    expect(next.room?.code).toBe("K7PM");
    expect(next.room?.status).toBe("lobby");
    expect(next.room?.host).toBe(true);
  });

  test("missing room lands home with join error", async () => {
    const backend = createLocalLobbyBackend();
    const next = await applyLobbyResume(
      createLobbyState("Anton", "u1"),
      lobbyResumeRoom("ZZZZ"),
      backend,
    );
    expect(next.screen).toBe("home");
    expect(next.joinError).toBeTruthy();
  });
});
