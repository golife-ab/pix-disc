/** Firestore layout for the clothes/profile document. Lobby rooms stay in RTDB. */
export const PROFILE_COLLECTION = "profiles";

export function profileDocPath(uid: string): string {
  return `${PROFILE_COLLECTION}/${uid}`;
}
