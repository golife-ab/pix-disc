import { isAtStrokeCap } from "@/game/sim/scoring";
import { distanceCm, type Point } from "@/game/sim/throwgate";

/**
 * PDGA 802.02 order of play, as used by PixDisc:
 * A. First tee: roster / scorecard order (online lobby may shuffle `teeOrder`).
 * B. Later tees: lowest score on the previous hole first; ties keep that hole’s tee order.
 * C. After every player has a rest lie off the tee: furthest from the basket (away).
 *    Equal distance: the lie that was established first (disc came to rest first).
 * D. Another throw from the same lie (water) — that player stays next.
 * E/F. Marker is advisory. Throws are not locked to the marker (PixDisc).
 *
 * Lie and away order update when the disc stops (`updateLie` / `resolvePlayerThrow`),
 * not while it is in the air. Online: send the throw, replay flight locally, then resolve.
 */
export type PlayerInHole = {
  id: string;
  name: string;
  lie: Point;
  complete: boolean;
  strokes: number;
  /** Drive has left the hand on this hole. */
  teed: boolean;
  /** Disc is in the air; established lie is unchanged until it stops. */
  inFlight: boolean;
  /** Monotonic stamp when the current rest lie was established. 0 = still the tee. */
  lieEstablishedSeq: number;
  /** PDGA 802.02.D: rethrow / water from the same lie. */
  sameLieRethrow: boolean;
};

export type GroupHoleState = {
  players: PlayerInHole[];
  activePlayerId: string;
  basket: Point;
  par: number;
  /** Throwing order on this hole’s tee (player ids). */
  teeOrder: string[];
  lieClock: number;
};

export type CreateGroupOptions = {
  /** Stable ids for online. Default `p0`, `p1`, … */
  playerIds?: string[];
  /** Tee order as ids. Default roster order (802.02.A). Lobby may shuffle. */
  teeOrder?: string[];
};

export type PenaltyOptions = {
  /** Water / abandoned throw: next shot is from the same lie (802.02.D). */
  sameLie?: boolean;
};

function freshPlayer(id: string, name: string, tee: Point): PlayerInHole {
  return {
    id,
    name,
    lie: { ...tee },
    complete: false,
    strokes: 0,
    teed: false,
    inFlight: false,
    lieEstablishedSeq: 0,
    sameLieRethrow: false,
  };
}

function firstInTeeOrder(players: PlayerInHole[], teeOrder: string[]): string | null {
  const ids = new Set(players.map((player) => player.id));
  for (const id of teeOrder) {
    if (ids.has(id)) return id;
  }
  return players[0]?.id ?? null;
}

function awayPlayerId(players: PlayerInHole[], basket: Point): string | null {
  let bestId: string | null = null;
  let bestDistance = -1;
  let bestSeq = Infinity;
  for (const player of players) {
    const distance = Math.round(distanceToBasket(player, basket));
    if (distance > bestDistance || (distance === bestDistance && player.lieEstablishedSeq < bestSeq)) {
      bestDistance = distance;
      bestSeq = player.lieEstablishedSeq;
      bestId = player.id;
    }
  }
  return bestId;
}

/** Start a hole for named players at the tee. First name is the hot-seat seat. */
export function createGroup(
  names: string[],
  tee: Point,
  basket: Point,
  par: number,
  options: CreateGroupOptions = {},
): GroupHoleState {
  if (names.length === 0) {
    throw new Error("createGroup requires at least one player name");
  }
  if (options.playerIds && options.playerIds.length !== names.length) {
    throw new Error("createGroup playerIds must match names");
  }
  const players: PlayerInHole[] = names.map((name, index) =>
    freshPlayer(options.playerIds?.[index] ?? `p${index}`, name, tee),
  );
  const ids = players.map((player) => player.id);
  if (new Set(ids).size !== ids.length) {
    throw new Error("createGroup playerIds must be unique");
  }
  const teeOrder = options.teeOrder ?? ids;
  if (teeOrder.length !== ids.length || new Set(teeOrder).size !== teeOrder.length) {
    throw new Error("createGroup teeOrder must list each player id once");
  }
  if (teeOrder.some((id) => !ids.includes(id))) {
    throw new Error("createGroup teeOrder must list each player id once");
  }
  return {
    players,
    activePlayerId: players[0]!.id,
    basket: { ...basket },
    par,
    teeOrder: [...teeOrder],
    lieClock: 0,
  };
}

/** Fas 7 lobby: shuffle first-hole tee ids. Inject `random` in tests. */
export function shuffleTeeOrder(ids: string[], random: () => number = Math.random): string[] {
  const next = [...ids];
  for (let i = next.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    const tmp = next[i]!;
    next[i] = next[j]!;
    next[j] = tmp;
  }
  return next;
}

/** PDGA 802.02.B: lowest previous-hole score first; ties keep previous tee order. */
export function nextHoleTeeOrder(previous: GroupHoleState): string[] {
  const rank = new Map(previous.teeOrder.map((id, index) => [id, index]));
  return [...previous.players]
    .sort((a, b) => {
      if (a.strokes !== b.strokes) return a.strokes - b.strokes;
      return (rank.get(a.id) ?? 0) - (rank.get(b.id) ?? 0);
    })
    .map((player) => player.id);
}

/** Same roster, new tee; tee order from the hole just finished. */
export function startNextHole(
  previous: GroupHoleState,
  tee: Point,
  basket: Point,
  par: number,
): GroupHoleState {
  const teeOrder = nextHoleTeeOrder(previous);
  const players = previous.players.map((player) => freshPlayer(player.id, player.name, tee));
  const seated = players.some((player) => player.id === previous.activePlayerId);
  return {
    players,
    activePlayerId: seated ? previous.activePlayerId : players[0]!.id,
    basket: { ...basket },
    par,
    teeOrder,
    lieClock: 0,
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
 * Turn marker (advisory). Furthest incomplete rest lie once everyone has teed;
 * until then, `teeOrder`. Null when the hole is done.
 */
export function turnPlayerId(state: GroupHoleState): string | null {
  const active = state.players.filter((player) => !player.complete);
  if (active.length === 0) return null;

  const rethrow = active.filter((player) => player.sameLieRethrow);
  if (rethrow.length > 0) {
    return firstInTeeOrder(rethrow, state.teeOrder);
  }

  const stillOnTee = active.filter((player) => player.lieEstablishedSeq === 0);
  if (stillOnTee.length > 0) {
    return firstInTeeOrder(stillOnTee, state.teeOrder);
  }

  return awayPlayerId(active, state.basket);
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
    return { ...player, complete: true, inFlight: false };
  }
  return player;
}

/**
 * Disc left the hand: stroke, still the previous lie until it stops.
 * Anyone may throw; not locked to the turn marker.
 */
export function recordPlayerThrow(state: GroupHoleState, playerId: string): GroupHoleState {
  return mapPlayer(state, playerId, (player) => {
    if (player.complete || player.inFlight) return player;
    return finishIfCapped(
      {
        ...player,
        strokes: player.strokes + 1,
        teed: true,
        inFlight: true,
        sameLieRethrow: false,
      },
      state.par,
    );
  });
}

/** Online-facing name for `recordPlayerThrow`. */
export function startPlayerThrow(state: GroupHoleState, playerId: string): GroupHoleState {
  return recordPlayerThrow(state, playerId);
}

/** Shared online stamp so every client ranks equal-distance away the same way. */
export type LieResolveOptions = {
  lieEstablishedAt?: string;
};

function lieSeqFromOptions(state: GroupHoleState, options?: LieResolveOptions): number {
  if (options?.lieEstablishedAt) {
    const parsed = Date.parse(options.lieEstablishedAt);
    if (Number.isFinite(parsed)) return parsed;
  }
  return state.lieClock + 1;
}

/** Disc came to rest: establishes the lie used for away order. */
export function resolvePlayerThrow(
  state: GroupHoleState,
  playerId: string,
  lie: Point,
  options?: LieResolveOptions,
): GroupHoleState {
  return updateLie(state, playerId, lie, options);
}

/** OB or water: one extra penalty stroke for that player. */
export function recordPlayerPenalty(
  state: GroupHoleState,
  playerId: string,
  options: PenaltyOptions = {},
): GroupHoleState {
  return mapPlayer(state, playerId, (player) => {
    if (player.complete) return player;
    return finishIfCapped(
      {
        ...player,
        strokes: player.strokes + 1,
        inFlight: false,
        sameLieRethrow: options.sameLie === true,
      },
      state.par,
    );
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
    return { ...player, complete: true, inFlight: false, sameLieRethrow: false };
  });
}

export function allComplete(state: GroupHoleState): boolean {
  return state.players.every((player) => player.complete);
}

/** Next tee throw stays closed until every player finished the hole. */
export function canStartNextHole(state: GroupHoleState): boolean {
  return allComplete(state);
}

export function playFromBank(state: GroupHoleState, playerId: string, lie: Point, options?: LieResolveOptions) {
  const player = state.players.find(p => p.id === playerId);
  if (!player?.sameLieRethrow || player.complete) return state;
  // Water already cost a stroke at landing. Only the lie and away order change.
  const next = mapPlayer(state, playerId, p => ({ ...p, sameLieRethrow: false }));
  return updateLie(next, playerId, lie, options);
}

export function updateLie(
  state: GroupHoleState,
  playerId: string,
  lie: Point,
  options?: LieResolveOptions,
): GroupHoleState {
  const player = state.players.find((entry) => entry.id === playerId);
  if (!player || player.complete) return state;
  if (player.sameLieRethrow) {
    return mapPlayer(state, playerId, (entry) => ({
      ...entry,
      lie: { ...lie },
      inFlight: false,
    }));
  }
  const lieEstablishedSeq = lieSeqFromOptions(state, options);
  const next = mapPlayer(state, playerId, (entry) => ({
    ...entry,
    lie: { ...lie },
    inFlight: false,
    teed: true,
    lieEstablishedSeq,
  }));
  return next === state
    ? state
    : { ...next, lieClock: Math.max(state.lieClock, lieEstablishedSeq) };
}
