/** Firebase Realtime Database layout for friends-only rooms (Spark). */
export const RTDB_ROOT = "pixdisc";

export function roomPath(code: string): string {
  return `${RTDB_ROOT}/rooms/${code}`;
}

export function roomMetaPath(code: string): string {
  return `${roomPath(code)}/meta`;
}

export function roomSeatsPath(code: string): string {
  return `${roomPath(code)}/seats`;
}

export function roomSeatPath(code: string, uid: string): string {
  return `${roomSeatsPath(code)}/${uid}`;
}

export function roomPresenceRootPath(code: string): string {
  return `${roomPath(code)}/presence`;
}

export function roomPresencePath(code: string, uid: string): string {
  return `${roomPresenceRootPath(code)}/${uid}`;
}

/** Walkable butik — separate from course presence so worlds do not collide. */
export function roomShopPresenceRootPath(code: string): string {
  return `${roomPath(code)}/shopPresence`;
}

export function roomShopPresencePath(code: string, uid: string): string {
  return `${roomShopPresenceRootPath(code)}/${uid}`;
}

/** Walkable klubbhus — separate from shop/course presence. */
export function roomClubPresenceRootPath(code: string): string {
  return `${roomPath(code)}/clubPresence`;
}

export function roomClubPresencePath(code: string, uid: string): string {
  return `${roomClubPresenceRootPath(code)}/${uid}`;
}

/** Append-only throws for online rounds (Fas 7). */
export function roomThrowsPath(code: string): string {
  return `${roomPath(code)}/throws`;
}

/** Shared hole pointer — any seated player may bump when advancing. */
export function roomRoundPath(code: string): string {
  return `${roomPath(code)}/round`;
}

/** Clothes/profile is Firestore `profiles/{uid}`, not RTDB. */
