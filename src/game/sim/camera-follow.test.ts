import { describe, expect, test } from "vitest";
import {
  cameraFollowTarget,
  DISC_FOLLOW_START_CM,
} from "@/game/sim/camera-follow";

describe("cameraFollowTarget", () => {
  const player = { x: 0, y: 0 };

  test("följer spelaren när discen inte flyger", () => {
    expect(
      cameraFollowTarget({
        localDiscInFlight: false,
        player,
        disc: { x: DISC_FOLLOW_START_CM + 100, y: 0 },
        followingDisc: false,
      }),
    ).toBe("player");
  });

  test("följer spelaren när egen disc är nära under flykt", () => {
    expect(
      cameraFollowTarget({
        localDiscInFlight: true,
        player,
        disc: { x: DISC_FOLLOW_START_CM - 1, y: 0 },
        followingDisc: false,
      }),
    ).toBe("player");
  });

  test("följer discen när egen disc flyger långt", () => {
    expect(
      cameraFollowTarget({
        localDiscInFlight: true,
        player,
        disc: { x: DISC_FOLLOW_START_CM, y: 0 },
        followingDisc: false,
      }),
    ).toBe("disc");
  });

  test("fortsätter följa discen tills den landar", () => {
    expect(
      cameraFollowTarget({
        localDiscInFlight: true,
        player,
        disc: { x: 10, y: 0 },
        followingDisc: true,
      }),
    ).toBe("disc");
  });

  test("återgår till spelaren när discen landat", () => {
    expect(
      cameraFollowTarget({
        localDiscInFlight: false,
        player,
        disc: { x: DISC_FOLLOW_START_CM + 500, y: 0 },
        followingDisc: true,
      }),
    ).toBe("player");
  });
});
