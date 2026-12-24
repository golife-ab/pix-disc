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

/** Åtta väderstreck. Skärm: +x öster, +y söder. */
export type WindCompass =
  | "STILLA"
  | "NORR"
  | "NORDÖST"
  | "ÖSTER"
  | "SYDÖST"
  | "SÖDER"
  | "SYDVÄST"
  | "VÄSTER"
  | "NORDVÄST";

const COMPASS: readonly Exclude<WindCompass, "STILLA">[] = [
  "NORR",
  "NORDÖST",
  "ÖSTER",
  "SYDÖST",
  "SÖDER",
  "SYDVÄST",
  "VÄSTER",
  "NORDVÄST",
];

export function windStrength(wind: WindVec): number {
  const clamped = clampWind(wind);
  return Math.round(Math.hypot(clamped.x, clamped.y));
}

/** Vart discen trycks. STILLA när vektorn är noll. */
export function windToward(wind: WindVec): WindCompass {
  const clamped = clampWind(wind);
  if (clamped.x === 0 && clamped.y === 0) return "STILLA";
  const deg = ((Math.atan2(clamped.x, -clamped.y) * 180) / Math.PI + 360) % 360;
  return COMPASS[Math.round(deg / 45) % 8]!;
}

/** Svensk HUD-rad: styrka och riktning discen driver. */
export function windHudLabel(wind: WindVec): string {
  const toward = windToward(wind);
  switch (toward) {
    case "STILLA":
      return "VIND STILLA";
    case "NORR":
    case "NORDÖST":
    case "ÖSTER":
    case "SYDÖST":
    case "SÖDER":
    case "SYDVÄST":
    case "VÄSTER":
    case "NORDVÄST":
      return `VIND ${windStrength(wind)} MOT ${toward}`;
    default: {
      const _exhaustive: never = toward;
      throw new Error(`Okänt väderstreck: ${_exhaustive}`);
    }
  }
}
