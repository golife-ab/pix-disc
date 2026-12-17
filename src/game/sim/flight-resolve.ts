import type { Flight } from "@/game/sim/flight";
import {
  recordPlayerBasket,
  recordPlayerPenalty,
  resolvePlayerThrow,
  type GroupHoleState,
} from "@/game/sim/group";
import type { Point } from "@/game/sim/throwgate";

/** Runtime fields updated when a disc comes to rest (local or remote replay). */
export type FlightRest = {
  group: GroupHoleState;
  discCm: Point;
  obMark: Point | null;
  obRetrieved: boolean;
  discInBasket: boolean;
  waterFlash: boolean;
};

/**
 * Apply a finished flight to group state. Lie / away order update here (on stop),
 * not while the disc is in the air.
 */
export function resolveFlightRest(
  group: GroupHoleState,
  playerId: string,
  flight: Flight,
  previousLie: Point,
  basketCm: Point,
): FlightRest {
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
      return {
        group: resolvePlayerThrow(penalized, playerId, flight.landing),
        discCm: { ...flight.landing },
        obMark: flight.obCrossing ? { ...flight.obCrossing } : null,
        obRetrieved: false,
        discInBasket: false,
        waterFlash: false,
      };
    }
    case "water": {
      const penalized = recordPlayerPenalty(group, playerId, { sameLie: true });
      return {
        group: resolvePlayerThrow(penalized, playerId, previousLie),
        discCm: { ...previousLie },
        obMark: null,
        obRetrieved: true,
        discInBasket: false,
        waterFlash: true,
      };
    }
    case "tree":
    case "ground":
      return {
        group: resolvePlayerThrow(group, playerId, flight.landing),
        discCm: { ...flight.landing },
        obMark: null,
        obRetrieved: true,
        discInBasket: false,
        waterFlash: false,
      };
    default: {
      const _exhaustive: never = flight.outcome;
      throw new Error(`Okänt utfall: ${_exhaustive}`);
    }
  }
}
