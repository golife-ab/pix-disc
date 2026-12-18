import { LobbySkills } from "./lobbySkills";
import { walkTo } from "@/game/sim/walkbounds";
import Phaser from "phaser";
import { fetchBulletinBoard, publishBulletinBoard } from "@/cloud/bulletin-api";
import { getClubPresenceSync } from "@/cloud/club-presence-client";
import {
  remoteClubPresenceExcept,
  type ClubPresence,
  type ClubPresenceFrame,
  type ClubPresencePose,
} from "@/cloud/club-presence";
import type { ClubPresenceSync } from "@/cloud/club-presence-sync";
import { getIdToken } from "@/cloud/firebase-client";
import type { LobbyScene } from "./LobbyScene";
import { COURSE_CHOICES } from "@/content/courses/catalog";
import { courseBoardButtons, drawCourseBoard, drawRoomHeader } from "./roomBoard";
import {
  CLUB_SPAWN,
  CLUB_WORLD,
  clubHotspots,
  hotspotCenter,
  nearestHotspot,
  type ClubHotspot,
} from "@/content/clubhouse-floor";
import { addInterior } from "@/game/phaser/interiorArt";
import { paintWornBag } from "@/game/phaser/models";
import { drawButtons, hitHudButton } from "@/game/phaser/hudButtons";
import { drawNameplate } from "./pixelUi";
import { pointerInView } from "@/game/phaser/pointer";
import {
  clubhouseActionButtons,
  drawBoardPanel,
  drawClubhouseChrome,
  drawHotspotHint,
  paintClubHotspot,
  paintClubhouseRoom,
  type ClubhouseLaunch,
} from "@/game/phaser/clubhouseHud";
import type { ShopLaunch } from "@/game/phaser/shopHud";
import {
  paintPlayer,
  poseFromWalk,
  tickWalkClock,
  walkFrameAt,
  type PlayerFrame,
  type Pose,
} from "@/game/phaser/sprites";
import { SHADOW_H, SHADOW_W, paintShadow } from "@/game/phaser/worldArt";
import {
  entryFromProfile,
  leaderboardRows,
  type LeaderboardEntry,
  type LeaderboardRow,
} from "@/game/sim/leaderboard";
import {
  asCourseChoice,
  type LaunchConfig,
} from "@/game/sim/lobby";
import {
  buildReadyGroup,
  readyPadLabel,
  togglePadReady,
  type ReadyMember,
} from "@/game/sim/ready-pad";
import { lookFromProfile, resolveClothes } from "@/profile/clothes";
import { type Profile } from "@/profile/profile";

const WALK_PX_PER_SEC = 70;

type RemoteClubVisual = {
  uid: string;
  canvas: HTMLCanvasElement;
  texture: Phaser.Textures.CanvasTexture;
  player: Phaser.GameObjects.Image;
  shadow: Phaser.GameObjects.Image;
  paintedKey: string;
  presence: ClubPresence;
};

export class ClubhouseScene extends Phaser.Scene {
  private profile!: Profile;
  private launch!: ClubhouseLaunch;
  private spots = clubHotspots();
  private hud!: Phaser.GameObjects.Graphics;
  private player!: Phaser.GameObjects.Image;
  private playerShadow!: Phaser.GameObjects.Image;
  private playerCanvas!: HTMLCanvasElement;
  private playerTexture!: Phaser.Textures.CanvasTexture;
  private paintedKey = "";
  private playerX: number = CLUB_SPAWN.x;
  private playerY: number = CLUB_SPAWN.y;
  private pose: Pose = "front";
  private facingLeft = false;
  private walkClock = 0;
  private playerFrame: PlayerFrame = "idle";
  private skills!: LobbySkills;
  private boardOpen = false;
  private courseCursor = 0;
  private get lobby() { return this.scene.get("lobby") as LobbyScene; }
  private get room() { return this.lobby.waitingRoom; }
  private menuKeys!: Phaser.Input.Keyboard.Key[];
  private boardRows: LeaderboardRow[] = [];
  private message: string | null = null;
  private leaving = false;
  private padReady = false;
  private starting = false;
  private scoresOpen = false;
  private remotes: ClubPresence[] = [];
  private presenceSync: ClubPresenceSync | null = null;
  private presenceUnsub: (() => void) | null = null;
  private lastPresencePublishAt = 0;
  private remoteSeats = new Map<string, RemoteClubVisual>();
  private keys!: {
    up: Phaser.Input.Keyboard.Key;
    down: Phaser.Input.Keyboard.Key;
    left: Phaser.Input.Keyboard.Key;
    right: Phaser.Input.Keyboard.Key;
    space: Phaser.Input.Keyboard.Key;
    enter: Phaser.Input.Keyboard.Key;
    esc: Phaser.Input.Keyboard.Key;
    p: Phaser.Input.Keyboard.Key;
    k: Phaser.Input.Keyboard.Key;
  };

  constructor() {
    super("clubhouse");
  }

  create() {
    this.profile = this.registry.get("profile") as Profile;
    this.skills = new LobbySkills(this.profile.profileId);
    this.launch = this.readLaunch();
    this.boardOpen = false;
    this.boardRows = leaderboardRows([entryFromProfile(this.profile)]);
    this.message = null;
    this.leaving = false;
    this.padReady = false;
    this.starting = false;
    this.scoresOpen = false;
    this.remotes = [];
    const seat = this.room?.seats.findIndex(s => s.you) ?? 0;
    this.playerX = CLUB_SPAWN.x + ([0, -118, 118, 0][seat] ?? 0);
    this.playerY = seat === 3 ? 140 : CLUB_SPAWN.y;
    this.ensureTextures();
    this.paintedKey = "";
    addInterior(this, this.room ? "waiting-room-floor" : "clubhouse-floor", CLUB_WORLD, (g) => {
      paintClubhouseRoom(g, CLUB_WORLD.w, CLUB_WORLD.h);
      for (const spot of this.spots) {
        paintClubHotspot(g, this.room && spot.id === "board" ? { ...spot, label: "BANOR  B" } : spot);
      }
    });
    this.hud = this.add.graphics().setScrollFactor(0).setDepth(10000);
    this.playerCanvas = document.createElement("canvas");
    this.playerCanvas.width = 16;
    this.playerCanvas.height = 16;
    if (this.textures.exists("club-player")) this.textures.remove("club-player");
    const added = this.textures.addCanvas("club-player", this.playerCanvas);
    if (!added) throw new Error("Klubbhusspelaren fick ingen textur.");
    this.playerTexture = added;
    this.playerShadow = this.add.image(this.playerX, this.playerY, "club-shadow").setOrigin(0.5, 0.5);
    this.player = this.add.image(this.playerX, this.playerY, "club-player").setOrigin(0.5, 1);
    this.paintLocalPlayer();
    const keyboard = this.input.keyboard;
    if (!keyboard) throw new Error("Tangentbordet saknas.");
    this.keys = keyboard.addKeys({
      up: Phaser.Input.Keyboard.KeyCodes.UP,
      down: Phaser.Input.Keyboard.KeyCodes.DOWN,
      left: Phaser.Input.Keyboard.KeyCodes.LEFT,
      right: Phaser.Input.Keyboard.KeyCodes.RIGHT,
      space: Phaser.Input.Keyboard.KeyCodes.SPACE,
      enter: Phaser.Input.Keyboard.KeyCodes.ENTER,
      esc: Phaser.Input.Keyboard.KeyCodes.ESC,
      p: Phaser.Input.Keyboard.KeyCodes.P,
      k: Phaser.Input.Keyboard.KeyCodes.K,
    }) as ClubhouseScene["keys"];
    this.menuKeys = ["B", "ONE", "TWO", "THREE", "FOUR", "N", "R", "T"].map(key => keyboard.addKey(key));
    keyboard.addCapture(["UP", "DOWN", "LEFT", "RIGHT", "SPACE", "ENTER", "ESC", "K"]);
    this.input.on("pointerdown", this.onPointer, this);
    this.cameras.main.setBounds(0, 0, CLUB_WORLD.w, CLUB_WORLD.h);
    this.cameras.main.setRoundPixels(true);
    this.cameras.main.centerOn(CLUB_WORLD.w / 2, CLUB_WORLD.h / 2);

    if (this.launch.roomCode) {
      this.presenceSync = getClubPresenceSync(this.launch.roomCode);
      this.presenceUnsub =
        this.presenceSync?.watchPresence((seats) => this.onRemotePresence(seats)) ?? null;
      this.publishLocalPresence(true);
    }

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.teardown, this);
    this.events.on(Phaser.Scenes.Events.WAKE, this.returnFromShop, this);
    this.drawHud();
    if (!this.room) {
      void this.refreshBoard();
      void this.publishBoard();
    }
  }

  private returnFromShop() {
    this.profile = this.registry.get("profile") as Profile;
    this.skills = new LobbySkills(this.profile.profileId);
    this.launch = this.readLaunch();
    this.leaving = false;
    this.paintLocalPlayer();
    if (!this.room) void this.refreshBoard();
  }

  private readLaunch(): ClubhouseLaunch {
    const raw = this.registry.get("clubhouseLaunch") as ClubhouseLaunch | undefined;
    return {
      roomCode: raw?.roomCode ?? null,
      returnTo: raw?.returnTo === "practice" ? "practice" : "lobby",
      courseId: asCourseChoice(raw?.courseId),
      host: raw?.host === true,
      seatUids: Array.isArray(raw?.seatUids) ? raw.seatUids.map(String) : [],
    };
  }

  private teardown() {
    this.events.off(Phaser.Scenes.Events.WAKE, this.returnFromShop, this);
    this.input.off("pointerdown", this.onPointer, this);
    this.presenceUnsub?.();
    this.presenceUnsub = null;
    const uid = this.profile?.profileId;
    if (this.presenceSync && uid) {
      void this.presenceSync.clearPresence(uid).catch(() => undefined);
    }
    this.presenceSync = null;
    this.clearRemoteSeats();
  }

  update(_time: number, delta: number) {
    if (this.leaving || !this.sys.isActive()) return;
    if (this.room && this.lobby.roomBusy) { this.input.keyboard?.resetKeys(); return; }
    if (this.room && this.room.courseId !== this.launch.courseId) {
      this.launch.courseId = this.room.courseId;
      this.setReady(false);
    }
    if (this.room?.host && this.room.status === "lobby" && !this.starting && this.canStartFromPad()) {
      this.starting = true;
      void this.roomAction("start").finally(() => {
        this.starting = false;
        if (this.room?.status === "lobby" && this.sys.isActive()) this.setReady(false);
      });
      return;
    }
    if (this.room && !this.boardOpen && this.skills.handleKeys(this.keys)) {
      this.input.keyboard?.resetKeys();
    } else if (!this.skills.open) {
      if (!this.boardOpen) this.walk(delta / 1000);
      this.handleKeys();
    }
    if (this.leaving || !this.sys.isActive() || !this.player) return;
    this.syncPlayerSprite();
    this.publishLocalPresence(false, this.time.now);
    this.drawHud();
  }

  private openScores() {
    this.scoresOpen = true;
    this.boardOpen = true;
    this.input.keyboard?.resetKeys();
    void this.refreshBoard();
    void this.publishBoard();
  }

  private openCourseBoard() {
    if (!this.room) return;
    this.courseCursor = COURSE_CHOICES.indexOf(this.room.courseId);
    this.message = null;
    this.boardOpen = true;
    this.input.keyboard?.resetKeys();
  }

  private async selectCourse(index: number) {
    if (!this.room?.host || this.lobby.roomBusy) return;
    this.courseCursor = index;
    this.message = "SPARAR";
    this.drawHud();
    if (await this.lobby.chooseRoomCourse(COURSE_CHOICES[index]!)) {
      this.message = null;
      this.closeBoard();
    } else this.message = "KUNDE INTE SPARA";
  }

  private async roomAction(action: "name" | "start") {
    const keyboard = this.input.keyboard;
    if (keyboard && action === "name") {
      keyboard.resetKeys();
      keyboard.enabled = false;
    }
    try {
      await this.lobby.roomAction(action);
      if (action === "name") this.profile = this.registry.get("profile") as Profile;
      if (action === "start" && this.room?.status !== "playing" && this.room?.network === "rtdb") {
        this.message = "KUNDE INTE STARTA";
      }
    } finally {
      if (keyboard && action === "name") keyboard.enabled = true;
    }
  }

  private handleKeys() {
    const down = Phaser.Input.Keyboard.JustDown;
    if (this.room) {
      const shortcut = this.menuKeys.findIndex(key => down(key));
      if (this.scoresOpen) {
        if (shortcut === 7 || down(this.keys.esc) || down(this.keys.space) || down(this.keys.enter)) this.closeBoard();
        return;
      }
      if (this.boardOpen) {
        if (down(this.keys.esc) || shortcut === 0) this.closeBoard();
        else if (!this.room.host) {
          if (down(this.keys.enter) || down(this.keys.space)) this.closeBoard();
        } else if (shortcut >= 1 && shortcut <= 4) void this.selectCourse(shortcut - 1);
        else if (down(this.keys.up)) this.courseCursor = (this.courseCursor + COURSE_CHOICES.length - 1) % COURSE_CHOICES.length;
        else if (down(this.keys.down)) this.courseCursor = (this.courseCursor + 1) % COURSE_CHOICES.length;
        else if (down(this.keys.enter) || down(this.keys.space)) void this.selectCourse(this.courseCursor);
        return;
      }
      if (shortcut === 0) return this.openCourseBoard();
      if (shortcut === 5) { void this.roomAction("name"); return; }
      if (shortcut === 7) return this.openScores();
      if (shortcut === 6) return this.setReady(!this.padReady);
      if (down(this.keys.enter)) return;
    }
    if (Phaser.Input.Keyboard.JustDown(this.keys.k)) {
      this.openShop();
      return;
    }
    if (Phaser.Input.Keyboard.JustDown(this.keys.esc)) {
      if (this.boardOpen) this.closeBoard();
      else this.leaveClubhouse();
      return;
    }
    if (
      Phaser.Input.Keyboard.JustDown(this.keys.space) ||
      Phaser.Input.Keyboard.JustDown(this.keys.enter)
    ) {
      this.onSpace();
    }
  }

  private walk(dt: number) {
    let mx = 0;
    let my = 0;
    if (this.keys.left.isDown) mx -= 1;
    if (this.keys.right.isDown) mx += 1;
    if (this.keys.up.isDown) my -= 1;
    if (this.keys.down.isDown) my += 1;
    const moving = mx !== 0 || my !== 0;
    this.walkClock = tickWalkClock(this.walkClock, dt, moving);
    if (!moving) {
      this.playerFrame = "idle";
      return;
    }
    if (mx !== 0 && my !== 0) {
      mx *= 0.7071;
      my *= 0.7071;
    }
    const from = { x: this.playerX, y: this.playerY };
    const next = walkTo(from, {
      x: from.x + mx * WALK_PX_PER_SEC * dt,
      y: from.y + my * WALK_PX_PER_SEC * dt,
    }, { minX: 16, maxX: 496, minY: 96, maxY: 272, buildings: [{ minX: 436, minY: 139, maxX: 484, maxY: 198 }] });
    this.playerX = next.x;
    this.playerY = next.y;
    const facing = poseFromWalk(mx, my);
    if (facing) {
      this.pose = facing.pose;
      this.facingLeft = facing.facingLeft;
    }
    this.playerFrame = walkFrameAt(this.walkClock);
  }

  private atHotspot(): ClubHotspot | null {
    return nearestHotspot(this.playerX, this.playerY, this.spots);
  }

  private readyMembers(): ReadyMember[] {
    if (this.room) return this.room.seats.flatMap(s =>
      s.empty || !s.uid ? [] : [{ uid: s.uid, name: s.name, ready: s.ready }]);
    const self: ReadyMember = {
      uid: this.profile.profileId,
      name: this.profile.name,
      ready: this.padReady,
    };
    const remotes = this.remotes.map((seat) => ({
      uid: seat.uid,
      name: seat.name,
      ready: seat.ready,
    }));
    return [self, ...remotes];
  }

  private readyGroup() {
    // Stable RNG for HUD — shuffle only when starting a round.
    return buildReadyGroup(this.readyMembers(), this.launch.courseId, () => 0.5);
  }

  private canStartFromPad(): boolean {
    const group = this.readyGroup();
    if (!group.allReady) return false;
    if (this.room && !this.room.host) return false;
    if (!this.launch.roomCode) return this.padReady;
    return this.launch.host && this.padReady;
  }

  private onSpace() {
    if (this.leaving) return;
    if (this.boardOpen) {
      this.closeBoard();
      return;
    }
    const spot = this.atHotspot();
    if (!spot) return;
    switch (spot.id) {
      case "board":
        if (this.room) return this.openCourseBoard();
        this.boardOpen = true;
        this.message = null;
        void this.refreshBoard();
        return;
      case "shopDoor":
        this.openShop();
        return;
      case "ready":
        this.onReadyPad();
        return;
      default: {
        const _exhaustive: never = spot.id;
        return _exhaustive;
      }
    }
  }

  private onReadyPad() {
    if (!this.room && this.canStartFromPad()) {
      const group = buildReadyGroup(this.readyMembers(), this.launch.courseId, Math.random);
      void this.startFromReadyPad(group.playerIds, group.names, group.firstTeeOrder);
      return;
    }
    this.setReady(togglePadReady(this.padReady));
  }

  private setReady(ready: boolean) {
    this.padReady = ready;
    this.lobby.setLocalReady(ready);
    this.message = this.padReady ? "START NÄR ALLA ÄR REDO" : "EJ REDO";
    this.publishLocalPresence(true);
  }

  private async startFromReadyPad(
    playerIds: string[],
    names: string[],
    firstTeeOrder: string[],
  ) {
    if (this.leaving) return;
    this.leaving = true;
    this.closeBoard();

    const orderedIds = firstTeeOrder.length === playerIds.length ? firstTeeOrder : playerIds;
    const nameById = new Map(playerIds.map((uid, i) => [uid, names[i] ?? "SPELARE"]));
    const orderedNames = orderedIds.map((uid) => nameById.get(uid) ?? "SPELARE");

    const launch: LaunchConfig = {
      courseId: this.launch.courseId,
      guest: orderedIds.length > 1,
      roomCode: this.launch.roomCode,
      online: Boolean(this.launch.roomCode),
      seats: orderedIds.map((uid, i) => ({ uid, name: orderedNames[i] ?? "SPELARE" })),
      youUid: this.launch.roomCode ? this.profile.profileId : undefined,
    };

    this.registry.set("launch", launch);
    this.registry.set("courseId", launch.courseId);
    this.scene.stop("lobby");
    this.scene.start("practice");
  }

  private closeBoard() {
    this.input.keyboard?.resetKeys();
    this.message = null;
    this.boardOpen = false;
    this.scoresOpen = false;
  }

  private async refreshBoard() {
    const local = entryFromProfile(this.profile);
    const remote = await fetchBulletinBoard();
    if (this.leaving) return;
    if (!remote.ok || remote.stub || remote.rows.length === 0) {
      this.boardRows = leaderboardRows([local]);
      return;
    }
    const hasLocal = remote.rows.some((row) => row.name === local.name);
    if (hasLocal) {
      this.boardRows = remote.rows;
      return;
    }
    const remoteEntries: LeaderboardEntry[] = remote.rows.map((row, i) => ({
      uid: `r${i}`,
      name: row.name,
      rating:
        row.ratingLabel === "ORANKAD"
          ? { status: "unranked" }
          : { status: "rated", rating: Number.parseInt(row.ratingLabel, 10) || 900 },
      bests: {},
    }));
    this.boardRows = leaderboardRows([local, ...remoteEntries], 8);
  }

  private async publishBoard() {
    await publishBulletinBoard(getIdToken, {
      name: this.profile.name,
      bests: this.profile.bests,
      roundRatings: [],
    });
  }

  private openShop() {
    if (this.leaving) return;
    this.leaving = true;
    this.closeBoard();
    this.setReady(false);
    const launch: ShopLaunch = {
      roomCode: this.launch.roomCode,
      returnTo: "clubhouse",
    };
    this.registry.set("shopLaunch", launch);
    if (this.scene.isActive("shop") || this.scene.isSleeping("shop")) {
      this.scene.stop("shop");
    }
    this.scene.sleep();
    this.scene.launch("shop");
  }

  private leaveClubhouse() {
    if (this.leaving) return;
    this.leaving = true;
    this.closeBoard();
    if (this.room) void this.lobby.roomAction("back");
    const target = this.launch.returnTo === "practice" ? "practice" : "lobby";
    this.scene.wake(target);
    this.scene.stop();
  }

  private onPointer(pointer: Phaser.Input.Pointer) {
    const at = pointerInView(this.game.canvas, pointer.event);
    if (!at) return;
    if (this.room) {
      if (this.lobby.roomBusy) return;
      if (this.skills.open) {
        this.skills.pointer(at.x, at.y);
        this.input.keyboard?.resetKeys();
        return;
      }
      if (this.scoresOpen) return this.closeBoard();
      if (this.boardOpen) {
        const choice = hitHudButton(courseBoardButtons(this.room, this.courseCursor), at.x, at.y);
        if (choice) void this.selectCourse(COURSE_CHOICES.findIndex(id => id === choice));
        else if (at.y >= 206 || at.y < 48 || at.x < 84 || at.x > 428) this.closeBoard();
        return;
      }
      if (at.y >= 48 && at.y <= 82 && ((at.x >= 94 && at.x <= 146) || (at.x >= 366 && at.x <= 418))) return this.openScores();
      if (at.x >= 440 && at.x <= 480 && at.y >= 140 && at.y <= 196) return this.openShop();
      if (at.x >= 196 && at.x <= 316 && at.y >= 36 && at.y <= 96) return this.openCourseBoard();
    }
    const id = hitHudButton(this.buttons(), at.x, at.y);
    if (!id) return;
    switch (id) {
      case "club:skills":
        this.skills.toggle();
        this.input.keyboard?.resetKeys();
        return;
      case "club:scores": this.openScores(); return;
      case "club:board": this.openCourseBoard(); return;
      case "club:ready": this.setReady(!this.padReady); return;
      case "club:space":
        this.onSpace();
        return;
      case "club:leave":
        this.leaveClubhouse();
        return;
      case "club:esc":
        if (this.boardOpen) this.closeBoard();
        else this.leaveClubhouse();
        return;
      default:
        return;
    }
  }

  private buttons() {
    const spot = this.atHotspot();
    const group = this.readyGroup();
    const atReady = spot?.id === "ready";
    const label =
      atReady
        ? this.canStartFromPad()
          ? "STARTA"
          : readyPadLabel(group, this.padReady)
        : (spot?.label ?? null);
    if (this.room) return [
      { id: "club:skills", x: 4, y: 268, w: 116, h: 16, label: this.skills.label, shortcut: "P", enabled: true, selected: this.skills.hasPoints },
      { id: "club:board", x: 124, y: 268, w: 74, h: 16, label: "BANOR", shortcut: "B", enabled: true },
      { id: "club:scores", x: 202, y: 268, w: 92, h: 16, label: "TOPPLISTA", shortcut: "T", enabled: true },
      { id: "club:ready", x: 298, y: 268, w: 94, h: 16, label: this.padReady ? "ÅNGRA REDO" : "REDO", shortcut: "R", enabled: !this.starting, selected: this.padReady },
      { id: "club:leave", x: 396, y: 268, w: 112, h: 16, label: "LÄMNA", shortcut: "ESC", enabled: true },
    ];
    return clubhouseActionButtons({
      atHotspot: Boolean(spot),
      boardOpen: this.boardOpen,
      hotspotLabel: label,
      canStart: atReady && this.canStartFromPad(),
    });
  }

  private drawHud() {
    this.hud.clear();
    if (this.room) {
      if (this.skills.open) return this.skills.draw(this.hud);
      drawRoomHeader(this.hud, this.room, this.message);
      if (this.scoresOpen) return drawBoardPanel(this.hud, this.boardRows);
      if (this.boardOpen) {
        drawCourseBoard(this.hud, this.room, this.courseCursor, this.message);
        return;
      }
    } else drawClubhouseChrome(this.hud, this.message, Boolean(this.presenceSync));
    const spot = this.atHotspot();
    if (spot && !this.boardOpen) {
      const c = hotspotCenter(spot);
      const group = this.readyGroup();
      const label =
        spot.id === "ready"
          ? this.canStartFromPad()
            ? "STARTA"
            : readyPadLabel(group, this.padReady)
          : spot.label;
      if (!this.room || spot.id !== "board") drawHotspotHint(this.hud, label, c.x, spot.y - 5);
    }
    for (const visual of this.remoteSeats.values()) {
      const p = visual.presence;
      drawNameplate(this.hud, p.name, p.x, p.y, p.ready);
    }
    if (this.boardOpen) drawBoardPanel(this.hud, this.boardRows);
    drawButtons(this.hud, this.buttons());
  }

  private syncPlayerSprite() {
    if (!this.player || !this.playerShadow) return;
    this.paintLocalPlayer();
    this.player.setPosition(this.playerX, this.playerY).setDepth(this.playerY);
    this.playerShadow.setPosition(this.playerX, this.playerY - 1).setDepth(this.playerY - 1);
  }

  private paintLocalPlayer() {
    const flip = this.facingLeft && this.pose === "side";
    const look = lookFromProfile(this.profile);
    const key = `${this.pose}:${flip ? "L" : "R"}:${this.playerFrame}:${look.hat}:${look.hair}:${look.shirt}:${look.pants}:${look.shoes}:${this.profile.bagSlots}`;
    if (key === this.paintedKey) return;
    this.paintedKey = key;
    const ctx = this.playerCanvas.getContext("2d");
    if (!ctx) return;
    paintPlayer(ctx, this.pose, resolveClothes(look), this.playerFrame);
    paintWornBag(ctx, this.pose, this.profile.bagSlots);
    this.playerTexture.refresh();
    this.player?.setFlipX(flip);
  }

  private ensureTextures() {
    if (!this.textures.exists("club-shadow")) {
      const canvas = document.createElement("canvas");
      canvas.width = SHADOW_W;
      canvas.height = SHADOW_H;
      const ctx = canvas.getContext("2d");
      if (ctx) paintShadow(ctx);
      this.textures.addCanvas("club-shadow", canvas);
    }
  }

  private localPresenceDraft() {
    return {
      uid: this.profile.profileId,
      name: this.profile.name,
      x: this.playerX,
      y: this.playerY,
      pose: this.pose as ClubPresencePose,
      facingLeft: this.facingLeft,
      frame: (this.playerFrame === "stepA" || this.playerFrame === "stepB"
        ? this.playerFrame
        : "idle") as ClubPresenceFrame,
      clothes: lookFromProfile(this.profile),
      bagSlots: this.profile.bagSlots,
      ready: this.padReady,
      courseId: this.launch.courseId,
    };
  }

  private publishLocalPresence(force: boolean, time = 0) {
    if (!this.presenceSync) return;
    if (!force && time - this.lastPresencePublishAt < 80) return;
    this.lastPresencePublishAt = time || this.time.now;
    void this.presenceSync.publishPresence(this.localPresenceDraft()).catch(() => undefined);
  }

  private onRemotePresence(seats: ClubPresence[]) {
    this.remotes = remoteClubPresenceExcept(seats, this.profile.profileId);
    const keep = new Set(this.remotes.map((seat) => seat.uid));
    for (const uid of [...this.remoteSeats.keys()]) {
      if (!keep.has(uid)) this.destroyRemoteSeat(uid);
    }
    for (const presence of this.remotes) {
      const existing = this.remoteSeats.get(presence.uid);
      if (existing) {
        existing.presence = presence;
        this.paintRemoteSeat(existing);
      } else {
        this.remoteSeats.set(presence.uid, this.createRemoteSeat(presence));
      }
    }
    this.placeRemoteSeats();
  }

  private createRemoteSeat(presence: ClubPresence): RemoteClubVisual {
    const key = `club-remote-${presence.uid}`;
    const canvas = document.createElement("canvas");
    canvas.width = 16;
    canvas.height = 16;
    if (this.textures.exists(key)) this.textures.remove(key);
    const texture = this.textures.addCanvas(key, canvas);
    if (!texture) throw new Error("Fjärrspelare fick ingen textur.");
    const visual: RemoteClubVisual = {
      uid: presence.uid,
      canvas,
      texture,
      player: this.add.image(0, 0, key).setOrigin(0.5, 1),
      shadow: this.add.image(0, 0, "club-shadow").setOrigin(0.5, 0.5),
      paintedKey: "",
      presence,
    };
    this.paintRemoteSeat(visual);
    return visual;
  }

  private paintRemoteSeat(visual: RemoteClubVisual) {
    const { presence } = visual;
    const flip = presence.facingLeft && presence.pose === "side";
    const c = presence.clothes;
    const key = `${presence.pose}:${flip ? "L" : "R"}:${presence.frame}:${c.hat}:${c.hair}:${c.shirt}:${c.pants}:${c.shoes}:${presence.bagSlots}`;
    if (key === visual.paintedKey) return;
    visual.paintedKey = key;
    const ctx = visual.canvas.getContext("2d");
    if (!ctx) return;
    paintPlayer(ctx, presence.pose, resolveClothes(c), presence.frame as PlayerFrame);
    paintWornBag(ctx, presence.pose, presence.bagSlots);
    visual.texture.refresh();
    visual.player.setFlipX(flip);
  }

  private placeRemoteSeats() {
    for (const visual of this.remoteSeats.values()) {
      const { presence } = visual;
      visual.player.setPosition(presence.x, presence.y).setDepth(presence.y).setVisible(true);
      visual.shadow
        .setPosition(presence.x, presence.y - 1)
        .setDepth(presence.y - 1)
        .setVisible(true);
    }
  }

  private destroyRemoteSeat(uid: string) {
    const visual = this.remoteSeats.get(uid);
    if (!visual) return;
    visual.player.destroy();
    visual.shadow.destroy();
    const key = `club-remote-${uid}`;
    if (this.textures.exists(key)) this.textures.remove(key);
    this.remoteSeats.delete(uid);
  }

  private clearRemoteSeats() {
    for (const uid of [...this.remoteSeats.keys()]) this.destroyRemoteSeat(uid);
  }
}
