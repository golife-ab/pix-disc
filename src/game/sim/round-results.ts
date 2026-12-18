import {
  asCourseChoice,
  COURSE_LABELS,
  type CourseChoice,
  type LaunchConfig,
} from "@/game/sim/lobby";
import {
  toPar,
  totalStrokes,
  type PersonalBest,
  type RoundScorecard,
} from "@/game/sim/scorecard";

export type ResultsLaunch = {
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
  scorecard: RoundScorecard;
  klirrEarned: number;
  xpEarned?: number;
  personalBest: PersonalBest | null;
  playerName: string;
  launch: LaunchConfig | undefined;
}): ResultsLaunch {
  const courseId = asCourseChoice(input.scorecard.courseId);
  return {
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
