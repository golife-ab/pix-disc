export type Point = { x: number; y: number };

/** "Vid läget" means at most this many centimeters away. */
export const AT_DISC_CM = 150;

export const LIE_COPY = {
  retrieve: "GÅ TILL DISCEN  SPACE HÄMTAR",
  goToMarker: "GÅ TILL MARKERINGEN  SPACE KASTAR",
  atLie: "STÅR VID LÄGET  SPACE KASTAR",
  flashRetrieve: "HÄMTA DISCEN",
  flashMarker: "STÅ VID MARKERINGEN",
  spaceThrow: "KAST",
  spaceRetrieve: "HÄMTA",
} as const;

export function distanceCm(a: Point, b: Point): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return Math.sqrt(dx * dx + dy * dy);
}

/** OB disc must be picked up before the next throw may start. */
export function mustRetrieve(obCrossing: Point | null, retrieved: boolean): boolean {
  return obCrossing !== null && !retrieved;
}

/** Space near the disc in OB picks it up. */
export function canRetrieve(
  player: Point,
  disc: Point,
  obCrossing: Point | null,
  retrieved: boolean,
): boolean {
  return mustRetrieve(obCrossing, retrieved) && distanceCm(player, disc) <= AT_DISC_CM;
}

/**
 * A throw may start only when the player stands at the lie / mini,
 * and only after any OB disc has been retrieved.
 * Picking up the disc does not move this spot.
 */
export function canThrowFrom(
  player: Point,
  disc: Point,
  obCrossing: Point | null = null,
  retrieved = true,
): boolean {
  if (mustRetrieve(obCrossing, retrieved)) return false;
  return distanceCm(player, throwOrigin(disc, obCrossing)) <= AT_DISC_CM;
}

/**
 * Where the next throw launches from: the OB marker if the disc went out,
 * otherwise the rest lie. Holding the disc does not change this.
 */
export function throwOrigin(disc: Point, obCrossing: Point | null): Point {
  return obCrossing ?? disc;
}

/**
 * Mini / lie for the player currently being controlled.
 * Other players' rests are not marked.
 */
export function lieSpotForCurrentPlayer(
  playerId: string,
  currentPlayerId: string,
  disc: Point,
  obCrossing: Point | null,
): Point | null {
  if (playerId !== currentPlayerId) return null;
  return throwOrigin(disc, obCrossing);
}

export function shouldShowLieMarker(input: {
  isCurrentPlayer: boolean;
  complete: boolean;
  discInBasket: boolean;
  inFlight: boolean;
  mustRetrieve: boolean;
}): boolean {
  return (
    input.isCurrentPlayer &&
    !input.complete &&
    !input.discInBasket &&
    !input.inFlight &&
    !input.mustRetrieve
  );
}

export type WalkThrowAction = "retrieve" | "throw" | "blocked";

export function walkThrowAction(
  player: Point,
  disc: Point,
  obCrossing: Point | null,
  retrieved: boolean,
): WalkThrowAction {
  if (canRetrieve(player, disc, obCrossing, retrieved)) return "retrieve";
  if (canThrowFrom(player, disc, obCrossing, retrieved)) return "throw";
  return "blocked";
}

export function lieWalkHint(action: WalkThrowAction): string {
  switch (action) {
    case "retrieve":
      return LIE_COPY.retrieve;
    case "throw":
      return LIE_COPY.atLie;
    case "blocked":
      return LIE_COPY.goToMarker;
    default: {
      const _exhaustive: never = action;
      throw new Error(`Okänt kaststeg: ${_exhaustive}`);
    }
  }
}

export function lieFlash(obPending: boolean): string {
  return obPending ? LIE_COPY.flashRetrieve : LIE_COPY.flashMarker;
}

export function walkSpaceLabel(action: WalkThrowAction): string {
  return action === "retrieve" ? LIE_COPY.spaceRetrieve : LIE_COPY.spaceThrow;
}

/**
 * When a throw from the OB mark starts, clear pending OB so the marker vanishes
 * immediately. Origin is captured before the clear.
 */
export function beginThrowFromOb(
  disc: Point,
  obCrossing: Point | null,
): { origin: Point; obCrossing: null; retrieved: true } {
  return {
    origin: throwOrigin(disc, obCrossing),
    obCrossing: null,
    retrieved: true,
  };
}
