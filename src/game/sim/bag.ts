import { STARTER_BAG, discBySlot, wrapDiscSlot, type BagDisc } from "@/content/discs";

export { wrapDiscSlot as wrapSlot };

export type BagState = {
  discs: readonly BagDisc[];
  slot: number;
  cursor: number;
  holding: boolean;
  open: boolean;
};

export type BagMenuRow = {
  slot: number;
  disc: BagDisc;
  selected: boolean;
  cursor: boolean;
  label: string;
};

/** Tee start: disc in hand, bag closed. */
export function starterBagState(slot = 2, discs: readonly BagDisc[] = STARTER_BAG): BagState {
  const next = wrapDiscSlot(slot, discs);
  return { discs, slot: next, cursor: next, holding: true, open: false };
}

export function openBag(bag: BagState): BagState {
  return { ...bag, open: true, cursor: bag.slot };
}

export function closeBag(bag: BagState): BagState {
  return { ...bag, open: false, cursor: bag.slot };
}

export function moveBagCursor(bag: BagState, delta: number): BagState {
  if (!bag.open) return bag;
  return { ...bag, cursor: wrapDiscSlot(bag.cursor + delta, bag.discs) };
}

/**
 * Confirms the cursor disc. Works empty-handed and while already holding:
 * the previous disc goes back conceptually; the picked one is in hand.
 */
export function selectFromBag(bag: BagState): BagState {
  const slot = bag.open ? bag.cursor : bag.slot;
  return pickSlot(bag, slot);
}

/** Direct slot pick. Also a swap if already holding. */
export function pickSlot(bag: BagState, slot: number): BagState {
  const next = wrapDiscSlot(slot, bag.discs);
  return { ...bag, slot: next, cursor: next, holding: true, open: false };
}

export function releaseAfterThrow(bag: BagState): BagState {
  return { ...bag, holding: false, open: false };
}

/** Picking up the lie / OB disc puts that mold in hand. */
export function pickUpDisc(bag: BagState): BagState {
  return { ...bag, holding: true, open: false };
}

export function selectedDisc(bag: BagState): BagDisc {
  return discBySlot(bag.slot, bag.discs);
}

export function flightLabel(disc: BagDisc): string {
  const { speed, glide, turn, fade } = disc.stats;
  return `${disc.name}  ${speed} ${glide} ${turn} ${fade}`;
}

export function bagMenuRows(bag: BagState): BagMenuRow[] {
  return bag.discs.map((disc, slot) => ({
    slot,
    disc,
    selected: slot === bag.slot,
    cursor: slot === bag.cursor,
    label: flightLabel(disc),
  }));
}

export type PlayMode = "walk" | "aim" | "power" | "fly" | "clothes" | "bag";

/**
 * Disc swap is allowed any time except while the disc is in the air.
 * Auto-suggest (`suggestDiscSlot`) only pre-selects a mold — it does not lock;
 * VÄSKA / 1–3 still go through this gate.
 */
export function canSwapDisc(mode: PlayMode): boolean {
  return mode !== "fly";
}

/**
 * Full VÄSKA panel may open during walk / aim / power.
 * Blocked while the disc is flying, and while clothes overlay owns input.
 */
export function canOpenBag(mode: PlayMode): boolean {
  return mode === "walk" || mode === "aim" || mode === "power";
}

/** Full VÄSKA panel is a menu overlay — closed so walk/aim arrows still move. */
export function bagMenuActive(mode: PlayMode): boolean {
  return mode === "bag";
}
