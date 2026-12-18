import { recordPlayerPenalty, updateLie, type GroupHoleState, type PlayerInHole } from "./group";
import type { Point } from "./throwgate";

export function canRethrow(player: PlayerInHole) {
  return player.teed && !player.inFlight && !player.complete && !player.sameLieRethrow;
}

// Preserve every stroke already booked. The next release is a normal new throw.
export function abandonThrow(group: GroupHoleState, uid: string, origin: Point) {
  const player = group.players.find(p => p.id === uid);
  if (!player || !canRethrow(player)) return group;
  const penalized = recordPlayerPenalty(group, uid, { sameLie: true });
  return updateLie(penalized, uid, origin);
}
