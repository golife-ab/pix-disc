import Phaser from "phaser";
import { type AccountSnapshot } from "@/cloud/account";
import { promptEmailPassword } from "@/cloud/email-form";
import {
  connectEmail,
  connectGoogle,
  hydrateCloudProfile,
  peekAccount,
  persistProfile,
} from "@/cloud/firebase-client";
import { getLobbyBackend, lobbyNetworkLabel } from "@/cloud/lobby";
import { promptDisplayName } from "@/cloud/name-form";
import {
  accountPanelButtons,
  accountStatusLine,
  lobbyShopButton,
  wrapAccountCursor,
} from "@/game/phaser/accountHud";
import type { ClubhouseLaunch } from "@/game/phaser/clubhouseHud";
import { paintText, paintTextOutlined, textWidth } from "@/game/phaser/font";
import { COURSE_PREVIEW, paintCourseOverview } from "@/game/phaser/coursePreview";
import {
  drawButtons,
  hitHudButton,
  lobbyHomeButtons,
  lobbyJoinButtons,
  lobbyJoinSlots,
  lobbyPlayButtons,
  lobbyRoomButtons,
} from "@/game/phaser/hudButtons";
import { lobbyAccountButtonBesideName, lobbyNameButton } from "@/game/phaser/nameHud";
import { UI, VIEW_H, VIEW_W, drawWindow, strokeRect } from "@/game/phaser/pixelUi";
import { pointerInView } from "@/game/phaser/pointer";
import {
  ROOM_SEAT_CHROME,
  formatSeatLabel,
  lobbyRoomNameButton,
  lobbyRoomShopButton,
  seatChromeLines,
  seatLineY,
} from "@/game/phaser/seatChrome";
import { paintLobbyTown } from "@/game/phaser/worldArt";
import {
  HOME_ITEMS,
  PLAY_ITEMS,
  ROOM_ITEMS,
  backspaceJoinCode,
  confirmLobby,
  createLobbyState,
  cycleJoinSlot,
  homeItemAt,
  launchFromRoom,
  leaveToHome,
  moveLobbyCursor,
  onlineSeatsFromRoom,
  playItemAt,
  renameLobbyPlayer,
  roomItemAt,
  setLobbyCursor,
  typeJoinCode,
  type CourseChoice,
  type LobbyBackend,
  type LobbyState,
  type LaunchConfig,
} from "@/game/sim/lobby";
import { applyLobbyResume, type LobbyResume } from "@/game/sim/lobby-resume";
import {
  roomNetworkStatusLabel,
  roomStatusLabel,
} from "@/game/sim/lobby-status";
import {
  friendsConfirmNeedsDisplayName,
  friendsFallbackName,
  normalizeDisplayName,
} from "@/profile/display-name";
import { type Profile } from "@/profile/profile";

export class LobbyScene extends Phaser.Scene {
  private profile!: Profile;
  private backend!: LobbyBackend;
  private state!: LobbyState;
  private gfx!: Phaser.GameObjects.Graphics;
  private account: AccountSnapshot = peekAccount();
  accountOpen = false;
  private accountCursor = 0;
  private accountBusy = false;
  private accountMsg = "";
  private renaming = false;
  private keys!: {
    up: Phaser.Input.Keyboard.Key;
    down: Phaser.Input.Keyboard.Key;
    left: Phaser.Input.Keyboard.Key;
    right: Phaser.Input.Keyboard.Key;
    enter: Phaser.Input.Keyboard.Key;
    space: Phaser.Input.Keyboard.Key;
    esc: Phaser.Input.Keyboard.Key;
    backspace: Phaser.Input.Keyboard.Key;
    one: Phaser.Input.Keyboard.Key;
    two: Phaser.Input.Keyboard.Key;
    three: Phaser.Input.Keyboard.Key;
    four: Phaser.Input.Keyboard.Key;
    five: Phaser.Input.Keyboard.Key;
    six: Phaser.Input.Keyboard.Key;
    a: Phaser.Input.Keyboard.Key;
    e: Phaser.Input.Keyboard.Key;
    b: Phaser.Input.Keyboard.Key;
    g: Phaser.Input.Keyboard.Key;
    k: Phaser.Input.Keyboard.Key;
    n: Phaser.Input.Keyboard.Key;
  };

  constructor() {
    super("lobby");
  }

  private hydrating = false;
  private confirming = false;
  private roomUnsub: (() => void) | null = null;
  private previewImage: Phaser.GameObjects.Image | null = null;
  private previewCourseId: CourseChoice | null = null;

  create() {
    this.hydrating = true;
    this.profile = this.registry.get("profile") as Profile;
    this.backend = getLobbyBackend();
    this.state = createLobbyState(this.profile.name || "Spelare", this.profile.profileId);
    this.cameras.main.setRoundPixels(true);
    this.bakeLobbyTown();
    this.gfx = this.add.graphics().setScrollFactor(0).setDepth(1);
    const keyboard = this.input.keyboard;
    if (!keyboard) throw new Error("Tangentbordet saknas.");
    this.keys = keyboard.addKeys({
      up: Phaser.Input.Keyboard.KeyCodes.UP,
      down: Phaser.Input.Keyboard.KeyCodes.DOWN,
      left: Phaser.Input.Keyboard.KeyCodes.LEFT,
      right: Phaser.Input.Keyboard.KeyCodes.RIGHT,
      enter: Phaser.Input.Keyboard.KeyCodes.ENTER,
      space: Phaser.Input.Keyboard.KeyCodes.SPACE,
      esc: Phaser.Input.Keyboard.KeyCodes.ESC,
      backspace: Phaser.Input.Keyboard.KeyCodes.BACKSPACE,
      one: Phaser.Input.Keyboard.KeyCodes.ONE,
      two: Phaser.Input.Keyboard.KeyCodes.TWO,
      three: Phaser.Input.Keyboard.KeyCodes.THREE,
      four: Phaser.Input.Keyboard.KeyCodes.FOUR,
      five: Phaser.Input.Keyboard.KeyCodes.FIVE,
      six: Phaser.Input.Keyboard.KeyCodes.SIX,
      a: Phaser.Input.Keyboard.KeyCodes.A,
      e: Phaser.Input.Keyboard.KeyCodes.E,
      b: Phaser.Input.Keyboard.KeyCodes.B,
      g: Phaser.Input.Keyboard.KeyCodes.G,
      k: Phaser.Input.Keyboard.KeyCodes.K,
      n: Phaser.Input.Keyboard.KeyCodes.N,
    }) as LobbyScene["keys"];
    keyboard.addCapture([
      "UP",
      "DOWN",
      "LEFT",
      "RIGHT",
      "ENTER",
      "SPACE",
      "ESC",
      "BACKSPACE",
      "ONE",
      "TWO",
      "THREE",
      "FOUR",
      "FIVE",
      "SIX",
      "A",
      "E",
      "G",
      "K",
      "N",
    ]);
    keyboard.on("keydown", this.onKey, this);
    this.input.on("pointerdown", this.onPointer, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.stopRoomWatch();
      keyboard.off("keydown", this.onKey, this);
    });
    this.events.on(Phaser.Scenes.Events.WAKE, () => {
      // Shop sleeps lobby — keep room watch + UI; refresh wallet after buys.
      this.profile = this.registry.get("profile") as Profile;
      this.draw();
    });
    (window as unknown as { __lobby?: LobbyScene }).__lobby = this;
    this.draw();
    void this.hydrate();
  }

  applyCloudProfile(profile: Profile) {
    this.profile = profile;
    this.registry.set("profile", profile);
    this.backend = getLobbyBackend();
    this.state = {
      ...this.state,
      playerName: profile.name || "Spelare",
      playerUid: profile.profileId,
    };
    this.account = peekAccount();
    if (this.state.screen === "room" && this.state.room) this.startRoomWatch();
    this.draw();
  }

  /** Playwright / debug — serializable lobby + network label. */
  e2eSnap() {
    const room = this.state.room;
    return {
      networkLabel: lobbyNetworkLabel(),
      backend: this.backend.kind,
      hydrating: this.hydrating,
      screen: this.state.screen,
      playerUid: this.state.playerUid,
      playerName: this.state.playerName,
      joinCode: this.state.joinCode,
      joinError: this.state.joinError,
      roomCode: room?.code ?? null,
      roomNetwork: room?.network ?? null,
      roomHost: room?.host ?? null,
      roomStatus: room?.status ?? null,
      seats: (room?.seats ?? []).map((seat) => ({
        uid: seat.uid,
        name: seat.name,
        empty: seat.empty,
        you: seat.you,
      })),
    };
  }

  private async hydrate() {
    this.hydrating = true;
    try {
      const synced = await hydrateCloudProfile(
        window.localStorage,
        new Date().toISOString(),
        () => this.profile.profileId,
      );
      this.applyCloudProfile(synced);
      await this.resumeFromResults();
    } finally {
      this.hydrating = false;
      this.draw();
    }
  }

  /** After resultattavla: re-enter room or land on home. */
  private async resumeFromResults() {
    const resume = this.registry.get("lobbyResume") as LobbyResume | undefined;
    if (!resume) return;
    this.registry.remove("lobbyResume");
    this.state = await applyLobbyResume(this.state, resume, this.backend);
    if (this.state.screen === "room" && this.state.room) this.startRoomWatch();
  }

  update() {
    if (this.hydrating || this.confirming || this.accountBusy || this.renaming) return;
    if (this.accountOpen) {
      if (Phaser.Input.Keyboard.JustDown(this.keys.up)) this.moveAccount(-1);
      if (Phaser.Input.Keyboard.JustDown(this.keys.down)) this.moveAccount(1);
      if (Phaser.Input.Keyboard.JustDown(this.keys.g)) void this.runGoogle();
      if (Phaser.Input.Keyboard.JustDown(this.keys.e)) void this.runEmail();
      if (Phaser.Input.Keyboard.JustDown(this.keys.n)) void this.runRename();
      if (Phaser.Input.Keyboard.JustDown(this.keys.enter) || Phaser.Input.Keyboard.JustDown(this.keys.space)) {
        this.confirmAccount();
      }
      if (Phaser.Input.Keyboard.JustDown(this.keys.esc)) this.closeAccount();
      return;
    }
    if (this.state.screen === "home" && Phaser.Input.Keyboard.JustDown(this.keys.a)) {
      this.openAccount();
      return;
    }
    if (
      (this.state.screen === "home" || this.state.screen === "room") &&
      Phaser.Input.Keyboard.JustDown(this.keys.n)
    ) {
      void this.runRename();
      return;
    }
    if (
      (this.state.screen === "home" || this.state.screen === "room") &&
      Phaser.Input.Keyboard.JustDown(this.keys.k)
    ) {
      this.openClubhouse();
      return;
    }
    if (Phaser.Input.Keyboard.JustDown(this.keys.up)) this.move(-1);
    if (Phaser.Input.Keyboard.JustDown(this.keys.down)) this.move(1);
    if (this.state.screen === "home") {
      const index = this.numberIndex();
      if (index !== null && index < HOME_ITEMS.length) {
        this.state = setLobbyCursor(this.state, index);
        this.confirm();
      }
    }
    if (this.state.screen === "play") {
      const index = this.numberIndex();
      if (index !== null && index < PLAY_ITEMS.length) {
        this.state = setLobbyCursor(this.state, index);
        this.confirm();
      }
    }
    if (this.state.screen === "room") {
      const item = roomItemAt(this.state.cursor);
      if (
        (item === "course" || item === "guest") &&
        (Phaser.Input.Keyboard.JustDown(this.keys.left) || Phaser.Input.Keyboard.JustDown(this.keys.right))
      ) {
        this.confirm();
      }
      if (Phaser.Input.Keyboard.JustDown(this.keys.b)) {
        this.state = setLobbyCursor(this.state, ROOM_ITEMS.indexOf("course"));
        this.confirm();
      }
      if (Phaser.Input.Keyboard.JustDown(this.keys.g)) {
        this.state = setLobbyCursor(this.state, ROOM_ITEMS.indexOf("guest"));
        this.confirm();
      }
      const index = this.numberIndex();
      if (index !== null && index < ROOM_ITEMS.length) {
        this.state = setLobbyCursor(this.state, index);
        this.confirm();
      }
    }
    if (this.state.screen === "join") {
      const index = this.numberIndex();
      if (index !== null) {
        this.state = cycleJoinSlot(this.state, index, 1);
        this.draw();
      }
    }
    if (Phaser.Input.Keyboard.JustDown(this.keys.enter) || Phaser.Input.Keyboard.JustDown(this.keys.space)) {
      this.confirm();
    }
    if (Phaser.Input.Keyboard.JustDown(this.keys.esc)) this.back();
    if (this.state.screen === "join" && Phaser.Input.Keyboard.JustDown(this.keys.backspace)) {
      this.state = backspaceJoinCode(this.state);
      this.draw();
    }
  }

  private numberIndex(): number | null {
    if (Phaser.Input.Keyboard.JustDown(this.keys.one)) return 0;
    if (Phaser.Input.Keyboard.JustDown(this.keys.two)) return 1;
    if (Phaser.Input.Keyboard.JustDown(this.keys.three)) return 2;
    if (Phaser.Input.Keyboard.JustDown(this.keys.four)) return 3;
    if (Phaser.Input.Keyboard.JustDown(this.keys.five)) return 4;
    if (Phaser.Input.Keyboard.JustDown(this.keys.six)) return 5;
    return null;
  }

  private onKey(event: KeyboardEvent) {
    if (this.accountOpen || this.accountBusy || this.renaming) return;
    if (this.state.screen !== "join") return;
    if (event.key === "Backspace" || event.key === "Enter" || event.key === " ") return;
    if (event.key.length !== 1) return;
    this.state = typeJoinCode(this.state, event.key);
    this.draw();
  }

  private move(delta: number) {
    if (this.state.screen === "join") {
      this.state = cycleJoinSlot(this.state, Math.max(0, this.state.joinCode.length - 1), delta);
      this.draw();
      return;
    }
    this.state = moveLobbyCursor(this.state, delta);
    this.draw();
  }

  private moveAccount(delta: number) {
    this.accountCursor = wrapAccountCursor(this.accountCursor, delta);
    this.draw();
  }

  private openAccount() {
    this.accountOpen = true;
    this.accountCursor = 0;
    this.accountMsg = "";
    this.account = peekAccount();
    this.draw();
  }

  private closeAccount() {
    this.accountOpen = false;
    this.accountBusy = false;
    this.draw();
  }

  private confirmAccount() {
    if (this.accountCursor === 0) void this.runGoogle();
    else if (this.accountCursor === 1) void this.runEmail();
    else this.closeAccount();
  }

  private async runGoogle() {
    if (this.accountBusy) return;
    this.accountBusy = true;
    this.accountMsg = "VÄNTAR";
    this.draw();
    try {
      const result = await connectGoogle(window.localStorage, new Date().toISOString());
      this.applyAccountResult(result.profile, result.account, result.message);
    } catch {
      this.accountMsg = "KONTO FEL";
    } finally {
      this.accountBusy = false;
      this.draw();
    }
  }

  private async runEmail() {
    if (this.accountBusy) return;
    this.accountBusy = true;
    this.accountMsg = "E-POST";
    this.draw();
    const keyboard = this.input.keyboard;
    if (keyboard) keyboard.enabled = false;
    try {
      const creds = await promptEmailPassword();
      if (!creds) {
        this.accountMsg = "AVBRUTEN";
        return;
      }
      const result = await connectEmail(
        window.localStorage,
        new Date().toISOString(),
        creds.email,
        creds.password,
      );
      this.applyAccountResult(result.profile, result.account, result.message);
    } catch {
      this.accountMsg = "KONTO FEL";
    } finally {
      if (keyboard) keyboard.enabled = true;
      this.accountBusy = false;
      this.draw();
    }
  }

  private applyAccountResult(profile: Profile, account: AccountSnapshot, message: string) {
    this.account = account;
    this.accountMsg = message;
    this.applyCloudProfile(profile);
  }

  private async runRename() {
    if (this.renaming || this.accountBusy) return;
    this.renaming = true;
    const keyboard = this.input.keyboard;
    if (keyboard) keyboard.enabled = false;
    try {
      const next = await promptDisplayName(this.state.playerName);
      if (!next) return;
      await this.applyDisplayName(next);
    } finally {
      if (keyboard) keyboard.enabled = true;
      this.renaming = false;
      this.draw();
    }
  }

  private async applyDisplayName(raw: string) {
    const name = normalizeDisplayName(raw);
    this.profile = {
      ...this.profile,
      name,
      updatedAt: new Date().toISOString(),
    };
    persistProfile(window.localStorage, this.profile);
    this.registry.set("profile", this.profile);
    this.state = renameLobbyPlayer(this.state, name);
    if (this.state.room) {
      try {
        const room = await this.backend.patch(this.state.room);
        this.state = { ...this.state, room };
      } catch {
        // Local name still applies; seat sync retries on next patch.
      }
    }
  }

  private back() {
    if (this.accountOpen) {
      this.closeAccount();
      return;
    }
    if (this.state.screen === "home") return;
    if (this.state.screen === "play") {
      this.state = leaveToHome(this.state);
      this.hideCoursePreview();
      this.draw();
      return;
    }
    this.stopRoomWatch();
    this.state = leaveToHome(this.state);
    this.draw();
  }

  private async confirm() {
    if (this.hydrating || this.confirming || this.accountOpen || this.renaming) return;
    this.confirming = true;
    try {
      // SKAPA RUM / join-submit: auto Spelare-XXXX so keys never wait on NAMN modal.
      // Opening GÅ MED (home→join) stays free. Players can still rename with N.
      await this.ensureFriendsFallbackName();
      const result = await confirmLobby(this.state, Math.random, this.backend);
      this.state = result.state;
      if (result.type === "launch") {
        this.stopRoomWatch();
        this.launch(result.launch);
        return;
      }
      if (this.state.screen === "room" && this.state.room) this.startRoomWatch();
      else this.stopRoomWatch();
      this.draw();
    } catch {
      this.state = { ...this.state, joinError: "NÄT FEL" };
      this.draw();
    } finally {
      this.confirming = false;
    }
  }

  /**
   * Distinct seat label before create / join-submit. Never opens the NAMN overlay
   * (modal blocked lobby keys `2`/`3` and broke e2e). Skip when opening GÅ MED.
   */
  private async ensureFriendsFallbackName(): Promise<void> {
    const homeItem = this.state.screen === "home" ? homeItemAt(this.state.cursor) : null;
    if (!friendsConfirmNeedsDisplayName(this.state.screen, homeItem, this.state.playerName)) {
      return;
    }
    await this.applyDisplayName(friendsFallbackName(this.state.playerUid));
  }

  private startRoomWatch() {
    this.stopRoomWatch();
    const room = this.state.room;
    if (!room) return;
    const code = room.code;
    const youUid = this.state.playerUid;
    this.roomUnsub = this.backend.watch(code, youUid, (next) => {
      if (this.state.screen !== "room") return;
      if (this.state.room?.code !== code) return;
      this.state = { ...this.state, room: next, joinError: null };
      // Host start flips status → playing; joiners enter the same hole.
      if (next.status === "playing" && !next.host && next.network === "rtdb") {
        this.stopRoomWatch();
        this.launch(launchFromRoom(next, youUid));
        return;
      }
      this.draw();
    });
  }

  private stopRoomWatch() {
    this.roomUnsub?.();
    this.roomUnsub = null;
  }

  private launch(launch: LaunchConfig) {
    this.hideCoursePreview();
    this.registry.set("launch", launch);
    this.registry.set("courseId", launch.courseId);
    this.scene.start("practice");
  }

  private onPointer(pointer: Phaser.Input.Pointer) {
    const at = pointerInView(this.game.canvas, pointer.event);
    if (!at) return;
    const id = hitHudButton(this.buttons(), at.x, at.y);
    if (!id) return;
    this.click(id);
  }

  private openClubhouse() {
    const room = this.state.room;
    const online = room?.network === "rtdb";
    const launch: ClubhouseLaunch = {
      roomCode: online && room ? room.code : null,
      returnTo: "lobby",
      courseId: room?.courseId ?? "practice",
      host: room?.host === true,
      seatUids: room && online ? onlineSeatsFromRoom(room).map((seat) => seat.uid) : [],
    };
    this.registry.set("clubhouseLaunch", launch);
    // Sleep (not start) so room watch + seat UI survive klubbhus round-trip.
    if (this.scene.isActive("clubhouse") || this.scene.isSleeping("clubhouse")) {
      this.scene.stop("clubhouse");
    }
    if (this.scene.isActive("shop") || this.scene.isSleeping("shop")) {
      this.scene.stop("shop");
    }
    this.scene.sleep();
    this.scene.launch("clubhouse");
  }

  private click(id: string) {
    if (id === "name") {
      void this.runRename();
      return;
    }
    if (id === "clubhouse" || id === "shop") {
      this.openClubhouse();
      return;
    }
    if (id === "account") {
      this.openAccount();
      return;
    }
    if (id === "account:google") {
      this.accountCursor = 0;
      void this.runGoogle();
      return;
    }
    if (id === "account:email") {
      this.accountCursor = 1;
      void this.runEmail();
      return;
    }
    if (id === "account:back") {
      this.closeAccount();
      return;
    }
    if (this.accountOpen) return;
    if (id.startsWith("home:")) {
      const item = id.slice(5);
      const index = HOME_ITEMS.findIndex((entry) => entry === item);
      if (index < 0) return;
      this.state = setLobbyCursor(this.state, index);
      this.confirm();
      return;
    }
    if (id.startsWith("play:")) {
      const item = id.slice(5);
      const index = PLAY_ITEMS.findIndex((entry) => entry === item);
      if (index < 0) return;
      this.state = setLobbyCursor(this.state, index);
      this.confirm();
      return;
    }
    if (id.startsWith("join:slot:")) {
      const slot = Number(id.slice("join:slot:".length));
      this.state = cycleJoinSlot(this.state, slot, 1);
      this.draw();
      return;
    }
    if (id === "join:go") {
      this.confirm();
      return;
    }
    if (id === "join:erase") {
      this.state = backspaceJoinCode(this.state);
      this.draw();
      return;
    }
    if (id === "join:back") {
      this.back();
      return;
    }
    if (id.startsWith("room:")) {
      const item = id.slice(5);
      const index = ROOM_ITEMS.findIndex((entry) => entry === item);
      if (index < 0) return;
      this.state = setLobbyCursor(this.state, index);
      this.confirm();
    }
  }

  private buttons() {
    if (this.accountOpen) return accountPanelButtons(this.accountCursor, this.accountBusy);
    switch (this.state.screen) {
      case "home":
        return [
          ...lobbyHomeButtons(this.state),
          lobbyNameButton(),
          lobbyAccountButtonBesideName(),
          lobbyShopButton(),
        ];
      case "play":
        return lobbyPlayButtons(this.state);
      case "join":
        return [...lobbyJoinSlots(this.state), ...lobbyJoinButtons()];
      case "room":
        return [
          ...lobbyRoomButtons(this.state),
          lobbyRoomNameButton(this.state.playerName),
          lobbyRoomShopButton(),
        ];
      default: {
        const _exhaustive: never = this.state.screen;
        throw new Error(`Okänd lobby: ${_exhaustive}`);
      }
    }
  }

  private bakeLobbyTown() {
    if (this.textures.exists("lobby-town")) this.textures.remove("lobby-town");
    const canvas = document.createElement("canvas");
    canvas.width = VIEW_W;
    canvas.height = VIEW_H;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Lobbytorget fick ingen rityta.");
    paintLobbyTown(ctx, VIEW_W, VIEW_H);
    this.textures.addCanvas("lobby-town", canvas);
    this.add.image(0, 0, "lobby-town").setOrigin(0, 0).setScrollFactor(0).setDepth(0);
  }

  private paintCoursePreviewFrame() {
    const { x, y, w, h } = COURSE_PREVIEW;
    this.gfx.fillStyle(UI.ink, 1);
    this.gfx.fillRect(x - 3, y - 3, w + 6, h + 6);
    this.gfx.fillStyle(UI.navy, 1);
    this.gfx.fillRect(x - 2, y - 2, w + 4, h + 4);
    this.gfx.fillStyle(UI.sky, 1);
    this.gfx.fillRect(x - 1, y - 1, w + 2, h + 2);
    strokeRect(this.gfx, x, y, w, h, UI.ink);
  }

  private showCoursePreview() {
    const item = playItemAt(this.state.cursor);
    const courseId: CourseChoice = item === "back" ? "practice" : item;
    if (this.previewCourseId === courseId && this.previewImage) {
      this.previewImage.setVisible(true);
      return;
    }
    const key = `course-preview-${courseId}`;
    if (this.textures.exists(key)) this.textures.remove(key);
    const canvas = document.createElement("canvas");
    canvas.width = COURSE_PREVIEW.w;
    canvas.height = COURSE_PREVIEW.h;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Banöversikt fick ingen rityta.");
    paintCourseOverview(ctx, courseId, COURSE_PREVIEW.w, COURSE_PREVIEW.h);
    this.textures.addCanvas(key, canvas);
    if (this.previewImage) this.previewImage.destroy();
    this.previewImage = this.add
      .image(COURSE_PREVIEW.x, COURSE_PREVIEW.y, key)
      .setOrigin(0, 0)
      .setScrollFactor(0)
      .setDepth(2);
    this.previewCourseId = courseId;
  }

  private hideCoursePreview() {
    if (this.previewImage) this.previewImage.setVisible(false);
  }

  private draw() {
    this.gfx.clear();
    paintTextOutlined(
      this.gfx,
      "PIXDISC",
      Math.round((VIEW_W - textWidth("PIXDISC", 2)) / 2),
      10,
      UI.gold,
      UI.ink,
      2,
    );
    paintTextOutlined(
      this.gfx,
      "BARA VÄNNER",
      Math.round((VIEW_W - textWidth("BARA VÄNNER")) / 2),
      30,
      UI.cream,
      UI.ink,
      1,
    );
    const name = this.state.playerName.toUpperCase();
    paintTextOutlined(
      this.gfx,
      name,
      Math.round((VIEW_W - textWidth(name)) / 2),
      44,
      UI.paper,
      UI.ink,
      1,
    );
    const status = accountStatusLine(this.account);
    paintTextOutlined(
      this.gfx,
      status,
      Math.round((VIEW_W - textWidth(status)) / 2),
      54,
      this.account.durable ? UI.gold : UI.rust,
      UI.ink,
      1,
    );

    if (this.accountOpen) {
      this.hideCoursePreview();
      this.paintAccount();
    } else {
      switch (this.state.screen) {
        case "home":
          this.hideCoursePreview();
          drawWindow(this.gfx, 120, 64, 272, 100);
          if (this.state.joinError) {
            paintText(this.gfx, this.state.joinError, 136, 168, UI.rust, 1);
          }
          break;
        case "play":
          drawWindow(this.gfx, 56, 62, 400, 176);
          paintText(this.gfx, "VÄLJ BANA", 72, 70, UI.rust, 1);
          this.paintCoursePreviewFrame();
          this.showCoursePreview();
          break;
        case "join":
          this.hideCoursePreview();
          drawWindow(this.gfx, 120, 72, 272, 108);
          paintText(this.gfx, "RUMSKOD  KLICKA ELLER SKRIV", 136, 84, UI.ink, 1);
          if (this.state.joinError) {
            paintText(this.gfx, this.state.joinError, 136, 186, UI.rust, 1);
          }
          break;
        case "room":
          this.hideCoursePreview();
          drawWindow(this.gfx, 96, 62, 320, 176);
          if (this.state.room) {
            paintText(this.gfx, `RUM  ${this.state.room.code}`, 112, 72, UI.rust, 1);
            paintText(
              this.gfx,
              `${roomStatusLabel(this.state.room.status)}  ·  ${roomNetworkStatusLabel(this.state.room.network)}`,
              112,
              86,
              UI.navy,
              1,
            );
            paintText(this.gfx, "SPELARE", ROOM_SEAT_CHROME.x, ROOM_SEAT_CHROME.headerY, UI.navy, 1);
            seatChromeLines(this.state.room.seats).forEach((line, index) => {
              paintText(
                this.gfx,
                formatSeatLabel(line),
                ROOM_SEAT_CHROME.x,
                seatLineY(index),
                line.you ? UI.rust : line.empty ? UI.muted : UI.ink,
                1,
              );
            });
          }
          break;
        default: {
          const _exhaustive: never = this.state.screen;
          throw new Error(`Okänd lobby: ${_exhaustive}`);
        }
      }
    }

    drawButtons(this.gfx, this.buttons());
    const klirr = `${this.profile.klirr} KLIRR`;
    const net = lobbyNetworkLabel();
    const klirrW = textWidth(klirr) + 10;
    const netW = textWidth(net) + 10;
    drawWindow(this.gfx, 4, VIEW_H - 24, klirrW, 18);
    paintText(this.gfx, klirr, 9, VIEW_H - 19, UI.gold, 1);
    drawWindow(this.gfx, Math.round((VIEW_W - netW) / 2), VIEW_H - 24, netW, 18);
    paintText(this.gfx, net, Math.round((VIEW_W - textWidth(net)) / 2), VIEW_H - 19, UI.cream, 1);
  }

  private paintAccount() {
    drawWindow(this.gfx, 112, 64, 288, 156);
    paintText(this.gfx, "KONTO", 128, 74, UI.rust, 1);
    paintText(this.gfx, this.account.headline, 128, 88, UI.ink, 1);
    paintText(this.gfx, this.account.hint, 128, 102, UI.navy, 1);
    paintText(this.gfx, "GOOGLE ELLER E-POST", 128, 116, UI.ink, 1);
    paintText(this.gfx, "HÄMTAR KLÄDER PÅ NY ENHET", 128, 128, UI.navy, 1);
    paintText(this.gfx, `NAMN  ${this.state.playerName.toUpperCase()}  N`, 128, 140, UI.ink, 1);
    if (this.accountMsg) {
      paintText(this.gfx, this.accountMsg, 128, 152, UI.rust, 1);
    }
  }
}
