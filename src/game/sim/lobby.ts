import {
  COURSE_CHOICES,
  isCatalogCourseId,
  nextCatalogCourseId,
  type CatalogCourseId,
} from "@/content/courses/catalog";

export const ROOM_CODE_LEN = 4;
/** No I/O — they look like 1/0 on a pixel font. */
export const ROOM_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ";

/** Online + local lobby capacity (host + friends). Hot-seat GÄST still uses seat 1. */
export const MAX_ROOM_SEATS = 4;

export type CourseChoice = CatalogCourseId;
export { COURSE_CHOICES };

export type LobbyScreen = "home" | "play" | "join" | "room";

export type HomeItem = "play" | "create" | "join";

/** Banor i Spela bana-undermenyn, plus TILLBAKA. */
export type PlayItem = CourseChoice | "back";

export type LobbyNetwork = "local" | "rtdb";

/** Legacy room visibility. Only explicitly listed groups appear in the lobby. */
export type RoomVisibility = "friends";

export type RoomStatus = "lobby" | "playing";

export type LaunchSeat = {
  uid: string;
  name: string;
};

export const HOME_ITEMS: readonly HomeItem[] = ["play", "create", "join"];

export const HOME_LABELS: Record<HomeItem, string> = {
  play: "SPELA BANA",
  create: "SKAPA ÖPPEN GRUPP",
  join: "LOBBY / GÅ MED",
};

export const PLAY_ITEMS: readonly PlayItem[] = [...COURSE_CHOICES, "back"];

export const PLAY_LABELS: Record<PlayItem, string> = {
  practice: "ÖVNING",
  "jarva-front9": "FRONT9",
  skogsbana: "SKOG",
  "jarva-back18": "10–27",
  back: "TILLBAKA",
};

export const COURSE_LABELS: Record<CourseChoice, string> = {
  practice: "ÖVNING",
  "jarva-front9": "FRONT9",
  skogsbana: "SKOG",
  "jarva-back18": "10–27",
};

export function asCourseChoice(id: string | undefined): CourseChoice {
  return id && isCatalogCourseId(id) ? id : "practice";
}

export function nextCourseChoice(id: CourseChoice): CourseChoice {
  return nextCatalogCourseId(id);
}

export type RoomSeat = {
  uid: string | null;
  name: string;
  ready: boolean;
  you: boolean;
  empty: boolean;
};

export type LobbyRoom = {
  listed?: boolean;
  roundId?: string;
  code: string;
  host: boolean;
  hostUid: string;
  courseId: CourseChoice;
  guest: boolean;
  visibility: RoomVisibility;
  status: RoomStatus;
  seats: RoomSeat[];
  network: LobbyNetwork;
};

export type LobbyState = {
  screen: LobbyScreen;
  cursor: number;
  playerName: string;
  playerUid: string;
  joinCode: string;
  joinError: string | null;
  room: LobbyRoom | null;
};

export type LaunchConfig = {
  roundId?: string;
  courseId: CourseChoice;
  guest: boolean;
  roomCode: string | null;
  /** True when the room is RTDB-backed — shared hole + throw sync. */
  online: boolean;
  /** Online roster (uid = group player id). Absent for solo / local hot-seat. */
  seats?: LaunchSeat[];
  youUid?: string;
};

export type LobbyConfirm =
  | { type: "stay"; state: LobbyState }
  | { type: "launch"; state: LobbyState; launch: LaunchConfig };

export const ROOM_ITEMS = ["start", "course", "guest", "back"] as const;
export type RoomItem = (typeof ROOM_ITEMS)[number];

export type LobbyBackend = {
  kind: LobbyNetwork;
  create(input: {
    hostUid: string;
    hostName: string;
    courseId: CourseChoice;
    code: string;
  }): Promise<LobbyRoom>;
  join(input: { code: string; uid: string; playerName: string }): Promise<{ room: LobbyRoom } | { error: string }>;
  patch(room: LobbyRoom, startRound?: boolean): Promise<LobbyRoom>;
  leave?(room: LobbyRoom, uid: string): Promise<void>;
  /** Live seat/meta updates while sitting in the room. Returns unsubscribe. */
  watch(code: string, youUid: string, onRoom: (room: LobbyRoom) => void, onClosed?: () => void): () => void;
};

export function createLobbyState(playerName: string, playerUid: string): LobbyState {
  return {
    screen: "home",
    cursor: 0,
    playerName: playerName.trim() || "Spelare",
    playerUid,
    joinCode: "",
    joinError: null,
    room: null,
  };
}

/** Updates local playerName and your seat label inside a room. */
export function renameLobbyPlayer(state: LobbyState, playerName: string): LobbyState {
  const name = playerName.trim() || "Spelare";
  const room = state.room
    ? {
        ...state.room,
        seats: state.room.seats.map((seat) =>
          seat.uid === state.playerUid || seat.you ? { ...seat, name } : seat,
        ),
      }
    : null;
  return { ...state, playerName: name, room };
}

export function homeItemAt(cursor: number): HomeItem {
  return HOME_ITEMS[wrapIndex(cursor, HOME_ITEMS.length)]!;
}

export function playItemAt(cursor: number): PlayItem {
  return PLAY_ITEMS[wrapIndex(cursor, PLAY_ITEMS.length)]!;
}

export function roomItemAt(cursor: number): RoomItem {
  return ROOM_ITEMS[wrapIndex(cursor, ROOM_ITEMS.length)]!;
}

function screenItemCount(screen: LobbyScreen): number {
  switch (screen) {
    case "home":
      return HOME_ITEMS.length;
    case "play":
      return PLAY_ITEMS.length;
    case "room":
      return ROOM_ITEMS.length;
    case "join":
      return 0;
    default: {
      const _exhaustive: never = screen;
      throw new Error(`Okänd lobby: ${_exhaustive}`);
    }
  }
}

export function generateRoomCode(random: () => number): string {
  let code = "";
  for (let i = 0; i < ROOM_CODE_LEN; i += 1) {
    const index = Math.floor(random() * ROOM_ALPHABET.length) % ROOM_ALPHABET.length;
    code += ROOM_ALPHABET[index]!;
  }
  return code;
}

export function normalizeRoomCode(raw: string): string {
  return raw
    .toUpperCase()
    .replace(/[^A-Z]/g, "")
    .replace(/[IO]/g, "")
    .slice(0, ROOM_CODE_LEN);
}

export function isRoomCode(raw: string): boolean {
  const code = normalizeRoomCode(raw);
  return code.length === ROOM_CODE_LEN && [...code].every((ch) => ROOM_ALPHABET.includes(ch));
}

export function moveLobbyCursor(state: LobbyState, delta: number): LobbyState {
  if (state.screen === "join") return state;
  const span = screenItemCount(state.screen);
  if (span <= 0) return state;
  return { ...state, cursor: wrapIndex(state.cursor + delta, span) };
}

export function typeJoinCode(state: LobbyState, ch: string): LobbyState {
  if (state.screen !== "join") return state;
  const letter = normalizeRoomCode(ch);
  if (!letter) return state;
  return {
    ...state,
    joinCode: normalizeRoomCode(state.joinCode + letter),
    joinError: null,
  };
}

export function backspaceJoinCode(state: LobbyState): LobbyState {
  if (state.screen !== "join") return state;
  return { ...state, joinCode: state.joinCode.slice(0, -1), joinError: null };
}

/** Click a code slot to cycle letters when you are not typing. */
export function cycleJoinSlot(state: LobbyState, slot: number, delta: number): LobbyState {
  if (state.screen !== "join") return state;
  const index = wrapIndex(slot, ROOM_CODE_LEN);
  const chars = [...state.joinCode];
  const padded = chars.length <= index;
  while (chars.length <= index) chars.push(ROOM_ALPHABET[0]!);
  if (!padded) {
    const current = chars[index]!;
    const alpha = Math.max(0, ROOM_ALPHABET.indexOf(current));
    chars[index] = ROOM_ALPHABET[wrapIndex(alpha + delta, ROOM_ALPHABET.length)]!;
  }
  return { ...state, joinCode: chars.join(""), joinError: null };
}

export function joinCodeSlots(joinCode: string): string[] {
  const chars = [...joinCode];
  while (chars.length < ROOM_CODE_LEN) chars.push("-");
  return chars.slice(0, ROOM_CODE_LEN);
}

export function setLobbyCursor(state: LobbyState, cursor: number): LobbyState {
  if (state.screen === "join") return state;
  const span = screenItemCount(state.screen);
  if (span <= 0) return state;
  return { ...state, cursor: wrapIndex(cursor, span) };
}

export function openPlay(state: LobbyState): LobbyState {
  return { ...state, screen: "play", cursor: 0, joinError: null, room: null };
}

export function openJoin(state: LobbyState): LobbyState {
  return { ...state, screen: "join", cursor: 0, joinCode: "", joinError: null, room: null };
}

export function leaveToHome(state: LobbyState): LobbyState {
  return { ...state, screen: "home", cursor: 0, joinError: null, room: null };
}

export function enterRoom(state: LobbyState, room: LobbyRoom): LobbyState {
  return { ...state, screen: "room", cursor: 0, joinError: null, room };
}

export function emptySeat(): RoomSeat {
  return { uid: null, name: "LEDIG", ready: false, you: false, empty: true };
}

/** Keep lobby UI / join slots at exactly MAX_ROOM_SEATS (trim overflow, pad LEDIG). */
export function padRoomSeats(seats: readonly RoomSeat[]): RoomSeat[] {
  const next = seats.slice(0, MAX_ROOM_SEATS).map((seat) => ({ ...seat }));
  while (next.length < MAX_ROOM_SEATS) next.push(emptySeat());
  return next;
}

export function createHostRoom(
  playerName: string,
  playerUid: string,
  courseId: CourseChoice,
  code: string,
  network: LobbyNetwork = "local",
): LobbyRoom {
  return {
    code,
    host: true,
    hostUid: playerUid,
    courseId,
    guest: false,
    visibility: "friends",
    status: "lobby",
    network,
    seats: padRoomSeats([
      { uid: playerUid, name: playerName, ready: false, you: true, empty: false },
    ]),
  };
}

export function stubGuestRoom(playerName: string, playerUid: string, code: string): LobbyRoom {
  return {
    code,
    host: false,
    hostUid: "host",
    courseId: "practice",
    guest: false,
    visibility: "friends",
    status: "lobby",
    network: "local",
    seats: padRoomSeats([
      { uid: "host", name: "VÄRD", ready: true, you: false, empty: false },
      { uid: playerUid, name: playerName, ready: false, you: true, empty: false },
    ]),
  };
}

export function sitInHostRoom(room: LobbyRoom, playerName: string, playerUid: string): LobbyRoom {
  const open = room.seats.findIndex((seat) => seat.empty);
  if (open < 0) return room;
  const seats = room.seats.map((seat, index) => {
    if (index !== open) return { ...seat, you: false };
    return { uid: playerUid, name: playerName, ready: false, you: true, empty: false };
  });
  return { ...room, host: playerUid === room.hostUid, seats };
}

export function cycleRoomCourse(state: LobbyState): LobbyState {
  if (!state.room || !state.room.host) return state;
  const courseId = nextCourseChoice(state.room.courseId);
  return { ...state, room: { ...state.room, courseId } };
}

export function cycleRoomGuest(state: LobbyState): LobbyState {
  if (!state.room || !state.room.host) return state;
  const other = state.room.seats[1];
  if (other && !other.empty && other.name !== "GÄST") return state;
  const guest = !state.room.guest;
  const seats = [...state.room.seats];
  seats[1] = guest
    ? { uid: "hotseat-guest", name: "GÄST", ready: true, you: false, empty: false }
    : emptySeat();
  return { ...state, room: { ...state.room, guest, seats } };
}

export function onlineSeatsFromRoom(room: LobbyRoom): LaunchSeat[] {
  return room.seats
    .filter((seat) => !seat.empty && seat.uid && seat.uid !== "hotseat-guest")
    .map((seat) => ({ uid: seat.uid!, name: seat.name }));
}

export function launchFromRoom(room: LobbyRoom, youUid?: string): LaunchConfig {
  const filled = room.seats.filter((seat) => !seat.empty).length;
  const online = room.network === "rtdb";
  const seats = online ? onlineSeatsFromRoom(room) : undefined;
  return {
    courseId: room.courseId,
    guest: room.guest || filled > 1,
    roomCode: room.code,
    roundId: room.roundId,
    online,
    seats,
    youUid: online ? youUid : undefined,
  };
}

export function launchSolo(courseId: CourseChoice): LaunchConfig {
  return { courseId, guest: false, roomCode: null, online: false };
}

/** Host start on RTDB rooms marks playing so joiners follow into the hole. */
export function roomAfterHostStart(room: LobbyRoom): LobbyRoom {
  if (room.network !== "rtdb" || !room.host) return room;
  if (room.status === "playing") return room;
  return { ...room, status: "playing" };
}

export async function confirmLobby(
  state: LobbyState,
  random: () => number,
  backend: LobbyBackend,
): Promise<LobbyConfirm> {
  switch (state.screen) {
    case "home":
      return confirmHome(state, random, backend);
    case "play":
      return confirmPlay(state);
    case "join":
      return confirmJoin(state, backend);
    case "room":
      return confirmRoom(state, backend);
    default: {
      const _exhaustive: never = state.screen;
      throw new Error(`Okänd lobby: ${_exhaustive}`);
    }
  }
}

async function confirmHome(
  state: LobbyState,
  random: () => number,
  backend: LobbyBackend,
): Promise<LobbyConfirm> {
  const item = homeItemAt(state.cursor);
  switch (item) {
    case "play":
      return { type: "stay", state: openPlay(state) };
    case "create": {
      try {
        const code = generateRoomCode(random);
        const room = await backend.create({
          hostUid: state.playerUid,
          hostName: state.playerName,
          courseId: "practice",
          code,
        });
        return { type: "stay", state: enterRoom({ ...state, joinError: null }, room) };
      } catch (error) {
        const msg =
          error instanceof Error && error.message === "ONLINE SAKNAS"
            ? "ONLINE SAKNAS"
            : "NÄT FEL";
        return { type: "stay", state: { ...state, joinError: msg } };
      }
    }
    case "join":
      return { type: "stay", state: openJoin(state) };
    default: {
      const _exhaustive: never = item;
      throw new Error(`Okänd meny: ${_exhaustive}`);
    }
  }
}

function confirmPlay(state: LobbyState): LobbyConfirm {
  const item = playItemAt(state.cursor);
  switch (item) {
    case "back":
      return { type: "stay", state: leaveToHome(state) };
    case "practice":
    case "jarva-front9":
    case "skogsbana":
    case "jarva-back18":
      return { type: "launch", state, launch: launchSolo(item) };
    default: {
      const _exhaustive: never = item;
      throw new Error(`Okänd bana: ${_exhaustive}`);
    }
  }
}

async function confirmJoin(state: LobbyState, backend: LobbyBackend): Promise<LobbyConfirm> {
  if (!isRoomCode(state.joinCode)) {
    return { type: "stay", state: { ...state, joinError: "FYRA BOKSTÄVER" } };
  }
  const result = await backend.join({
    code: normalizeRoomCode(state.joinCode),
    uid: state.playerUid,
    playerName: state.playerName,
  });
  if ("error" in result) {
    return { type: "stay", state: { ...state, joinError: result.error } };
  }
  return { type: "stay", state: enterRoom(state, result.room) };
}

async function confirmRoom(state: LobbyState, backend: LobbyBackend): Promise<LobbyConfirm> {
  const item = roomItemAt(state.cursor);
  switch (item) {
    case "start": {
      if (!state.room) return { type: "stay", state };
      if (state.room.status === "lobby" && state.room.seats.some(s => !s.empty && !s.ready)) {
        return { type: "stay", state: { ...state, joinError: "VÄNTAR PÅ REDO" } };
      }
      // Online guests wait for the host to flip status → playing (watch auto-launches).
      if (state.room.network === "rtdb" && !state.room.host && state.room.status !== "playing") {
        return { type: "stay", state };
      }
      let room = roomAfterHostStart(state.room);
      if (room !== state.room) room = await backend.patch(room, true);
      const next = { ...state, room };
      return { type: "launch", state: next, launch: launchFromRoom(room, state.playerUid) };
    }
    case "course": {
      const next = cycleRoomCourse(state);
      if (next.room && next.room !== state.room) await backend.patch(next.room);
      return { type: "stay", state: next };
    }
    case "guest": {
      const next = cycleRoomGuest(state);
      if (next.room && next.room !== state.room) await backend.patch(next.room);
      return { type: "stay", state: next };
    }
    case "back":
      return { type: "stay", state: leaveToHome(state) };
    default: {
      const _exhaustive: never = item;
      throw new Error(`Okänt rumval: ${_exhaustive}`);
    }
  }
}

function wrapIndex(value: number, span: number): number {
  const remainder = value % span;
  return remainder < 0 ? remainder + span : remainder;
}
