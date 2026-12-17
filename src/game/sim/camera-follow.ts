import { distanceCm, type Point } from "@/game/sim/throwgate";

export type CameraFollowTarget = "player" | "disc";

/**
 * Start following the disc once it has left the thrower's immediate area.
 * Short putts that stay close keep the camera on the player.
 */
export const DISC_FOLLOW_START_CM = 600;

export function cameraFollowTarget(input: {
  localDiscInFlight: boolean;
  player: Point;
  disc: Point;
  followingDisc: boolean;
}): CameraFollowTarget {
  if (!input.localDiscInFlight) return "player";
  if (input.followingDisc) return "disc";
  if (distanceCm(input.player, input.disc) >= DISC_FOLLOW_START_CM) return "disc";
  return "player";
}
