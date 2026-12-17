export type DiscStats = {
  speed: number;
  glide: number;
  turn: number;
  fade: number;
};

export const PUTTER: DiscStats = { speed: 2, glide: 3, turn: 0, fade: 1 };
export const MID: DiscStats = { speed: 5, glide: 4, turn: -1, fade: 1 };
export const FAIRWAY: DiscStats = { speed: 7, glide: 5, turn: -1, fade: 2 };

export const STARTER_BAG = [PUTTER, MID, FAIRWAY] as const;
