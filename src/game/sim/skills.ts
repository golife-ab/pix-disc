export const SKILLS = ["distance", "accuracy", "control"] as const;
export type Skill = typeof SKILLS[number];
export type Progress = Record<Skill | "xp", number>;
export const MAX_RANK = 4;
export const INITIAL: Progress = { xp: 0, distance: 0, accuracy: 0, control: 0 };

// The first completed hole unlocks a choice. Subsequent ranks take several holes.
export function earnedPoints(xp: number) {
  return Math.min(MAX_RANK * SKILLS.length, Math.floor(Math.sqrt(xp / 25)));
}

export function remaining(p: Progress) {
  return earnedPoints(p.xp) - p.distance - p.accuracy - p.control;
}

export function upgrade(p: Progress, skill: Skill): Progress {
  if (!remaining(p) || p[skill] >= MAX_RANK) return p;
  return { ...p, [skill]: p[skill] + 1 };
}

export function holeXp(par: number, strokes: number, basket: boolean) {
  return basket ? 25 + Math.max(0, par - strokes) * 10 : 10;
}

export function readProgress(store: Pick<Storage, "getItem">, id: string): Progress {
  try {
    const data = JSON.parse(store.getItem("pixdisc.skills." + id) ?? "null");
    if (!data || !Number.isSafeInteger(data.xp) || data.xp < 0) return INITIAL;
    const { xp, distance, accuracy, control } = data;
    const p = { xp, distance, accuracy, control };
    if (SKILLS.some(key => !Number.isInteger(p[key]) || p[key] < 0 || p[key] > MAX_RANK)) return INITIAL;
    return remaining(p) >= 0 ? p : INITIAL;
  } catch {
    return INITIAL;
  }
}

export function saveProgress(store: Pick<Storage, "setItem">, id: string, p: Progress) {
  store.setItem("pixdisc.skills." + id, JSON.stringify(p));
}

export function powerLimit(p: Progress) {
  return 72 + p.distance * 7;
}

export function aimStep(rank: number, putt = false) {
  return (putt ? [2, 2, 1, 1, 1] : [6, 5, 4, 2, 1])[rank]!;
}

export function angleDivisions(rank: number) {
  return [4, 8, 16, 32, 100][rank]!;
}

// Quantize before publishing. Replay and remote players receive the same release.
// Putts keep full reach and use a finer aim step for the short target.
export function release(p: Progress, putt: boolean, aim: number, power: number, hyzer: number, nose: number, height = 0) {
  const step = aimStep(p.accuracy, putt);
  const divisions = angleDivisions(p.control);
  const angle = (value: number) => Math.round(value * divisions) / divisions;
  return {
    aimDegrees: (Math.round(aim / step) * step + 360) % 360,
    power: putt ? power : Math.round(power * powerLimit(p) / 100),
    height: angle(height),
    nose: angle(nose),
    hyzer: angle(hyzer),
  };
}
