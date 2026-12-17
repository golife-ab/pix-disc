import { isAtStrokeCap } from "@/game/sim/scoring";
import { distanceCm, type Point } from "@/game/sim/throwgate";

export type PlayerInHole = {
  id: string;
  name: string;
  lie: Point;
  complete: boolean;
  strokes: number;
};

export type GroupHoleState = {
  players: PlayerInHole[];
  activePlayerId: string;
  basket: Point;
  par: number;
};

/** Start a hole for named players at the tee. First name is active. */
export function createGroup(
  names: string[],
  tee: Point,
  basket: Point,
  par: number,
): GroupHoleState {
  if (names.length === 0) {
    throw new Error("createGroup requires at least one player name");
  }
  const players: PlayerInHole[] = names.map((name, index) => ({
    id: `p${index}`,
    name,
    lie: { ...tee },
    complete: false,
    strokes: 0,
  }));
  return {
    players,
    activePlayerId: players[0]!.id,
    basket: { ...basket },
    par,
  };
}

/** Hot-seat: choose who the keyboard controls. Unknown id is a no-op. */
export function setActivePlayer(state: GroupHoleState, playerId: string): GroupHoleState {
  if (!state.players.some((player) => player.id === playerId)) return state;
  if (state.activePlayerId === playerId) return state;
  return { ...state, activePlayerId: playerId };
}

/** Hot-seat: cycle controlled player in group order (wraps). */
export function cycleActivePlayer(state: GroupHoleState): GroupHoleState {
  const index = state.players.findIndex((player) => player.id === state.activePlayerId);
  const next = state.players[(index + 1) % state.players.length];
  return setActivePlayer(state, next!.id);
}

export function distanceToBasket(player: PlayerInHole, basket: Point): number {
  return distanceCm(player.lie, basket);
}

/**
 * Turn marker: furthest incomplete player from the basket.
 * Ties go to the earlier player in group order.
 * Returns null when everyone is done.
 */
export function turnPlayerId(state: GroupHoleState): string | null {
  let bestId: string | null = null;
  let bestDistance = -1;
  for (const player of state.players) {
    if (player.complete) continue;
    const distance = distanceToBasket(player, state.basket);
    if (distance > bestDistance) {
      bestDistance = distance;
      bestId = player.id;
    }
  }
  return bestId;
}

function mapPlayer(
  state: GroupHoleState,
  playerId: string,
  update: (player: PlayerInHole) => PlayerInHole,
): GroupHoleState {
  let changed = false;
  const players = state.players.map((player) => {
    if (player.id !== playerId) return player;
    const next = update(player);
    if (next !== player) changed = true;
    return next;
  });
  return changed ? { ...state, players } : state;
}

function finishIfCapped(player: PlayerInHole, par: number): PlayerInHole {
  if (!player.complete && isAtStrokeCap(player.strokes, par)) {
    return { ...player, complete: true };
  }
  return player;
}

/** One throw for a player. Anyone may throw; not locked to turn marker. */
export function recordPlayerThrow(state: GroupHoleState, playerId: string): GroupHoleState {
  return mapPlayer(state, playerId, (player) => {
    if (player.complete) return player;
    return finishIfCapped({ ...player, strokes: player.strokes + 1 }, state.par);
  });
}

/** OB or water: one extra penalty stroke for that player. */
export function recordPlayerPenalty(state: GroupHoleState, playerId: string): GroupHoleState {
  return mapPlayer(state, playerId, (player) => {
    if (player.complete) return player;
    return finishIfCapped({ ...player, strokes: player.strokes + 1 }, state.par);
  });
}

/** Disc in basket locks that player’s hole. */
export function recordPlayerBasket(state: GroupHoleState, playerId: string): GroupHoleState {
  return markComplete(state, playerId);
}

/** Mark a player complete on this hole (basket or stroke cap). */
export function markComplete(state: GroupHoleState, playerId: string): GroupHoleState {
  return mapPlayer(state, playerId, (player) => {
    if (player.complete) return player;
    return { ...player, complete: true };
  });
}

export function allComplete(state: GroupHoleState): boolean {
  return state.players.every((player) => player.complete);
}

/** Next tee throw stays closed until every player finished the hole. */
export function canStartNextHole(state: GroupHoleState): boolean {
  return allComplete(state);
}

export function updateLie(
  state: GroupHoleState,
  playerId: string,
  lie: Point,
): GroupHoleState {
  return mapPlayer(state, playerId, (player) => {
    if (player.complete) return player;
    return { ...player, lie: { ...lie } };
  });
}
