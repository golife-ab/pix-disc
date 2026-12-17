import type { RoomThrow } from "@/cloud/room-throw";

/**
 * Online throws for a future hole must wait until this client advances.
 * Past-hole throws are ignored; current-hole throws apply immediately.
 */
export type ThrowApplyKind = "apply" | "pending" | "skip";

export function classifyRemoteThrow(
  entry: RoomThrow,
  currentHoleIndex: number,
  youUid: string | null | undefined,
): ThrowApplyKind {
  if (youUid && entry.uid === youUid) return "skip";
  if (entry.holeIndex === currentHoleIndex) return "apply";
  if (entry.holeIndex > currentHoleIndex) return "pending";
  return "skip";
}

/** Pull pending throws for a hole (stable `at` / id order). */
export function takePendingForHole(
  pending: readonly RoomThrow[],
  holeIndex: number,
): { ready: RoomThrow[]; rest: RoomThrow[] } {
  const ready: RoomThrow[] = [];
  const rest: RoomThrow[] = [];
  for (const entry of pending) {
    if (entry.holeIndex === holeIndex) ready.push(entry);
    else rest.push(entry);
  }
  ready.sort((a, b) => a.at.localeCompare(b.at) || a.id.localeCompare(b.id));
  return { ready, rest };
}
