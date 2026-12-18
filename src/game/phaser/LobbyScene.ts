import { drawSkills, skillHit, UPGRADE_X } from "./skillHud";
import { readProgress, saveProgress, SKILLS, upgrade } from "../sim/skills";
import { drawPlayerPreview } from "@/game/phaser/clothesHud";
import { lookFromProfile } from "@/profile/clothes";
import { paintModel } from "@/game/phaser/models";
import { resolveCourseDef } from "@/content/courses/catalog";
import Phaser from "phaser";
import { type AccountSnapshot } from "@/cloud/account";
import { promptEmailPassword } from "@/cloud/email-form";
import {
  connectEmail,
  connectGoogle,
  hydrateCloudProfile,
  peekAccount,
  rtdbClient,
  watchAccount,
  persistProfile,
} from "@/cloud/firebase-client";
import { LobbyDirectory, type Directory } from "@/cloud/lobby-directory";
import { directoryPanel } from "./directoryHud";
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
  private directory?: LobbyDirectory;
  private listings: Directory | null = null;
  private directoryPage = 0;
  private state!: LobbyState;
  private gfx!: Phaser.GameObjects.Graphics;
  private account: AccountSnapshot = peekAccount();
  accountOpen = false;
  private skillsOpen = false;
  private skillCursor = 0;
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
    p: Phaser.Input.Keyboard.Key;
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
    this.skillsOpen = false;
    this.previewImage = null;
    this.previewCourseId = null;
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
      p: Phaser.Input.Keyboard.KeyCodes.P,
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
    const client = rtdbClient();
    this.directory = client ? new LobbyDirectory(client, data => {
      this.listings = data;
      this.directoryPage = 0;
      if (this.state.screen === "join" && this.sys.isActive()) this.draw();
    }) : undefined;
    const stopAccountWatch = watchAccount(account => {
      this.account = account;
      if (this.sys.isActive()) this.draw();
    });
    const onWake = () => {
      this.account = peekAccount();
      this.profile = this.registry.get("profile") as Profile;
      this.draw();
    };
    this.events.on(Phaser.Scenes.Events.WAKE, onWake);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.events.off(Phaser.Scenes.Events.WAKE, onWake);
      this.input.off("pointerdown", this.onPointer, this);
      this.directory?.close();
      stopAccountWatch();
      this.stopRoomWatch();
      keyboard.off("keydown", this.onKey, this);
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
      courseId: room?.courseId ?? null,
      confirming: this.confirming,
      inClubhouse: this.scene.isActive("clubhouse"),
      seats: (room?.seats ?? []).map((seat) => ({
        uid: seat.uid,
        name: seat.name,
        ready: seat.ready,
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

  private toggleSkills() {
    this.skillsOpen = !this.skillsOpen;
    this.input.keyboard?.resetKeys();
    this.draw();
  }

  private raiseSkill() {
    const id = this.profile.profileId;
    const current = readProgress(window.localStorage, id);
    const next = upgrade(current, SKILLS[this.skillCursor]!);
    if (next !== current) saveProgress(window.localStorage, id, next);
  }

  update() {
    if (this.hydrating || this.confirming || this.accountBusy || this.renaming) return;
    const down = Phaser.Input.Keyboard.JustDown;
    if (down(this.keys.p) && this.state.screen === "home" && !this.accountOpen) {
      this.toggleSkills();
      return;
    }
    if (this.skillsOpen) {
      if (down(this.keys.esc)) this.toggleSkills();
      else if (down(this.keys.up)) this.skillCursor = (this.skillCursor + 2) % 3;
      else if (down(this.keys.down)) this.skillCursor = (this.skillCursor + 1) % 3;
      else if (down(this.keys.enter)) this.raiseSkill();
      else return;
      this.draw();
      return;
    }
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
      this.state.screen === "home" && Phaser.Input.Keyboard.JustDown(this.keys.k)
    ) {
      this.openShop();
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
    if (keyboard) {
      // The form receives keyup for the shortcut that opened it.
      keyboard.resetKeys();
      keyboard.enabled = false;
    }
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
    if (keyboard) {
      // The form receives keyup for the shortcut that opened it.
      keyboard.resetKeys();
      keyboard.enabled = false;
    }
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
    if (this.waitingRoom) void this.backend.leave?.(this.waitingRoom, this.state.playerUid).catch(() => undefined);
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
    if (this.sys.isActive() && !this.scene.isActive("clubhouse")) this.openClubhouse();
    this.roomUnsub = this.backend.watch(code, youUid, (next) => {
      if (this.state.screen !== "room") return;
      if (this.state.room?.code !== code) return;
      // Returning before the host must not replay the completed round.
      const previous = this.registry.get("launch") as LaunchConfig | undefined;
      if (!next.host && next.status === "playing" && previous?.roomCode === code &&
          previous.roundId === next.roundId) {
        this.state = { ...this.state, room: { ...next, status: "lobby" } };
        this.draw();
        return;
      }
      this.state = { ...this.state, room: next, joinError: null };
      // Host start flips status → playing; joiners enter the same hole.
      if (next.status === "playing" && !next.host && next.network === "rtdb") {
        this.stopRoomWatch();
        this.launch(launchFromRoom(next, youUid));
        return;
      }
      this.draw();
    }, () => {
      if (this.waitingRoom?.code !== code) return;
      this.stopRoomWatch();
      this.state = { ...leaveToHome(this.state), joinError: "GRUPPEN STÄNGDES" };
      this.scene.stop("shop");
      this.scene.stop("clubhouse");
      this.scene.wake();
    });
  }

  private stopRoomWatch() {
    this.roomUnsub?.();
    this.roomUnsub = null;
  }

  get waitingRoom() {
    return this.state.screen === "room" ? this.state.room : null;
  }

  get roomBusy() {
    return this.confirming || this.hydrating || this.renaming;
  }

  async chooseRoomCourse(courseId: CourseChoice) {
    const room = this.waitingRoom;
    if (!room?.host || this.roomBusy) return false;
    this.confirming = true;
    try {
      await this.backend.patch({ ...room, courseId });
      if (this.waitingRoom?.code !== room.code) return false;
      this.state = { ...this.state, room: { ...this.waitingRoom, courseId } };
      return true;
    } catch {
      return false;
    } finally {
      this.confirming = false;
    }
  }

  setLocalReady(ready: boolean) {
    const room = this.waitingRoom;
    if (room?.network !== "local") return;
    this.state = { ...this.state, room: { ...room, seats: room.seats.map(s => s.you ? { ...s, ready } : s) } };
  }

  async roomAction(action: "start" | "back" | "name") {
    if (!this.waitingRoom || this.roomBusy) return;
    if (action === "back") return this.back();
    if (action === "name") return this.runRename();
    if (!this.waitingRoom.host) return;
    this.state = setLobbyCursor(this.state, ROOM_ITEMS.indexOf(action));
    await this.confirm();
  }

  private launch(launch: LaunchConfig) {
    if (this.scene.isActive("shop")) this.scene.stop("shop");
    if (this.scene.isActive("clubhouse") || this.scene.isSleeping("clubhouse")) this.scene.stop("clubhouse");
    this.hideCoursePreview();
    this.registry.set("launch", launch);
    this.registry.set("courseId", launch.courseId);
    this.scene.start("practice");
  }

  private onPointer(pointer: Phaser.Input.Pointer) {
    const at = pointerInView(this.game.canvas, pointer.event);
    if (!at) return;
    if (this.hydrating || this.accountBusy || this.renaming || this.confirming) return;
    if (this.state.screen === "home" && !this.accountOpen) {
      const hit = skillHit(at.x, at.y, this.skillsOpen, true);
      if (hit === "toggle") {
        this.toggleSkills();
        return;
      }
      if (this.skillsOpen) {
        if (hit) {
          this.skillCursor = SKILLS.indexOf(hit);
          if (at.x >= UPGRADE_X) this.raiseSkill();
          this.draw();
        }
        return;
      }
    }
    const id = hitHudButton(this.buttons(), at.x, at.y);
    if (!id) return;
    this.click(id);
  }

  private openShop() {
    if (this.state.screen !== "home") return;
    this.registry.set("shopLaunch", { roomCode: null, returnTo: "lobby" });
    this.scene.sleep();
    this.scene.launch("shop");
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
    if (id.startsWith("group:")) {
      this.state = { ...this.state, joinCode: id.slice(6) };
      void this.confirm();
      return;
    }
    if (id.startsWith("directory:")) {
      this.directoryPage += id === "directory:prev" ? -1 : 1;
      this.draw();
      return;
    }
    if (id === "name") {
      void this.runRename();
      return;
    }
    if (id === "shop") {
      this.openShop();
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
        return [
          ...[...lobbyJoinSlots(this.state), ...lobbyJoinButtons()].map(b => ({ ...b, x: b.x - 114 })),
          ...directoryPanel(this.listings, this.directoryPage),
        ];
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

  private paintCourseDetails() {
    const id = playItemAt(this.state.cursor);
    if (id === "back") return;
    const course = resolveCourseDef(id);
    const par = course.holes.reduce((total, hole) => total + hole.par, 0);
    const length = course.holes.reduce((total, hole) => total + hole.lengthM, 0);
    paintText(this.gfx, course.name.toUpperCase().replace(" · ", " / "), 72, 210, UI.navy);
    paintText(this.gfx, course.holes.length + " HÅL   PAR " + par + "   " + length + " M", 72, 184, UI.ink);
    if (id === "jarva-front9") {
      paintText(this.gfx, "KÄLLA  UDISC / JARVADISCGOLFPARK.COM   PROVISORISK KARTA", 72, 222, UI.muted);
    } else if (id === "jarva-back18") {
      paintText(this.gfx, "PROVISORISK KARTA", 72, 222, UI.muted);
    }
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
    this.directory?.sync(this.state);
    this.gfx.clear();
    // Solid 2 px outline around the whole word, including its diagonal corners.
    const logo = (pad: number, offset: number, color: number) => paintText({
      fillStyle: () => this.gfx.fillStyle(color, 1),
      fillRect: (x, y, w, h) => this.gfx.fillRect(x - pad, y + offset - pad, w + pad * 2, h + pad * 2),
    }, "PIXDISC", 171, 7, color, 3);
    logo(2, 2, UI.ink);
    logo(2, 0, UI.ink);
    logo(0, 2, 0xb24925);
    logo(0, 0, 0xffde55);
    paintModel(this.gfx, "flyer", 313, 10);
    this.gfx.fillStyle(UI.paper, 1);
    this.gfx.fillRect(298, 17, 12, 1);
    this.gfx.fillRect(305, 20, 6, 1);
    const name = this.state.playerName.toUpperCase();
    const status = this.hydrating ? "HÄMTAR KONTO" : accountStatusLine(this.account);
    const identity = name + "  /  " + status;
    if (!this.skillsOpen) paintTextOutlined(this.gfx, "DISCGOLF", 232, 36, UI.cream, UI.navy);
    paintTextOutlined(this.gfx, identity, Math.round((VIEW_W - textWidth(identity)) / 2),
      49, UI.paper, UI.ink);

    if (this.accountOpen) {
      this.hideCoursePreview();
      this.paintAccount();
    } else {
      switch (this.state.screen) {
        case "home":
          this.hideCoursePreview();
          drawWindow(this.gfx, 120, 68, 272, 82);
          if (this.state.joinError) {
            paintText(this.gfx, this.state.joinError, 136, 159, UI.rust, 1);
          }
          break;
        case "play":
          drawWindow(this.gfx, 56, 62, 400, 176);
          paintText(this.gfx, "VÄLJ BANA", 72, 70, UI.rust, 1);
          this.paintCoursePreviewFrame();
          this.showCoursePreview();
          this.paintCourseDetails();
          break;
        case "join":
          this.hideCoursePreview();
          directoryPanel(this.listings, this.directoryPage, this.gfx);
          if (this.state.joinError) {
            paintText(this.gfx, this.state.joinError, 18, 171, UI.rust, 1);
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
    paintText(this.gfx, klirr, 9, VIEW_H - 19, UI.rust, 1);
    drawWindow(this.gfx, Math.round((VIEW_W - netW) / 2), VIEW_H - 24, netW, 18);
    paintText(this.gfx, net, Math.round((VIEW_W - textWidth(net)) / 2), VIEW_H - 19, UI.navy, 1);
    if (this.state.screen === "home" && !this.accountOpen) {
      drawSkills(this.gfx, readProgress(window.localStorage, this.profile.profileId), this.skillsOpen, this.skillCursor, true);
    }
  }

  private paintAccount() {
    drawWindow(this.gfx, 112, 64, 288, 166);
    drawPlayerPreview(this.gfx, lookFromProfile(this.profile), 344, 83);
    paintText(this.gfx, "KONTO", 128, 74, UI.rust, 1);
    paintText(this.gfx, this.account.headline, 128, 88, UI.ink, 1);
    paintText(this.gfx, this.account.hint, 128, 102, UI.navy, 1);
    paintText(this.gfx, "GOOGLE ELLER E-POST", 128, 116, UI.ink, 1);
    paintText(this.gfx, "HÄMTAR KLÄDER PÅ NY ENHET", 128, 128, UI.navy, 1);
    paintText(this.gfx, `NAMN  ${this.state.playerName.toUpperCase()}  N`, 128, 138, UI.ink, 1);
    if (this.accountMsg) {
      paintText(this.gfx, this.accountMsg, 128, 214, UI.rust, 1);
    }
  }
}
