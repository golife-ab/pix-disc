export type HoleScore = {
  hole: number;
  par: number;
  strokes: number;
};

export type RoundScorecard = {
  courseId: string;
  holes: HoleScore[];
  finishedAt: string | null;
};

export type PersonalBest = {
  courseId: string;
  total: number;
  toPar: number;
  finishedAt: string;
};

export const BEST_PREFIX = "pixdisc.best.";

export function emptyScorecard(courseId: string): RoundScorecard {
  return { courseId, holes: [], finishedAt: null };
}

export function recordHole(
  card: RoundScorecard,
  hole: number,
  par: number,
  strokes: number,
): RoundScorecard {
  const next = card.holes.filter((entry) => entry.hole !== hole);
  next.push({ hole, par, strokes });
  next.sort((a, b) => a.hole - b.hole);
  return { ...card, holes: next };
}

export function totalStrokes(card: RoundScorecard): number {
  return card.holes.reduce((sum, entry) => sum + entry.strokes, 0);
}

export function totalPar(card: RoundScorecard): number {
  return card.holes.reduce((sum, entry) => sum + entry.par, 0);
}

export function toPar(card: RoundScorecard): number {
  return totalStrokes(card) - totalPar(card);
}

export function finishRound(card: RoundScorecard, finishedAt: string): RoundScorecard {
  return { ...card, finishedAt };
}

export function loadBest(storage: Storage, courseId: string): PersonalBest | null {
  const raw = storage.getItem(BEST_PREFIX + courseId);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as PersonalBest;
  } catch {
    return null;
  }
}

export function saveBestIfBetter(
  storage: Storage,
  card: RoundScorecard,
  finishedAt: string,
): PersonalBest {
  const candidate: PersonalBest = {
    courseId: card.courseId,
    total: totalStrokes(card),
    toPar: toPar(card),
    finishedAt,
  };
  const previous = loadBest(storage, card.courseId);
  if (!previous || candidate.total < previous.total) {
    storage.setItem(BEST_PREFIX + card.courseId, JSON.stringify(candidate));
    return candidate;
  }
  return previous;
}
