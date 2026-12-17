/** Firestore layout for the clothes/profile document. Lobby rooms stay in RTDB. */
export const PROFILE_COLLECTION = "profiles";

export function profileDocPath(uid: string): string {
  return `${PROFILE_COLLECTION}/${uid}`;
}

/** Shared shop stock (Fas 5) — Admin write via buy/refill routes; clients may read. */
export const SHOP_STOCK_PATH = "shopStock/global";

/** Open anslagstavla (Fas 6) — Admin write via `/api/bulletin`; clients may read. */
export const BULLETIN_BOARD_COLLECTION = "bulletinBoard";
