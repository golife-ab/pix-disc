export type DiscStats = {
  speed: number;
  glide: number;
  turn: number;
  fade: number;
};

export type BagDisc = {
  id: "putter" | "mid" | "fairway" | ShopDiscId;
  name: string;
  stats: DiscStats;
};

/** One source for shelf labels, bag selection and remote flight simulation. */
export const SHOP_DISCS = [
  { id: "approach", name: "APPROACH", stats: { speed: 3, glide: 3, turn: 0, fade: 2 }, price: 35, blurb: "STABIL APPROACH" },
  { id: "turn-mid", name: "TURN MID", stats: { speed: 5, glide: 5, turn: -2, fade: 1 }, price: 55, blurb: "TURNIG MID" },
  { id: "driver", name: "DRIVER", stats: { speed: 10, glide: 5, turn: -1, fade: 2 }, price: 85, blurb: "LÅNG DISTANS" },
  { id: "curve-driver", name: "KURVA", stats: { speed: 9, glide: 6, turn: -3, fade: 1 }, price: 55, blurb: "DRIVER SOM SVÄNGER HÖGER" },
] as const;

export type ShopDiscId = (typeof SHOP_DISCS)[number]["id"];

export const PUTTER: DiscStats = { speed: 2, glide: 3, turn: 0, fade: 1 };
export const MID: DiscStats = { speed: 5, glide: 4, turn: -1, fade: 1 };
export const FAIRWAY: DiscStats = { speed: 7, glide: 5, turn: -1, fade: 2 };

export const STARTER_BAG: readonly BagDisc[] = [
  { id: "putter", name: "PUTTER", stats: PUTTER },
  { id: "mid", name: "MID", stats: MID },
  { id: "fairway", name: "FAIRWAY", stats: FAIRWAY },
] as const;

const ALL_DISCS: readonly BagDisc[] = [...STARTER_BAG, ...SHOP_DISCS];

/** Append in purchase order so buying another disc never changes existing slots. */
export function bagDiscs(owned: readonly string[]): readonly BagDisc[] {
  const discs = [...STARTER_BAG];
  for (const id of new Set(owned)) {
    const disc = SHOP_DISCS.find((entry) => entry.id === id);
    if (disc) discs.push(disc);
  }
  return discs;
}

export function wrapDiscSlot(slot: number, discs: readonly BagDisc[] = STARTER_BAG): number {
  return ((Math.trunc(slot) % discs.length) + discs.length) % discs.length;
}

export function discBySlot(slot: number, discs: readonly BagDisc[] = STARTER_BAG): BagDisc {
  return discs[wrapDiscSlot(slot, discs)] ?? STARTER_BAG[0]!;
}

export function isDiscId(id: unknown): id is BagDisc["id"] {
  return ALL_DISCS.some((disc) => disc.id === id);
}

export function discById(id: BagDisc["id"]): BagDisc {
  return ALL_DISCS.find((disc) => disc.id === id) ?? STARTER_BAG[0]!;
}
