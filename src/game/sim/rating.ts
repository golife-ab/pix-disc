/** Default base rating for Course 1 (Järva Front9). Par on that course = 900. */
export const COURSE_BASE_RATING = 900;

const ROUND_RATING_MIN = 600;
const ROUND_RATING_MAX = 1100;
const POINTS_PER_STROKE = 16;
const MIN_ROUNDS_FOR_RATING = 3;
const RATING_WINDOW = 8;

export type PlayerRating =
  | { status: "unranked" }
  | { status: "rated"; rating: number };

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/**
 * Round rating from course base, course par, and total strokes.
 * Formula: clamp(base + (par − strokes) × 16, 600, 1100).
 */
export function roundRating(base: number, coursePar: number, strokes: number): number {
  return clamp(base + (coursePar - strokes) * POINTS_PER_STROKE, ROUND_RATING_MIN, ROUND_RATING_MAX);
}

/**
 * Player rating from recent round ratings (oldest → newest).
 * Unranked below 3 rounds; otherwise average of the latest 8, rounded.
 */
export function playerRating(recentRoundRatings: number[]): PlayerRating {
  if (recentRoundRatings.length < MIN_ROUNDS_FOR_RATING) {
    return { status: "unranked" };
  }
  const window = recentRoundRatings.slice(-RATING_WINDOW);
  const sum = window.reduce((acc, rating) => acc + rating, 0);
  return { status: "rated", rating: Math.round(sum / window.length) };
}
