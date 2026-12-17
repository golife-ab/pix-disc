import { isAtStrokeCap, penaltyStroke } from "@/game/sim/scoring";

export type HoleState = {
  strokes: number;
  complete: boolean;
  par: number;
};

export function startHole(par = 3): HoleState {
  return { strokes: 0, complete: false, par };
}

/** One throw adds one stroke. No-op after the hole is finished. */
export function recordThrow(state: HoleState): HoleState {
  if (state.complete) return state;
  const next = { ...state, strokes: state.strokes + 1 };
  return finishIfCapped(next);
}

/** OB or water: one extra penalty stroke. */
export function recordPenalty(state: HoleState): HoleState {
  if (state.complete) return state;
  return finishIfCapped({ ...state, strokes: penaltyStroke(state.strokes) });
}

/** Basket finish locks the hole. */
export function recordBasket(state: HoleState): HoleState {
  return { ...state, complete: true };
}

function finishIfCapped(state: HoleState): HoleState {
  if (isAtStrokeCap(state.strokes, state.par)) {
    return { ...state, complete: true };
  }
  return state;
}
