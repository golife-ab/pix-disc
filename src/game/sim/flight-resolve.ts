import type { Flight } from "@/game/sim/flight";
import {
  recordPlayerBasket,
  recordPlayerPenalty,
  resolvePlayerThrow,
  type GroupHoleState,
  type LieResolveOptions,
} from "@/game/sim/group";
import type { Point } from "@/game/sim/throwgate";
import { clampToWalkBounds, type WalkBounds } from "@/game/sim/walkbounds";

/** Runtime fields updated when a disc comes to rest (local or remote replay). */
export type FlightRest = {
  group: GroupHoleState;
  discCm: Point;
  obMark: Point | null;
  obRetrieved: boolean;
  discInBasket: boolean;
  waterFlash: boolean;
};

export type FlightRestOptions = LieResolveOptions & {
  walkBounds?: WalkBounds;
};

/**
 * Apply a finished flight to group state. Lie / away order update here (on stop),
 * not while the disc is in the air.
 *
 * When `walkBounds` is set, landing and OB marks snap inside the walkable field
 * so the player can always reach the lie (hard throws otherwise soft-lock).
 * Online: pass `lieEstablishedAt` (throw `at`) so away order matches across clients.
 */
export function resolveFlightRest(
  group: GroupHoleState,
  playerId: string,
  flight: Flight,
  previousLie: Point,
  basketCm: Point,
  options?: FlightRestOptions,
): FlightRest {
  const walkBounds = options?.walkBounds;
  const lieOpts: LieResolveOptions | undefined = options?.lieEstablishedAt
    ? { lieEstablishedAt: options.lieEstablishedAt }
    : undefined;
  const lie = (point: Point): Point =>
    walkBounds ? clampToWalkBounds(point, walkBounds) : { ...point };

  switch (flight.outcome) {
    case "basket":
      return {
        group: recordPlayerBasket(group, playerId),
        discCm: { ...basketCm },
        obMark: null,
        obRetrieved: true,
        discInBasket: true,
        waterFlash: false,
      };
    case "ob": {
      const penalized = recordPlayerPenalty(group, playerId);
      const discCm = lie(flight.landing);
      const obMark = flight.obCrossing ? lie(flight.obCrossing) : null;
      return {
        group: resolvePlayerThrow(penalized, playerId, discCm, lieOpts),
        discCm,
        obMark,
        obRetrieved: false,
        discInBasket: false,
        waterFlash: false,
      };
    }
    case "water": {
      const penalized = recordPlayerPenalty(group, playerId, { sameLie: true });
      const discCm = lie(previousLie);
      return {
        group: resolvePlayerThrow(penalized, playerId, discCm, lieOpts),
        discCm,
        obMark: null,
        obRetrieved: true,
        discInBasket: false,
        waterFlash: true,
      };
    }
    case "tree":
    case "ground": {
      const discCm = lie(flight.landing);
      return {
        group: resolvePlayerThrow(group, playerId, discCm, lieOpts),
        discCm,
        obMark: null,
        obRetrieved: true,
        discInBasket: false,
        waterFlash: false,
      };
    }
    default: {
      const _exhaustive: never = flight.outcome;
      throw new Error(`Okänt utfall: ${_exhaustive}`);
    }
  }
}
