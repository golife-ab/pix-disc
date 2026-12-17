export type HoleState = {
  strokes: number;
  complete: boolean;
};

export function startHole(): HoleState {
  return { strokes: 0, complete: false };
}

/** One throw adds one stroke. No-op after the hole is finished. */
export function recordThrow(state: HoleState): HoleState {
  if (state.complete) return state;
  return { ...state, strokes: state.strokes + 1 };
}

/** Basket finish locks the hole. */
export function recordBasket(state: HoleState): HoleState {
  return { ...state, complete: true };
}
