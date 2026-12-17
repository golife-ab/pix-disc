import {
  canStartNextHole,
  createGroup,
  setActivePlayer,
  startNextHole,
  type GroupHoleState,
} from "@/game/sim/group";
import type { HoleState } from "@/game/sim/hole";
import type { Point } from "@/game/sim/throwgate";

/** Per-player Phaser runtime that is swapped on hot-seat switch. */
export type PlayerRuntime = {
  discCm: Point;
  discInBasket: boolean;
  obMark: Point | null;
  obRetrieved: boolean;
  previousLie: Point;
  playerX: number;
  playerY: number;
  bagSlot: number;
  holding: boolean;
};

export function createPlayerRuntime(teeCm: Point, bagSlot = 2): PlayerRuntime {
  return {
    discCm: { ...teeCm },
    discInBasket: false,
    obMark: null,
    obRetrieved: true,
    previousLie: { ...teeCm },
    playerX: teeCm.x,
    playerY: teeCm.y,
    bagSlot,
    holding: true,
  };
}

export function cloneRuntime(runtime: PlayerRuntime): PlayerRuntime {
  return {
    discCm: { ...runtime.discCm },
    discInBasket: runtime.discInBasket,
    obMark: runtime.obMark ? { ...runtime.obMark } : null,
    obRetrieved: runtime.obRetrieved,
    previousLie: { ...runtime.previousLie },
    playerX: runtime.playerX,
    playerY: runtime.playerY,
    bagSlot: runtime.bagSlot,
    holding: runtime.holding,
  };
}

/** Lie used for turmarkering: disc position (basket coords when holed out). */
export function lieFromRuntime(runtime: PlayerRuntime): Point {
  return { ...runtime.discCm };
}

export function holeStateFromPlayer(
  strokes: number,
  complete: boolean,
  par: number,
): HoleState {
  return { strokes, complete, par };
}

export function shouldAllowAdvance(group: GroupHoleState): boolean {
  return canStartNextHole(group);
}

/**
 * H toggles a second player named "Gäst".
 * Already 2+ without a lone Gäst guest → no-op.
 */
export function toggleGuestNames(names: string[]): string[] {
  if (names.length === 0) return names;
  if (names.length === 1) return [names[0]!, "Gäst"];
  if (names.length === 2 && names[1] === "Gäst") return [names[0]!];
  return names;
}

/** Group size may change only before the round has progress. */
export function canChangeGroupSize(
  holeIndex: number,
  group: GroupHoleState,
  holesRecorded: number,
): boolean {
  return (
    holeIndex === 0 &&
    holesRecorded === 0 &&
    group.players.every((player) => player.strokes === 0 && !player.complete)
  );
}

export function namesFromGroup(group: GroupHoleState): string[] {
  return group.players.map((player) => player.name);
}

export function renameGroupPlayer(
  group: GroupHoleState,
  playerId: string,
  name: string,
): GroupHoleState {
  return {
    ...group,
    players: group.players.map((player) =>
      player.id === playerId ? { ...player, name } : player,
    ),
  };
}

/** Fresh hole state for the same roster; keeps active seat by index when possible. */
export function recreateGroupAtTee(
  names: string[],
  tee: Point,
  basket: Point,
  par: number,
  previousActiveId?: string,
  previousHole?: GroupHoleState,
  playerIds?: string[],
): GroupHoleState {
  const sameRoster =
    previousHole !== undefined &&
    previousHole.players.length === names.length &&
    previousHole.players.every((player, index) => {
      if (playerIds && player.id !== playerIds[index]) return false;
      return player.name === names[index];
    });
  if (sameRoster && previousHole) {
    const next = startNextHole(previousHole, tee, basket, par);
    if (!previousActiveId) return next;
    return setActivePlayer(next, previousActiveId);
  }
  const group = createGroup(names, tee, basket, par, { playerIds });
  if (!previousActiveId) return group;
  if (group.players.some((player) => player.id === previousActiveId)) {
    return setActivePlayer(group, previousActiveId);
  }
  const match = /^p(\d+)$/.exec(previousActiveId);
  if (!match) return group;
  const index = Number(match[1]);
  const seated = group.players[index];
  if (!seated) return group;
  return { ...group, activePlayerId: seated.id };
}

export function freshRuntimesForGroup(
  group: GroupHoleState,
  teeCm: Point,
  bagSlot = 2,
): Map<string, PlayerRuntime> {
  const runtimes = new Map<string, PlayerRuntime>();
  for (const player of group.players) {
    runtimes.set(player.id, createPlayerRuntime(teeCm, bagSlot));
  }
  return runtimes;
}
