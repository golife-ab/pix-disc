export const ACHIEVEMENT_KEY = "pixdisc.achievements";

export const ACHIEVEMENT_IDS = [
  "ace",
  "birdie",
  "finish_front9",
  "finish_skog",
  "finish_back18",
  "tree_stop",
  "windy_drive",
] as const;

export type AchievementId = (typeof ACHIEVEMENT_IDS)[number];

export const ACHIEVEMENT_LABELS: Record<AchievementId, string> = {
  ace: "ESS",
  birdie: "BIRDIE",
  finish_front9: "FRONT9 KLAR",
  finish_skog: "SKOG KLAR",
  finish_back18: "10–27 KLAR",
  tree_stop: "TRÄDSTOPP",
  windy_drive: "VINDKAST",
};

export type AchievementStore = {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
};

function isAchievementId(value: string): value is AchievementId {
  return (ACHIEVEMENT_IDS as readonly string[]).includes(value);
}

export function loadAchievements(store: AchievementStore): AchievementId[] {
  const raw = store.getItem(ACHIEVEMENT_KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((id): id is AchievementId => typeof id === "string" && isAchievementId(id));
  } catch {
    return [];
  }
}

export function saveAchievements(store: AchievementStore, unlocked: readonly AchievementId[]): void {
  store.setItem(ACHIEVEMENT_KEY, JSON.stringify([...unlocked]));
}

export function unlockAchievements(
  current: readonly AchievementId[],
  candidates: readonly AchievementId[],
): { next: AchievementId[]; freshly: AchievementId[] } {
  const have = new Set(current);
  const freshly: AchievementId[] = [];
  for (const id of candidates) {
    if (have.has(id)) continue;
    have.add(id);
    freshly.push(id);
  }
  return { next: [...have], freshly };
}

export function achievementsFromThrow(input: {
  outcome: string;
  wind: { x: number; y: number };
  power: number;
}): AchievementId[] {
  const out: AchievementId[] = [];
  if (input.outcome === "tree") out.push("tree_stop");
  if (input.power >= 70 && (Math.abs(input.wind.x) >= 2 || Math.abs(input.wind.y) >= 2)) {
    out.push("windy_drive");
  }
  return out;
}

export function achievementsFromHole(input: {
  strokes: number;
  par: number;
  basket: boolean;
}): AchievementId[] {
  if (!input.basket) return [];
  const out: AchievementId[] = [];
  if (input.strokes === 1) out.push("ace");
  if (input.strokes < input.par) out.push("birdie");
  return out;
}

export function achievementsFromRound(courseId: string): AchievementId[] {
  switch (courseId) {
    case "jarva-front9":
      return ["finish_front9"];
    case "skogsbana":
      return ["finish_skog"];
    case "jarva-back18":
      return ["finish_back18"];
    default:
      return [];
  }
}
