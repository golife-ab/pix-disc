/** Walkable klubbhus floor — bulletin board, shop door, ready pad. */

export const CLUB_WORLD = { w: 512, h: 288 } as const;
export const CLUB_SPAWN = { x: 256, y: 220 } as const;
/** Reach distance in px from hotspot center to interact. */
export const CLUB_REACH_PX = 32;

export type ClubHotspotId = "board" | "shopDoor" | "ready";

export type ClubHotspot = {
  id: ClubHotspotId;
  x: number;
  y: number;
  w: number;
  h: number;
  label: string;
};

/** North board, east shop door, south-west ready pad. */
export function clubHotspots(): readonly ClubHotspot[] {
  return [
    { id: "board", x: 196, y: 56, w: 120, h: 40, label: "ANSLAG" },
    { id: "shopDoor", x: 440, y: 140, w: 40, h: 56, label: "BUTIK" },
    { id: "ready", x: 48, y: 200, w: 72, h: 40, label: "REDO" },
  ];
}

export function hotspotCenter(spot: ClubHotspot): { x: number; y: number } {
  return { x: spot.x + spot.w / 2, y: spot.y + spot.h / 2 };
}

export function nearestHotspot(
  px: number,
  py: number,
  spots: readonly ClubHotspot[] = clubHotspots(),
): ClubHotspot | null {
  let best: ClubHotspot | null = null;
  let bestDist = Infinity;
  for (const spot of spots) {
    const c = hotspotCenter(spot);
    const dist = Math.hypot(px - c.x, py - c.y);
    if (dist < bestDist) {
      bestDist = dist;
      best = spot;
    }
  }
  if (!best || bestDist > CLUB_REACH_PX) return null;
  return best;
}
