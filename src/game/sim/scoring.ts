/** OB and water each add one penalty stroke. */
export function penaltyStroke(strokes: number): number {
  return strokes + 1;
}

/** Max strokes on a hole is par + 4. */
export function maxStrokes(par: number): number {
  return par + 4;
}

export function isAtStrokeCap(strokes: number, par: number): boolean {
  return strokes >= maxStrokes(par);
}
