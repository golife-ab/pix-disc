import {
  asCourseChoice,
  COURSE_LABELS,
  type CourseChoice,
  type LaunchConfig,
} from "@/game/sim/lobby";
import {
  emptyScorecard,
  recordHole,
  toPar,
  totalStrokes,
  type PersonalBest,
  type RoundScorecard,
} from "@/game/sim/scorecard";

export type PlayerCard = { id: string; name: string; card: RoundScorecard };
export type Standing = PlayerCard & {
  rank: number;
  prize: "GULD" | "SILVER" | "BRONS" | "TOAPAPPER";
  total: number;
  relative: string;
  you: boolean;
};

// Copy completed scores before the next tee replaces the hole state. A replay
// can resolve the same hole twice, so replace by hole number and key by uid.
export function recordGroupHole(
  cards: PlayerCard[], courseId: string, hole: number, par: number,
  players: readonly { id: string; name: string; strokes: number }[],
): PlayerCard[] {
  return players.map(({ id, name, strokes }) => ({
    id, name,
    card: recordHole(cards.find(p => p.id === id)?.card ?? emptyScorecard(courseId), hole, par, strokes),
  }));
}

export function rankPlayers(cards: PlayerCard[], youId: string): Standing[] {
  const prizes = ["GULD", "SILVER", "BRONS", "TOAPAPPER"] as const;
  const sorted = cards.map(p => ({ ...p, total: totalStrokes(p.card) }))
    .sort((a, b) => a.total - b.total);
  let rank = 1;
  return sorted.map((p, index) => {
    if (p.total !== sorted[index - 1]?.total) rank = index + 1;
    return { ...p, rank, prize: prizes[rank - 1]!, relative: formatToParLabel(toPar(p.card)), you: p.id === youId };
  });
}

export type ResultsLaunch = {
  standings?: Standing[];
  scorecard: RoundScorecard;
  klirrEarned: number;
  xpEarned?: number;
  personalBest: PersonalBest | null;
  playerName: string;
  roomCode: string | null;
  online: boolean;
  courseId: CourseChoice;
};

export type ResultsHoleRow = {
  hole: number;
  strokes: number;
  par: number;
  toParLabel: string;
};

export type ResultsSummary = {
  standings?: Standing[];
  title: string;
  courseLabel: string;
  playerName: string;
  holes: ResultsHoleRow[];
  totalLabel: string;
  toParLabel: string;
  klirrLine: string | null;
  bestLine: string | null;
  hasRoom: boolean;
};

export type ResultsAction = "room" | "leave" | "again";

export function resultsLaunchFromRound(input: {
  standings?: Standing[];
  scorecard: RoundScorecard;
  klirrEarned: number;
  xpEarned?: number;
  personalBest: PersonalBest | null;
  playerName: string;
  launch: LaunchConfig | undefined;
}): ResultsLaunch {
  const courseId = asCourseChoice(input.scorecard.courseId);
  return {
    standings: input.standings,
    scorecard: input.scorecard,
    klirrEarned: input.klirrEarned,
    xpEarned: input.xpEarned,
    personalBest: input.personalBest,
    playerName: input.playerName,
    roomCode: input.launch?.roomCode ?? null,
    online: input.launch?.online === true && Boolean(input.launch.roomCode),
    courseId,
  };
}

export function formatToParLabel(value: number): string {
  if (value === 0) return "E";
  return value > 0 ? `+${value}` : String(value);
}

export function buildResultsSummary(launch: ResultsLaunch): ResultsSummary {
  const total = totalStrokes(launch.scorecard);
  const parDiff = toPar(launch.scorecard);
  const holes: ResultsHoleRow[] = launch.scorecard.holes.map((entry) => ({
    hole: entry.hole,
    strokes: entry.strokes,
    par: entry.par,
    toParLabel: formatToParLabel(entry.strokes - entry.par),
  }));
  const best = launch.personalBest;
  return {
    standings: launch.standings,
    title: "RESULTATTAVLA",
    courseLabel: COURSE_LABELS[launch.courseId],
    playerName: launch.playerName.trim() || "Spelare",
    holes,
    totalLabel: `${total} SLAG`,
    toParLabel: formatToParLabel(parDiff),
    klirrLine: launch.klirrEarned > 0 ? `+${launch.klirrEarned} KLIRR` : null,
    bestLine: best
      ? `BÄSTA ${best.total} (${formatToParLabel(best.toPar)})`
      : null,
    hasRoom: Boolean(launch.roomCode),
  };
}

/** Primary / secondary actions on the resultattavla. */
export function resultsActions(hasRoom: boolean): readonly ResultsAction[] {
  return hasRoom ? ["room", "leave"] : ["again", "leave"];
}

export function resultsActionLabel(action: ResultsAction): string {
  switch (action) {
    case "room":
      return "TILL RUM";
    case "leave":
      return "LÄMNA";
    case "again":
      return "NY RUNDA";
    default: {
      const _exhaustive: never = action;
      throw new Error(`Okänd resultatåtgärd: ${_exhaustive}`);
    }
  }
}

export function resultsActionShortcut(action: ResultsAction): string {
  switch (action) {
    case "room":
      return "R";
    case "leave":
      return "ESC";
    case "again":
      return "SPACE";
    default: {
      const _exhaustive: never = action;
      throw new Error(`Okänd resultatåtgärd: ${_exhaustive}`);
    }
  }
}
