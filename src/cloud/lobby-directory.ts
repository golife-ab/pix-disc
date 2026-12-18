import { COURSE_CHOICES, isRoomCode, MAX_ROOM_SEATS, type CourseChoice, type LobbyState } from "@/game/sim/lobby";
import { roomSeatPath } from "./rtdb-paths";
import type { RtdbClient } from "./lobby-rtdb";

const path = "pixdisc/lobby";
type Listing = { name: string; code: string; size: number; course: CourseChoice };
export type Directory = { players: Listing[]; groups: Listing[] };

export function readDirectory(raw: unknown): Directory {
  const players: Listing[] = [];
  if (raw && typeof raw === "object") {
    for (const entry of Object.values(raw)) {
      if (!entry || typeof entry.name !== "string" || typeof entry.code !== "string" ||
          (entry.code && !isRoomCode(entry.code)) || !Number.isInteger(entry.size) ||
          !COURSE_CHOICES.includes(entry.course)) continue;
      players.push(entry);
    }
  }
  players.sort((a, b) => a.name.localeCompare(b.name) || a.code.localeCompare(b.code));
  return { players, groups: players.filter(p => p.code && p.size > 0 && p.size < MAX_ROOM_SEATS) };
}

// Publish only while browsing or waiting. Never list room records or throw logs.
export class LobbyDirectory {
  private unsubscribe?: () => void;
  private last = "";
  private ownPath = "";

  constructor(private client: RtdbClient, private changed: (data: Directory | null) => void) {}

  sync(state: LobbyState) {
    const room = state.screen === "room" ? state.room : null;
    const browsing = state.screen === "join";
    if (!browsing && (!room?.listed || room.status !== "lobby")) return this.close();
    if (browsing && !this.unsubscribe) {
      // The memory backend can emit the initial value synchronously.
      this.unsubscribe = () => {};
      this.unsubscribe = this.client.on(path, value => this.changed(readDirectory(value)), () => this.changed(null));
    } else if (!browsing) {
      this.unsubscribe?.();
      this.unsubscribe = undefined;
    }
    const key = path + "/" + state.playerUid;
    const listing: Listing = {
      name: state.playerName,
      code: room?.code ?? "",
      size: room?.host ? room.seats.filter(s => !s.empty).length : 0,
      course: room?.courseId ?? "practice",
    };
    const fingerprint = key + JSON.stringify(listing);
    if (fingerprint === this.last) return;
    if (this.ownPath && this.ownPath !== key) this.clear();
    this.last = fingerprint;
    this.ownPath = key;
    void this.publish(key, listing, fingerprint, state.playerUid).catch(() => this.changed(null));
  }

  private async publish(key: string, listing: Listing, fingerprint: string, uid: string) {
    await this.client.onDisconnectClear?.(key);
    if (this.last !== fingerprint) return;
    await this.client.set(key, listing);
    // RTDB rechecks permissions on disconnect. A playing roster is immutable.
    if (listing.code && this.last === fingerprint) {
      await this.client.onDisconnectClear?.(roomSeatPath(listing.code, uid));
    }
  }

  private clear() {
    if (this.ownPath) void this.client.set(this.ownPath, null).catch(() => undefined);
    this.last = this.ownPath = "";
  }

  close() {
    this.unsubscribe?.();
    this.unsubscribe = undefined;
    this.clear();
  }
}
