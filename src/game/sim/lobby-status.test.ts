import { describe, expect, test } from "vitest";
import {
  LOBBY_LABEL_LOCAL,
  LOBBY_LABEL_NO_CLOUD,
  LOBBY_LABEL_ONLINE,
  roomNetworkStatusLabel,
  roomStatusLabel,
} from "@/game/sim/lobby-status";

describe("lobby-status copy", () => {
  test("online label is clear Swedish without Firebase jargon", () => {
    expect(LOBBY_LABEL_ONLINE).toBe("ONLINE RUM");
    expect(LOBBY_LABEL_ONLINE).not.toMatch(/FIREBASE/i);
    expect(LOBBY_LABEL_LOCAL).toBe("BARA DENNA FLIK");
    expect(LOBBY_LABEL_NO_CLOUD).toBe("ONLINE SAKNAS");
  });

  test("room status labels explain lobby vs playing", () => {
    expect(roomStatusLabel("lobby")).toBe("VÄNTAR I RUMMET");
    expect(roomStatusLabel("playing")).toBe("SPELAR NU");
  });

  test("room network labels are player-facing", () => {
    expect(roomNetworkStatusLabel("rtdb")).toBe("ONLINE");
    expect(roomNetworkStatusLabel("local")).toBe("BARA DENNA FLIK");
  });
});
