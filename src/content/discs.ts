export type DiscStats = {
  speed: number;
  glide: number;
  turn: number;
  fade: number;
};

export type BagDisc = {
  id: "putter" | "mid" | "fairway";
  name: string;
  stats: DiscStats;
};

export const PUTTER: DiscStats = { speed: 2, glide: 3, turn: 0, fade: 1 };
export const MID: DiscStats = { speed: 5, glide: 4, turn: -1, fade: 1 };
export const FAIRWAY: DiscStats = { speed: 7, glide: 5, turn: -1, fade: 2 };

export const STARTER_BAG: readonly BagDisc[] = [
  { id: "putter", name: "PUTTER", stats: PUTTER },
  { id: "mid", name: "MID", stats: MID },
  { id: "fairway", name: "FAIRWAY", stats: FAIRWAY },
] as const;

export function discBySlot(slot: number): BagDisc {
  const index = ((slot % STARTER_BAG.length) + STARTER_BAG.length) % STARTER_BAG.length;
  return STARTER_BAG[index] ?? STARTER_BAG[0]!;
}

export function discById(id: BagDisc["id"]): BagDisc {
  return STARTER_BAG.find((disc) => disc.id === id) ?? STARTER_BAG[0]!;
}
