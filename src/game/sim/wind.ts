/** Vindvektor i världsplan (cm-riktning). 0 = stiltje. */
export type WindVec = { x: number; y: number };

export const NO_WIND: WindVec = { x: 0, y: 0 };

/** Max |komponent| så online-kast inte glider isär på galna värden. */
export const WIND_MAX = 20;

/**
 * Hur många FP-centimeter varje vindenhet flyttar discen per 60 Hz-tick.
 * 1 enhet ≈ 0,25 cm/tick → cirka 0,5–1 m sidvind över en vanlig flykt.
 */
export const WIND_FP_PER_UNIT = 64;

export function clampWind(wind: WindVec): WindVec {
  return {
    x: Math.min(WIND_MAX, Math.max(-WIND_MAX, Math.round(wind.x))),
    y: Math.min(WIND_MAX, Math.max(-WIND_MAX, Math.round(wind.y))),
  };
}

/** Fastpunktsdelta (× FP) att lägga på positionen varje tick. */
export function windFpDelta(wind: WindVec): WindVec {
  const clamped = clampWind(wind);
  return {
    x: clamped.x * WIND_FP_PER_UNIT,
    y: clamped.y * WIND_FP_PER_UNIT,
  };
}
