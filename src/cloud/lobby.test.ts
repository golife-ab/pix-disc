import { describe, expect, test } from "vitest";
import { isFirebaseConfigured, readFirebaseWebConfig } from "@/cloud/config";
import { lobbyNetworkLabel } from "@/cloud/lobby";
import { hostRecord, lobbyRoomToRecord, recordToLobbyRoom } from "@/cloud/room-record";
import { roomPath, roomThrowsPath } from "@/cloud/rtdb-paths";
import { PIXDISC_RTDB_RULES } from "@/cloud/rtdb-rules";
import { createRtdbLobbyBackend, joinRtdbRoom, type RtdbClient } from "@/cloud/lobby-rtdb";

function memoryRtdb(): RtdbClient & { store: Map<string, unknown> } {
  const store = new Map<string, unknown>();
  return {
    store,
    async get(path) {
      return store.get(path) ?? null;
    },
    async set(path, value) {
      store.set(path, value);
    },
  };
}

describe("firebase-lobby", () => {
  test("utan env är Firebase av och backend lokal", () => {
    expect(readFirebaseWebConfig({})).toBeNull();
    expect(isFirebaseConfigured({})).toBe(false);
    expect(lobbyNetworkLabel({})).toBe("LOKALT RUM");
    expect(
      lobbyNetworkLabel({
        NEXT_PUBLIC_FIREBASE_API_KEY: "k",
        NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN: "pixdisc-golife.firebaseapp.com",
        NEXT_PUBLIC_FIREBASE_PROJECT_ID: "pixdisc-golife",
        NEXT_PUBLIC_FIREBASE_APP_ID: "1:1:web:abc",
        NEXT_PUBLIC_FIREBASE_DATABASE_URL: "https://pixdisc-golife-default-rtdb.firebaseio.com",
      }),
    ).toBe("FIREBASE RUM");
  });

  test("RTDB-post mappar till vänrum", () => {
    const record = hostRecord({
      hostUid: "u1",
      hostName: "Anton",
      courseId: "practice",
      code: "K7PM",
      now: "2026-12-17T00:00:00.000Z",
    });
    const room = recordToLobbyRoom("K7PM", record, "u1", "rtdb");
    expect(room.visibility).toBe("friends");
    expect(room.host).toBe(true);
    expect(lobbyRoomToRecord(room, "t").seats.u1?.name).toBe("Anton");
    expect(roomPath("K7PM")).toBe("pixdisc/rooms/K7PM");
    expect(roomThrowsPath("K7PM")).toContain("throws");
    expect(PIXDISC_RTDB_RULES.rules.pixdisc.rooms.$code.seats.$uid[".write"]).toContain("auth.uid");
  });

  test("RTDB-adapter skapar och släpper in vän", async () => {
    const client = memoryRtdb();
    const backend = createRtdbLobbyBackend(client, () => "t");
    const created = await backend.create({
      hostUid: "u1",
      hostName: "Anton",
      courseId: "jarva-front9",
      code: "K7PM",
    });
    expect(created.network).toBe("rtdb");
    const joined = await joinRtdbRoom(client, {
      code: "K7PM",
      uid: "u2",
      playerName: "Kim",
      now: "t",
    });
    expect("room" in joined).toBe(true);
    if ("room" in joined) {
      expect(joined.room.seats[1]?.uid).toBe("u2");
      expect(joined.room.host).toBe(false);
    }
    const missing = await joinRtdbRoom(client, {
      code: "XXXX",
      uid: "u3",
      playerName: "Bo",
      now: "t",
    });
    expect("error" in missing && missing.error).toBe("INGET RUM");
  });
});
