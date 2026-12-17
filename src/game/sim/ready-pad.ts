import type { CourseChoice } from "@/game/sim/lobby";

export type ReadyMember = {
  uid: string;
  name: string;
  ready: boolean;
};

export type ReadyGroup = {
  playerIds: string[];
  names: string[];
  /** Tee order among ready players (stable shuffle from random). */
  firstTeeOrder: string[];
  courseId: CourseChoice;
  allReady: boolean;
  readyCount: number;
  total: number;
};

function shuffleIds(ids: readonly string[], random: () => number): string[] {
  const out = [...ids];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1)) % (i + 1);
    const tmp = out[i]!;
    out[i] = out[j]!;
    out[j] = tmp;
  }
  return out;
}

/**
 * Build the PLAN ready-pad payload from who is present in the klubbhus.
 * `allReady` requires at least one member and every member ready.
 */
export function buildReadyGroup(
  members: readonly ReadyMember[],
  courseId: CourseChoice,
  random: () => number = Math.random,
): ReadyGroup {
  const present = members.filter((m) => m.uid.trim().length > 0);
  const ready = present.filter((m) => m.ready);
  const playerIds = ready.map((m) => m.uid);
  const names = ready.map((m) => m.name.trim() || "SPELARE");
  const allReady = present.length > 0 && ready.length === present.length;
  return {
    playerIds,
    names,
    firstTeeOrder: allReady ? shuffleIds(playerIds, random) : [],
    courseId,
    allReady,
    readyCount: ready.length,
    total: present.length,
  };
}

export function readyPadLabel(group: ReadyGroup, youReady: boolean): string {
  if (group.total === 0) return youReady ? "REDO" : "REDO?";
  if (group.allReady) return `KLARA ${group.readyCount}/${group.total}`;
  return `REDO ${group.readyCount}/${group.total}`;
}

export function togglePadReady(ready: boolean): boolean {
  return !ready;
}
