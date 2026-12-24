import { createCourseMap, drawMapButton, MAP_BUTTON } from "./courseMap";
import { roundBoard } from "../sim/round-board";
import { paintCanvasModel, paintWornBag, paintGroundBag, bagOnGround } from "./models";
import Phaser from "phaser";
import { getIdToken, persistProfile } from "@/cloud/firebase-client";
import { promptDisplayName } from "@/cloud/name-form";
import { getPresenceSync } from "@/cloud/presence";
import { type PresenceSync } from "@/cloud/presence-sync";
import { withProfileBest } from "@/cloud/profile-merge";
import { getRoundSync } from "@/cloud/round";
import { makeRoundId, settleServerRound } from "@/cloud/wallet-api";
import { creditKlirr, klirrForFinishedRound } from "@/game/sim/klirr";
import { newThrowsSince, type RoomRound, type RoundSync } from "@/cloud/round-sync";
import { BEST_COURSE_IDS, withWallet } from "@/profile/profile";
import {
  remotePresenceExcept,
  type PresenceFrame,
  type RoomPresence,
} from "@/cloud/room-presence";
import { discFromId, type RoomThrowDraft, type RoomThrow } from "@/cloud/room-throw";
import { courseWind, resolveCourseDef } from "@/content/courses/catalog";
import { courseWindLabel } from "@/game/phaser/windHud";
import { holeFieldCm } from "@/content/courses/field";
import { aimDegreesToward } from "@/content/courses/geometry";
import type { CourseDef, HoleDef } from "@/content/courses/types";
import {
  achievementsFromHole,
  achievementsFromRound,
  achievementsFromThrow,
  ACHIEVEMENT_LABELS,
  loadAchievements,
  saveAchievements,
  unlockAchievements,
  type AchievementId,
} from "@/game/sim/achievements";
import { bankLie } from "../sim/water";
import { drawWaterChoice, waterButtons } from "./waterHud";
import { abandonThrow, canRethrow } from "../sim/rethrow";
import { bagDiscs, type BagDisc } from "@/content/discs";
import { resolveFlightRest } from "@/game/sim/flight-resolve";
import {
  classifyRemoteThrow,
  takePendingForHole,
} from "@/game/sim/pending-throws";
import {
  flightSampleIndex,
  partitionRemoteFlights,
} from "@/game/sim/remote-flights";
import { walkTo, type WalkBounds } from "@/game/sim/walkbounds";
import { suggestDiscSlot } from "@/game/sim/autoDisc";
import {
  cameraFollowTarget,
  type CameraFollowTarget,
} from "@/game/sim/camera-follow";
import {
  bagMenuActive,
  canOpenBag,
  canSwapDisc,
  closeBag,
  moveBagCursor,
  openBag,
  pickSlot,
  pickUpDisc,
  releaseAfterThrow,
  selectFromBag,
  selectedDisc,
  starterBagState,
  type BagState,
} from "@/game/sim/bag";
import type { LaunchConfig } from "@/game/sim/lobby";
import { lobbyResumeHome } from "@/game/sim/lobby-resume";
import { rankPlayers, recordGroupHole, resultsLaunchFromRound, type PlayerCard } from "@/game/sim/round-results";
import { drawSkills, skillHit, UPGRADE_X } from "./skillHud";
import { readProgress, saveProgress, holeXp, upgrade, SKILLS, release, INITIAL, powerLimit, type Progress } from "../sim/skills";
import { isPutt, puttPower, simulateThrow, type Flight } from "@/game/sim/flight";
import { cos1024, sin1024 } from "@/game/sim/trig";
import { type HoleState } from "@/game/sim/hole";
import {
  emptyScorecard,
  finishRound,
  loadBest,
  recordHole,
  saveBestIfBetter,
  toPar,
  totalStrokes,
  type PersonalBest,
  type RoundScorecard,
} from "@/game/sim/scorecard";
import {
  canStartNextHole,
  cycleActivePlayer,
  nextHoleTeeOrder,
  recordPlayerThrow,
  turnPlayerId,
  updateLie,
  playFromBank,
  type GroupHoleState,
} from "@/game/sim/group";
import {
  canChangeGroupSize,
  freshRuntimesForGroup,
  holeStateFromPlayer,
  lieFromRuntime,
  namesFromGroup,
  recreateGroupAtTee,
  renameGroupPlayer,
  toggleGuestNames,
  type PlayerRuntime,
} from "@/game/sim/hotseat";
import {
  beginThrowFromOb,
  canRetrieve,
  canThrowFrom,
  distanceCm,
  lieFlash,
  lieSpotForCurrentPlayer,
  lieWalkHint,
  mustRetrieve,
  shouldShowLieMarker,
  throwOrigin,
  walkSpaceLabel,
  walkThrowAction,
  type Point,
} from "@/game/sim/throwgate";
import { ensureAudio, playBasket, playBirdie, playThrow } from "@/game/audio/sfx";
import { drawClothesPanel } from "@/game/phaser/clothesHud";
import { paintTextOutlined } from "@/game/phaser/font";
import {
  courseButtons,
  drawButtons,
  hitHudButton,
  playActionButtons,
  rethrowButton,
} from "@/game/phaser/hudButtons";
import {
  courseSwitcherY,
  drawBagPanel,
  drawBanner,
  drawDpad,
  drawLieMarker,
  drawMessageBar,
  drawNameplate,
  drawScorePlate,
  drawThrowPanel,
  drawToast,
  dpadHit,
  hitBagSlot,
  holeInfoLine,
  prefersOnScreenDpad,
  type DpadDir,
  type ScoreHud,
} from "@/game/phaser/pixelUi";
import { pointerInView } from "@/game/phaser/pointer";
import { hitThrowHud, throwHudRows, type ThrowHudAction } from "@/game/phaser/throwHud";
import {
  bendSignFromSamples,
  DISC_SIZE,
  discFlightPose,
  headingFromSamples,
  REST_DISC_VIEW,
  resetDiscSpriteRotation,
  type DiscView,
} from "@/game/phaser/discView";
import {
  paintDisc,
  paintPlayer,
  poseFromAim,
  poseFromWalk,
  tickWalkClock,
  walkFrameAt,
  type PlayerFrame,
  type Pose,
} from "@/game/phaser/sprites";
import {
  BASKET_H,
  BASKET_W,
  SHADOW_H,
  SHADOW_W,
  TREE_H,
  TREE_VARIANT_COUNT,
  TREE_W,
  paintBasket,
  paintCourseTerrain,
  courseWalkBounds,
  inPond,
  paintShadow,
  paintTree,
} from "@/game/phaser/worldArt";
import {
  applyClothesHit,
  clothesHitFromKey,
  CLOTHES_HINT,
  hitClothes,
  lookFromProfile,
  pointerToHud,
  resolveClothes,
  type ClothesHit,
  type ClothesKey,
  type ClothesSlot,
} from "@/profile/clothes";
import { compactDisplayName, normalizeDisplayName } from "@/profile/display-name";
import type { Profile } from "@/profile/profile";

const VIEW_W = 512;
const VIEW_H = 288;
const WALK_CM_PER_SEC = 1400;
const DISC_KEYS = ["one", "two", "three", "four", "five", "six", "seven"] as const;

type Mode = "walk" | "aim" | "power" | "fly" | "clothes" | "bag";
type BagReturnMode = "walk" | "aim" | "power";

type RemoteFlight = {
  discId: BagDisc["id"];
  hyzer: number;
  id: string;
  playerId: string;
  flight: Flight;
  startedAt: number;
  previousLie: Point;
  sampleCount: number;
  /** ISO throw stamp — shared away order across clients. */
  at: string;
};

type RemoteFlightVisual = {
  disc: Phaser.GameObjects.Image;
  shadow: Phaser.GameObjects.Image;
  texture: Phaser.Textures.CanvasTexture;
  paintedKey: string;
};

type RemoteSeatVisual = {
  uid: string;
  canvas: HTMLCanvasElement;
  texture: Phaser.Textures.CanvasTexture;
  player: Phaser.GameObjects.Image;
  shadow: Phaser.GameObjects.Image;
  heldDisc: Phaser.GameObjects.Image;
  heldShadow: Phaser.GameObjects.Image;
  lieDisc: Phaser.GameObjects.Image;
  lieShadow: Phaser.GameObjects.Image;
  paintedKey: string;
  presence: RoomPresence;
};

function mod(value: number, span: number): number {
  const remainder = value % span;
  return remainder < 0 ? remainder + span : remainder;
}

export class PracticeScene extends Phaser.Scene {
  private profile!: Profile;
  private course!: CourseDef;
  private holeIndex = 0;
  private layout!: HoleDef;
  private pxPerMeter = 4;
  private worldW = 1024;
  private worldH = 640;
  private mode: Mode = "walk";
  private clothesCursor: ClothesSlot = "hat";
  private aim = 0;
  private hyzer = 0;
  private nose = 0;
  private height = 0;
  private progress: Progress = INITIAL;
  private map!: ReturnType<typeof createCourseMap>;
  private skillsOpen = false;
  private skillCursor = 0;
  private roundXp = 0;
  private power = 0;
  private powerStartedAt = 0;
  private flight: Flight | null = null;
  private flightStartedAt = 0;
  private waterBanks = new Map<string, Point>();
  private lastThrows = new Map<string, RoomThrowDraft>();
  private confirmRethrowUntil = 0;
  private penaltyUntil = 0;
  private sendingPenalty: RoomThrowDraft | null = null;
  private penaltyErrorUntil = 0;
  private achievements: AchievementId[] = [];
  private achievementFlashUntil = 0;
  private achievementFlashLabel = "";
  private cameraFollow: CameraFollowTarget = "player";
  private pose: Pose = "front";
  private facingLeft = false;
  private walkPose: Pose = "front";
  private walkFacingLeft = false;
  private playerFrame: PlayerFrame = "idle";
  private walkClock = 0;
  private paintedKey = "";
  private playerX = 0;
  private playerY = 0;
  private discCm: Point = { x: 0, y: 0 };
  private discInBasket = false;
  private obMark: Point | null = null;
  private obRetrieved = true;
  private previousLie: Point = { x: 0, y: 0 };
  private hole: HoleState = holeStateFromPlayer(0, false, 3);
  private rosterNames: string[] = ["Spelare"];
  private rosterIds: string[] | null = null;
  private online = false;
  private youUid: string | null = null;
  private roundSync: RoundSync | null = null;
  private presenceSync: PresenceSync | null = null;
  private throwUnsub: (() => void) | null = null;
  private presenceUnsub: (() => void) | null = null;
  private seenThrowIds = new Set<string>();
  private pendingThrows: RoomThrow[] = [];
  private remoteFlights: RemoteFlight[] = [];
  private remoteFlightVisuals = new Map<string, RemoteFlightVisual>();
  private remoteSeats = new Map<string, RemoteSeatVisual>();
  private lastPresencePublishAt = 0;
  private roundUnsub: (() => void) | null = null;
  private roomHoleIndex = 0;
  private localThrowAt: string | null = null;
  private group!: GroupHoleState;
  private runtimes = new Map<string, PlayerRuntime>();
  private playerCards: PlayerCard[] = [];
  private scorecard: RoundScorecard = emptyScorecard("practice");
  private personalBest: PersonalBest | null = null;
  private roundDone = false;
  private bag: BagState = starterBagState(2);
  private bagReturnMode: BagReturnMode = "walk";
  private selectedDisc: BagDisc = selectedDisc(starterBagState(2));
  private hintFlashUntil = 0;
  private gateFlashUntil = 0;
  private walkBrake = false;
  private lastHoleXp = 0;
  private korgUntil = 0;
  private waterFlashUntil = 0;
  private playerCanvas!: HTMLCanvasElement;
  private playerTexture!: Phaser.Textures.CanvasTexture;
  private discCanvas!: HTMLCanvasElement;
  private discTexture!: Phaser.Textures.CanvasTexture;
  private paintedDiscKey = "";
  private discHeading = 0;
  private player!: Phaser.GameObjects.Image;
  private playerShadow!: Phaser.GameObjects.Image;
  private disc!: Phaser.GameObjects.Image;
  private discShadow!: Phaser.GameObjects.Image;
  private heldDisc!: Phaser.GameObjects.Image;
  private heldShadow!: Phaser.GameObjects.Image;
  private baskets: Phaser.GameObjects.Image[] = [];
  private treeSprites: Phaser.GameObjects.Image[] = [];
  private worldGfx!: Phaser.GameObjects.Graphics;
  private hud!: Phaser.GameObjects.Graphics;
  private keys!: {
    up: Phaser.Input.Keyboard.Key;
    down: Phaser.Input.Keyboard.Key;
    left: Phaser.Input.Keyboard.Key;
    right: Phaser.Input.Keyboard.Key;
    space: Phaser.Input.Keyboard.Key;
    c: Phaser.Input.Keyboard.Key;
    esc: Phaser.Input.Keyboard.Key;
    enter: Phaser.Input.Keyboard.Key;
    one: Phaser.Input.Keyboard.Key;
    two: Phaser.Input.Keyboard.Key;
    three: Phaser.Input.Keyboard.Key;
    four: Phaser.Input.Keyboard.Key;
    five: Phaser.Input.Keyboard.Key;
    six: Phaser.Input.Keyboard.Key;
    seven: Phaser.Input.Keyboard.Key;
    b: Phaser.Input.Keyboard.Key;
    o: Phaser.Input.Keyboard.Key;
    h: Phaser.Input.Keyboard.Key;
    t: Phaser.Input.Keyboard.Key;
    v: Phaser.Input.Keyboard.Key;
    l: Phaser.Input.Keyboard.Key;
    e: Phaser.Input.Keyboard.Key;
    d: Phaser.Input.Keyboard.Key;
    w: Phaser.Input.Keyboard.Key;
    s: Phaser.Input.Keyboard.Key;
    n: Phaser.Input.Keyboard.Key;
    f: Phaser.Input.Keyboard.Key;
    m: Phaser.Input.Keyboard.Key;
    q: Phaser.Input.Keyboard.Key;
    p: Phaser.Input.Keyboard.Key;
    r: Phaser.Input.Keyboard.Key;
  };
  private padArmed = false;
  private padDir: DpadDir | null = null;
  private renaming = false;

  constructor() {
    super("practice");
  }

  create() {
    try {
      this.build();
    } catch (error) {
      const message = error instanceof Error ? `${error.message}\n${error.stack ?? ""}` : String(error);
      document.body.dataset.gameError = message;
      throw error;
    }
  }

  private cmToPx(cm: number): number {
    return Math.round((cm * this.pxPerMeter) / 100);
  }

  private pxToCm(px: number): number {
    return Math.round((px * 100) / this.pxPerMeter);
  }

  private walkBounds!: WalkBounds;
  private ponds: CourseDef["holes"][number]["water"] = [];

  private build() {
    this.paintedDiscKey = "";
    this.paintedKey = "";
    this.waterFlashUntil = 0;
    this.korgUntil = 0;
    this.achievementFlashUntil = 0;
    this.gateFlashUntil = 0;
    this.hintFlashUntil = 0;
    this.localThrowAt = null;
    this.seenThrowIds.clear();
    this.pendingThrows = [];
    this.roomHoleIndex = 0;
    this.lastPresencePublishAt = 0;
    this.profile = this.registry.get("profile") as Profile;
    this.progress = readProgress(window.localStorage, this.profile.profileId);
    this.skillsOpen = false;
    this.roundXp = 0;
    const launch = this.registry.get("launch") as LaunchConfig | undefined;
    this.course = resolveCourseDef(
      (this.registry.get("courseId") as string | undefined) ?? launch?.courseId,
    );
    this.achievements = loadAchievements(window.localStorage);
    this.pxPerMeter = this.course.pxPerMeter;
    this.walkBounds = courseWalkBounds(this.course);
    this.ponds = this.course.holes.flatMap(hole => hole.water);
    this.worldW = this.course.world.w;
    this.worldH = this.course.world.h;
    this.holeIndex = 0;
    this.scorecard = emptyScorecard(this.course.id);
    this.roundDone = false;
    this.online = launch?.online === true && !!launch.roomCode;
    this.youUid = launch?.youUid ?? this.profile.profileId;
    this.layout = this.course.holes[0]!;
    this.ensureTextures();
    this.drawField();
    this.playerCanvas = document.createElement("canvas");
    this.playerCanvas.width = 16;
    this.playerCanvas.height = 16;
    if (this.textures.exists("player")) this.textures.remove("player");
    const added = this.textures.addCanvas("player", this.playerCanvas);
    if (!added) throw new Error("Spelaren fick ingen textur.");
    this.playerTexture = added;
    this.paintCurrentPlayer();

    this.discCanvas = document.createElement("canvas");
    this.discCanvas.width = DISC_SIZE;
    this.discCanvas.height = DISC_SIZE;
    if (this.textures.exists("disc")) this.textures.remove("disc");
    const discAdded = this.textures.addCanvas("disc", this.discCanvas);
    if (!discAdded) throw new Error("Discen fick ingen textur.");
    this.discTexture = discAdded;

    this.playerShadow = this.add.image(this.layout.tee.x, this.layout.tee.y, "shadow").setOrigin(0.5, 0.5);
    this.player = this.add.image(this.layout.tee.x, this.layout.tee.y, "player").setOrigin(0.5, 1);
    this.discShadow = this.add.image(0, 0, "shadow").setOrigin(0.5, 0.5).setVisible(false);
    this.disc = this.add.image(0, 0, "disc").setOrigin(0.5, 0.5).setVisible(false);
    this.heldShadow = this.add.image(0, 0, "shadow").setOrigin(0.5, 0.5).setVisible(false);
    this.heldDisc = this.add.image(0, 0, "disc").setOrigin(0.5, 0.5).setVisible(false);
    this.applyDiscView(REST_DISC_VIEW);
    this.baskets = this.course.holes.map(({ basket }) =>
      this.add.image(basket.x, basket.y, "basket").setOrigin(0.5, 1).setDepth(basket.y)
    );

    this.map = createCourseMap(this, this.course);
    this.worldGfx = this.add.graphics();
    this.hud = this.add.graphics().setScrollFactor(0).setDepth(10000);

    this.cameras.main.setBounds(0, 0, this.worldW, this.worldH);
    this.cameras.main.setRoundPixels(true);
    this.cameraFollow = "player";
    this.cameras.main.startFollow(this.player, true, 1, 1);

    const keyboard = this.input.keyboard;
    if (!keyboard) throw new Error("Tangentbordet saknas.");
    const playerName = this.profile.name || "Spelare";
    if (this.online && launch?.seats && launch.seats.length > 0) {
      this.rosterNames = launch.seats.map((seat) => seat.name);
      this.rosterIds = launch.seats.map((seat) => seat.uid);
    } else {
      this.rosterNames = launch?.guest ? [playerName, "Gäst"] : [playerName];
      this.rosterIds = null;
    }
    this.setBag(starterBagState(this.profile.discSlot, bagDiscs(this.profile.owned)));
    this.keys = keyboard.addKeys({
      up: Phaser.Input.Keyboard.KeyCodes.UP,
      down: Phaser.Input.Keyboard.KeyCodes.DOWN,
      left: Phaser.Input.Keyboard.KeyCodes.LEFT,
      right: Phaser.Input.Keyboard.KeyCodes.RIGHT,
      space: Phaser.Input.Keyboard.KeyCodes.SPACE,
      c: Phaser.Input.Keyboard.KeyCodes.C,
      esc: Phaser.Input.Keyboard.KeyCodes.ESC,
      enter: Phaser.Input.Keyboard.KeyCodes.ENTER,
      one: Phaser.Input.Keyboard.KeyCodes.ONE,
      two: Phaser.Input.Keyboard.KeyCodes.TWO,
      three: Phaser.Input.Keyboard.KeyCodes.THREE,
      four: Phaser.Input.Keyboard.KeyCodes.FOUR,
      five: Phaser.Input.Keyboard.KeyCodes.FIVE,
      six: Phaser.Input.Keyboard.KeyCodes.SIX,
      seven: Phaser.Input.Keyboard.KeyCodes.SEVEN,
      b: Phaser.Input.Keyboard.KeyCodes.B,
      o: Phaser.Input.Keyboard.KeyCodes.O,
      h: Phaser.Input.Keyboard.KeyCodes.H,
      t: Phaser.Input.Keyboard.KeyCodes.T,
      v: Phaser.Input.Keyboard.KeyCodes.V,
      l: Phaser.Input.Keyboard.KeyCodes.L,
      e: Phaser.Input.Keyboard.KeyCodes.E,
      d: Phaser.Input.Keyboard.KeyCodes.D,
      w: Phaser.Input.Keyboard.KeyCodes.W,
      s: Phaser.Input.Keyboard.KeyCodes.S,
      n: Phaser.Input.Keyboard.KeyCodes.N,
      f: Phaser.Input.Keyboard.KeyCodes.F,
      m: Phaser.Input.Keyboard.KeyCodes.M,
      q: Phaser.Input.Keyboard.KeyCodes.Q,
      p: Phaser.Input.Keyboard.KeyCodes.P,
      r: Phaser.Input.Keyboard.KeyCodes.R,
    }) as PracticeScene["keys"];
    keyboard.addCapture([
      "UP",
      "DOWN",
      "LEFT",
      "RIGHT",
      "SPACE",
      "C",
      "ESC",
      "ENTER",
      "ONE",
      "TWO",
      "THREE",
      "FOUR",
      "FIVE",
      "SIX",
      "SEVEN",
      "B",
      "O",
      "H",
      "T",
      "V",
      "L",
      "E",
      "D",
      "W",
      "S",
      "N",
      "F",
      "M",
      "R",
    ]);
    this.beginHole(0, true);
    this.syncPlayerSprite();
    this.input.on("pointerdown", this.onPointer, this);
    this.input.on("pointerup", this.onPointerUp, this);
    this.input.on("pointerupoutside", this.onPointerUp, this);
    if (this.online && launch?.roomCode) {
      this.roundSync = getRoundSync(launch.roomCode);
      this.throwUnsub = this.roundSync?.watchThrows((throws) => this.onRemoteThrows(throws)) ?? null;
      this.roundUnsub = this.roundSync?.watchRound((round) => this.onRemoteRound(round)) ?? null;
      this.presenceSync = getPresenceSync(launch.roomCode);
      this.presenceUnsub =
        this.presenceSync?.watchPresence((seats) => this.onRemotePresence(seats)) ?? null;
      this.publishLocalPresence(true);
      this.publishRoomHoleIndex();
    }
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.throwUnsub?.();
      this.throwUnsub = null;
      this.roundUnsub?.();
      this.roundUnsub = null;
      this.presenceUnsub?.();
      this.presenceUnsub = null;
      const uid = this.youUid;
      if (this.presenceSync && uid) {
        void this.presenceSync.clearPresence(uid).catch(() => undefined);
      }
      this.presenceSync = null;
      this.clearRemoteFlights();
      this.clearRemoteSeats();
    });

    (window as unknown as { __pix?: PracticeScene }).__pix = this;
  }

  /** Playwright / debug — online hole + remote seats/throws. */
  e2eOnlineSnap() {
    const launch = this.registry.get("launch") as LaunchConfig | undefined;
    return {
      online: this.online,
      courseId: this.course.id,
      wind: courseWind(this.course),
      windLabel: courseWindLabel(this.course),
      mode: this.mode,
      bagOpen: this.bag.open,
      bagHolding: this.bag.holding,
      bagSlot: this.bag.slot,
      youUid: this.youUid,
      roomCode: launch?.roomCode ?? null,
      rosterIds: this.rosterIds,
      rosterNames: this.rosterNames,
      activePlayerId: this.group?.activePlayerId ?? null,
      turnPlayerId: this.group ? turnPlayerId(this.group) : null,
      remoteSeatUids: [...this.remoteSeats.keys()],
      mapOpen: this.map.terrain.visible,
      basketCount: this.baskets.filter(basket => basket.visible && basket.active).length,
      remoteBags: [...this.remoteSeats.values()].map(({presence}) => presence.bagState),
      remoteDiscs: [...this.remoteSeats.values()].map(({presence}) => presence.discId),
      remoteFlightCount: this.remoteFlights.length,
      seenThrowCount: this.seenThrowIds.size,
      pendingThrowCount: this.pendingThrows.length,
      holeIndex: this.holeIndex,
      roomHoleIndex: this.roomHoleIndex,
      canStartNextHole: this.group ? canStartNextHole(this.group) : false,
      strokesByUid: Object.fromEntries(
        (this.group?.players ?? []).map((player) => [player.id, player.strokes]),
      ),
      sleeping: this.sys.isSleeping(),
      sceneActive: this.sys.isActive(),
    };
  }

  private ensureTextures() {
    if (this.textures.exists("basket")) return;
    const basket = document.createElement("canvas");
    basket.width = BASKET_W;
    basket.height = BASKET_H;
    const basketCtx = basket.getContext("2d");
    if (!basketCtx) throw new Error("Korgen fick ingen rityta.");
    paintBasket(basketCtx);
    this.textures.addCanvas("basket", basket);

    const shadow = document.createElement("canvas");
    shadow.width = SHADOW_W;
    shadow.height = SHADOW_H;
    const shadowCtx = shadow.getContext("2d");
    if (!shadowCtx) throw new Error("Skuggan fick ingen rityta.");
    paintShadow(shadowCtx);
    this.textures.addCanvas("shadow", shadow);

    const wake = document.createElement("canvas");
    wake.width = 18;
    wake.height = 5;
    const water = wake.getContext("2d")!;
    water.fillStyle = "#3478b0";
    water.fillRect(2, 1, 14, 3);
    water.fillStyle = "#9ad4f0";
    water.fillRect(0, 1, 3, 1);
    water.fillRect(15, 1, 3, 1);
    water.fillRect(4, 4, 10, 1);
    water.fillStyle = "#d8f0fc";
    water.fillRect(2, 3, 5, 1);
    water.fillRect(11, 3, 5, 1);
    this.textures.addCanvas("wake", wake);

    for (let variant = 0; variant < TREE_VARIANT_COUNT; variant += 1) {
      const tree = document.createElement("canvas");
      tree.width = TREE_W;
      tree.height = TREE_H;
      const treeCtx = tree.getContext("2d");
      if (!treeCtx) throw new Error("Trädet fick ingen rityta.");
      paintTree(treeCtx, variant);
      this.textures.addCanvas(`tree${String(variant)}`, tree);
    }
  }

  private spawnTrees() {
    for (const sprite of this.treeSprites) sprite.destroy();
    this.treeSprites = this.course.holes.flatMap(h => h.trees).map((tree, index) => {
      const key = `tree${String(index % TREE_VARIANT_COUNT)}`;
      return this.add.image(tree.x, tree.y, key).setOrigin(0.5, 1).setDepth(tree.y);
    });
  }

  private updateProgress(next: Progress) {
    this.progress = next;
    saveProgress(window.localStorage, this.profile.profileId, next);
  }

  private toggleMap() {
    this.padArmed = false;
    this.input.keyboard?.resetKeys();
    if (this.map.terrain.visible) this.map.hide();
    else this.map.terrain.setVisible(true);
  }

  private toggleSkills() {
    this.skillsOpen = !this.skillsOpen;
    this.padArmed = false;
    this.input.keyboard?.resetKeys();
  }

  update(time: number, delta: number) {
    const dt = delta / 1000;
    if (this.renaming) return;
    if (this.waterBanks.has(this.group.activePlayerId)) {
      const down = Phaser.Input.Keyboard.JustDown;
      if (down(this.keys.one)) void this.chooseWater("bank");
      else if (down(this.keys.two)) void this.chooseWater("previous");
      this.advanceRemoteFlights(time);
      this.placeRemoteSeats();
      this.drawHud(time);
      return;
    }
    if (this.mode !== "walk" || this.skillsOpen || this.map.terrain.visible) this.confirmRethrowUntil = 0;
    if (Phaser.Input.Keyboard.JustDown(this.keys.q) && this.mode === "walk" && !this.skillsOpen) this.toggleMap();
    if (this.map.terrain.visible) {
      if (Phaser.Input.Keyboard.JustDown(this.keys.esc)) this.toggleMap();
      this.advanceRemoteFlights(time);
      this.drawHud(time);
      return;
    }
    if (Phaser.Input.Keyboard.JustDown(this.keys.p) && this.mode === "walk") this.toggleSkills();
    if (this.skillsOpen) {
      const down = Phaser.Input.Keyboard.JustDown;
      if (down(this.keys.esc)) this.toggleSkills();
      else if (down(this.keys.up)) this.skillCursor = (this.skillCursor + 2) % 3;
      else if (down(this.keys.down)) this.skillCursor = (this.skillCursor + 1) % 3;
      else if (down(this.keys.enter)) this.updateProgress(upgrade(this.progress, SKILLS[this.skillCursor]!));
      this.advanceRemoteFlights(time);
      this.drawHud(time);
      return;
    }
    if (Phaser.Input.Keyboard.JustDown(this.keys.esc)) this.onEsc();
    if (this.mode === "walk" && Phaser.Input.Keyboard.JustDown(this.keys.c)) {
      this.dispatchClothes({ type: "open" });
    } else if (this.mode === "clothes" && Phaser.Input.Keyboard.JustDown(this.keys.c)) {
      this.dispatchClothes({ type: "close" });
    }
    if (canOpenBag(this.mode) && Phaser.Input.Keyboard.JustDown(this.keys.v)) this.openBagMenu();
    else if (this.mode === "bag" && Phaser.Input.Keyboard.JustDown(this.keys.v)) this.closeBagMenu();
    if (this.mode === "clothes" && Phaser.Input.Keyboard.JustDown(this.keys.enter)) {
      this.dispatchClothes({ type: "save" });
    }
    if (this.mode === "bag" && Phaser.Input.Keyboard.JustDown(this.keys.enter)) this.confirmBag();
    if (
      (this.mode === "walk" || this.mode === "clothes") &&
      Phaser.Input.Keyboard.JustDown(this.keys.n)
    ) {
      void this.runRename();
    }
    this.trySwapDisc();
    if (this.mode === "walk") {
      this.switchCourse();
      if (Phaser.Input.Keyboard.JustDown(this.keys.r)) this.requestRethrow();
      if (!this.online && Phaser.Input.Keyboard.JustDown(this.keys.t)) this.switchHotSeat();
      if (!this.online && Phaser.Input.Keyboard.JustDown(this.keys.h)) this.toggleGuest();
      if (Phaser.Input.Keyboard.JustDown(this.keys.l)) this.goLobby();
    }
    if (this.mode === "bag") this.steerBag();
    if (Phaser.Input.Keyboard.JustDown(this.keys.space)) this.onSpace(time);

    if (this.mode === "walk") {
      const wasAtBoard = this.atBoard();
      const wasAtTee = this.atNextTee();
      this.walk(dt);
      if (!wasAtBoard && this.atBoard()) this.walkBrake = true;
      if (this.atNextTee()) {
        // Stop a held direction from carrying the player straight past the lie.
        if (!wasAtTee) this.walkBrake = true;
        if (canStartNextHole(this.group)) this.beginHole(this.holeIndex + 1, false);
      }
      this.autoPickUpIfAtLie();
    } else {
      this.walkClock = 0;
    }
    if (this.mode === "aim") this.steer(dt);
    if (this.mode === "power") this.sweepPower(time);
    if (this.mode === "fly") this.advanceFlight(time);
    this.advanceRemoteFlights(time);
    if (this.mode === "clothes") this.steerClothes();
    this.applyFacing();
    this.syncPlayerSprite();

    this.placePlayer();
    this.placeHeldDisc();
    if (this.mode === "walk" || this.mode === "bag") this.syncDiscRest();
    this.publishLocalPresence(false, time);
    this.placeRemoteSeats();
    this.drawAim();
    this.drawHud(time);
  }

  private switchCourse() {
    if (this.online) return;
    const pick =
      Phaser.Input.Keyboard.JustDown(this.keys.b)
        ? "jarva-front9"
        : Phaser.Input.Keyboard.JustDown(this.keys.o)
          ? "practice"
          : Phaser.Input.Keyboard.JustDown(this.keys.f)
            ? "skogsbana"
            : Phaser.Input.Keyboard.JustDown(this.keys.m)
              ? "jarva-back18"
              : null;
    if (!pick || pick === this.course.id) return;
    this.registry.set("courseId", pick);
    this.scene.restart();
  }

  private drawField() {
    if (this.textures.exists("field")) this.textures.remove("field");
    const grass = document.createElement("canvas");
    grass.width = this.worldW;
    grass.height = this.worldH;
    const ctx = grass.getContext("2d");
    if (!ctx) throw new Error("Gräset fick ingen rityta.");
    paintCourseTerrain(ctx, this.course.holes, this.worldW, this.worldH, this.course.scenery);
    const textCtx = {
      fillStyle: (color: number) => {
        ctx.fillStyle = `#${color.toString(16).padStart(6, "0")}`;
      },
      fillRect: (x: number, y: number, w: number, h: number) => {
        ctx.fillRect(x, y, w, h);
      },
    };
    for (const hole of this.course.holes) {
      paintTextOutlined(textCtx, String(hole.number), hole.tee.x - String(hole.number).length * 3, hole.tee.y - 27, 0xf7eed4, 0x1a1420);
    }
    paintTextOutlined(
      textCtx,
      this.course.name.toUpperCase().slice(0, 18),
      8,
      8,
      0xf7eed4,
      0x1a1420,
    );
    const board = roundBoard(this.course);
    ctx.save();
    ctx.translate(board.x - 30, board.y - 30);
    ctx.scale(0.5, 0.5);
    paintCanvasModel(ctx, "bulletin", 0, 0);
    ctx.restore();
    paintTextOutlined(textCtx, "RESULTAT", board.x - 24, board.y - 40, 0xffdf75, 0x1a1420);
    this.textures.addCanvas("field", grass);
    this.add.image(0, 0, "field").setOrigin(0, 0).setDepth(0);
  }

  private paintCurrentPlayer() {
    const ctx = this.playerCanvas.getContext("2d");
    if (!ctx) return;
    const colors = resolveClothes(lookFromProfile(this.profile));
    paintPlayer(ctx, this.pose, { ...colors, checkingBag: this.mode === "bag" }, this.playerFrame);
    if (!bagOnGround(this.mode)) paintWornBag(ctx, this.pose, this.profile.bagSlots);
    this.playerTexture.refresh();
  }

  private applyDiscView(view: DiscView, mold = this.selectedDisc.id) {
    const key = `${mold}:${view.tilt}:${String(view.spin)}:${String(view.headingDeg)}`;
    if (key === this.paintedDiscKey) {
      resetDiscSpriteRotation(this.disc, this.heldDisc);
      return;
    }
    this.paintedDiscKey = key;
    const ctx = this.discCanvas.getContext("2d");
    if (!ctx) return;
    paintDisc(ctx, view, mold);
    this.discTexture.refresh();
    resetDiscSpriteRotation(this.disc, this.heldDisc);
  }

  private resolvePlayerFrame(): PlayerFrame {
    switch (this.mode) {
      case "aim":
        return "hold";
      case "power":
        return this.pose === "side" ? "windup" : "hold";
      case "fly":
        return this.pose === "side" ? "release" : "idle";
      case "bag":
        return "idle";
      case "walk":
      case "clothes":
        if (this.walkClock > 0) return walkFrameAt(this.walkClock);
        return this.bag.holding ? "hold" : "idle";
      default: {
        const _exhaustive: never = this.mode;
        throw new Error(`Okänt läge: ${_exhaustive}`);
      }
    }
  }

  private applyFacing() {
    switch (this.mode) {
      case "aim":
      case "power":
      case "fly": {
        const facing = poseFromAim(this.aim);
        this.pose = facing.pose;
        this.facingLeft = facing.facingLeft;
        return;
      }
      case "bag":
        this.pose = "side";
        this.facingLeft = this.cmToPx(this.playerX) >= 18;
        return;
      case "walk":
      case "clothes":
        this.pose = this.walkPose;
        this.facingLeft = this.walkFacingLeft;
        return;
      default: {
        const _exhaustive: never = this.mode;
        throw new Error(`Okänt läge: ${_exhaustive}`);
      }
    }
  }

  private syncPlayerSprite() {
    const frame = this.resolvePlayerFrame();
    const flip = this.facingLeft && this.pose === "side";
    const look = lookFromProfile(this.profile);
    const key = `${this.mode}:${this.pose}:${flip ? "L" : "R"}:${frame}:${look.hat}:${look.hair}:${look.shirt}:${look.pants}:${look.shoes}:${this.profile.bagSlots}`;
    if (key === this.paintedKey) return;
    this.paintedKey = key;
    this.playerFrame = frame;
    this.paintCurrentPlayer();
    this.player.setFlipX(flip);
  }

  private placePlayer() {
    const x = this.cmToPx(this.playerX);
    const y = this.cmToPx(this.playerY);
    this.placeAvatar(this.player, this.playerShadow, x, y);
  }

  private placeAvatar(player: Phaser.GameObjects.Image, shadow: Phaser.GameObjects.Image, x: number, y: number) {
    const swimming = inPond(x, y, this.ponds);
    const texture = swimming ? "wake" : "shadow";
    if (shadow.texture.key !== texture) {
      shadow.setTexture(texture);
      if (swimming) player.setCrop(0, 0, 16, 10);
      else player.setCrop();
    }
    const bob = Math.floor(this.time.now / 320) % 2;
    player.setPosition(x, y + (swimming ? 6 + bob : 0)).setDepth(y).setVisible(true);
    shadow.setPosition(x, y - 1).setDepth(y - 1).setVisible(true);
    shadow.setScale(swimming && bob ? 1.15 : 1, 1);
  }

  private walk(dt: number) {
    let mx = 0;
    let my = 0;
    if (this.keys.left.isDown || (this.padArmed && this.padDir === "left")) mx -= 1;
    if (this.keys.right.isDown || (this.padArmed && this.padDir === "right")) mx += 1;
    if (this.keys.up.isDown || (this.padArmed && this.padDir === "up")) my -= 1;
    if (this.keys.down.isDown || (this.padArmed && this.padDir === "down")) my += 1;
    const moving = mx !== 0 || my !== 0;
    const facing = poseFromWalk(mx, my);
    if (facing) {
      this.walkPose = facing.pose;
      this.walkFacingLeft = facing.facingLeft;
    }
    if (!moving) this.walkBrake = false;
    if (this.walkBrake) return;
    this.walkClock = tickWalkClock(this.walkClock, dt, moving);
    const from = { x: this.playerX, y: this.playerY };
    if (moving) {
      if (mx !== 0 && my !== 0) {
        mx *= 0.7071;
        my *= 0.7071;
      }
      const swimming = inPond(this.cmToPx(from.x), this.cmToPx(from.y), this.ponds);
      const step = WALK_CM_PER_SEC * dt * (swimming ? 0.5 : 1);
      const next = walkTo(from, { x: from.x + mx * step, y: from.y + my * step }, this.walkBounds);
      this.playerX = next.x;
      this.playerY = next.y;
    }
  }

  private steer(dt: number) {
    if (this.keys.left.isDown || (this.padArmed && this.padDir === "left")) this.aim -= 110 * dt;
    if (this.keys.right.isDown || (this.padArmed && this.padDir === "right")) this.aim += 110 * dt;
    if (this.keys.up.isDown || (this.padArmed && this.padDir === "up")) this.hyzer = Math.min(1, this.hyzer + dt * 0.85);
    if (this.keys.down.isDown || (this.padArmed && this.padDir === "down")) this.hyzer = Math.max(-1, this.hyzer - dt * 0.85);
    if (this.keys.e.isDown) this.height = Math.min(1, this.height + dt);
    if (this.keys.d.isDown) this.height = Math.max(-1, this.height - dt);
    if (this.keys.w.isDown) this.nose = Math.min(1, this.nose + dt * 0.85);
    if (this.keys.s.isDown) this.nose = Math.max(-1, this.nose - dt * 0.85);
    this.aim = mod(this.aim, 360);
  }

  private sweepPower(time: number) {
    const period = 1500;
    const phase = ((time - this.powerStartedAt) % period) / period;
    const triangle = phase < 0.5 ? phase * 2 : 2 - phase * 2;
    this.power = Math.round(triangle * 100);
  }

  private activePlayer() {
    return this.group.players.find((player) => player.id === this.group.activePlayerId)!;
  }

  private syncHoleFromGroup() {
    const player = this.activePlayer();
    this.hole = holeStateFromPlayer(player.strokes, player.complete, this.group.par);
  }

  private persistActiveRuntime() {
    this.runtimes.set(this.group.activePlayerId, {
      discCm: { ...this.discCm },
      discInBasket: this.discInBasket,
      obMark: this.obMark ? { ...this.obMark } : null,
      obRetrieved: this.obRetrieved,
      previousLie: { ...this.previousLie },
      playerX: this.playerX,
      playerY: this.playerY,
      bagSlot: this.bag.slot,
      holding: this.bag.holding,
    });
  }

  private applyActiveRuntime() {
    const runtime = this.runtimes.get(this.group.activePlayerId)!;
    this.discCm = { ...runtime.discCm };
    this.discInBasket = runtime.discInBasket;
    this.obMark = runtime.obMark ? { ...runtime.obMark } : null;
    this.obRetrieved = runtime.obRetrieved;
    this.previousLie = { ...runtime.previousLie };
    this.playerX = runtime.playerX;
    this.playerY = runtime.playerY;
    this.setBag({
      ...starterBagState(runtime.bagSlot, this.bag.discs),
      holding: runtime.holding,
    });
    this.syncHoleFromGroup();
    this.syncDiscRest();
  }

  private syncActiveLie() {
    const runtime = this.runtimes.get(this.group.activePlayerId)!;
    this.group = updateLie(this.group, this.group.activePlayerId, lieFromRuntime(runtime));
  }

  private switchHotSeat() {
    if (this.online) return;
    if (this.group.players.length < 2) return;
    this.persistActiveRuntime();
    this.confirmRethrowUntil = this.penaltyUntil = 0;
    this.group = cycleActivePlayer(this.group);
    this.applyActiveRuntime();
  }

  private toggleGuest() {
    if (this.online) return;
    if (!canChangeGroupSize(this.holeIndex, this.group, this.scorecard.holes.length)) {
      this.gateFlashUntil = this.time.now + 1400;
      return;
    }
    const nextNames = toggleGuestNames(namesFromGroup(this.group));
    if (nextNames.length === this.rosterNames.length && nextNames.every((n, i) => n === this.rosterNames[i])) {
      return;
    }
    this.rosterNames = nextNames;
    // Keep hot-seat choice for course switches, scoped to this launch.
    const launch = this.registry.get("launch") as LaunchConfig | undefined;
    if (launch) this.registry.set("launch", { ...launch, guest: nextNames.length > 1 });
    this.beginHole(this.holeIndex, true);
  }

  private onSpace(time: number) {
    ensureAudio();
    if (this.mode === "bag") {
      this.confirmBag();
      return;
    }
    if (this.mode === "walk") {
      if (this.sendingPenalty) return;
      const player = { x: this.playerX, y: this.playerY };
      if (this.atBoard()) {
        this.openResults(klirrForFinishedRound(this.scorecard));
        return;
      }
      if (this.activePlayer().complete) return;
      if (canRetrieve(player, this.discCm, this.obMark, this.obRetrieved)) {
        this.retrieveDisc();
        return;
      }
      if (!canThrowFrom(player, this.discCm, this.obMark, this.obRetrieved)) {
        this.hintFlashUntil = time + 1400;
        return;
      }
      if (!this.bag.holding) this.setBag(pickUpDisc(this.bag));
      this.mode = "aim";
      this.hyzer = 0;
      this.nose = this.height = 0;
      this.aimTowardBasket();
      this.disc.setVisible(true);
      this.discShadow.setVisible(true);
      return;
    }
    if (this.mode === "aim") {
      this.mode = "power";
      this.powerStartedAt = time;
      this.power = 0;
      return;
    }
    if (this.mode === "power") this.throwDisc(time);
  }

  private nextTee() {
    if (!this.activePlayer().complete) return;
    const next = this.course.holes[this.holeIndex + 1];
    if (!next) return;
    return { x: this.pxToCm(next.tee.x), y: this.pxToCm(next.tee.y) };
  }

  private atNextTee() {
    const tee = this.nextTee();
    return !!tee && canThrowFrom({ x: this.playerX, y: this.playerY }, tee);
  }

  private retrieveDisc() {
    if (!this.obMark) return;
    this.obRetrieved = true;
    this.discCm = { ...this.obMark };
    this.setBag(pickUpDisc(this.bag));
    this.syncDiscRest();
    this.persistActiveRuntime();
  }

  private beginHole(index: number, teleport: boolean) {
    this.waterBanks.clear();
    this.lastThrows.clear();
    this.sendingPenalty = null;
    this.penaltyErrorUntil = 0;
    this.confirmRethrowUntil = this.penaltyUntil = 0;
    if (teleport) this.walkBrake = false;
    this.lastHoleXp = 0;
    this.gateFlashUntil = this.hintFlashUntil = this.korgUntil = this.waterFlashUntil = 0;
    this.holeIndex = index;
    this.layout = this.course.holes[index]!;
    const teeCm = { x: this.pxToCm(this.layout.tee.x), y: this.pxToCm(this.layout.tee.y) };
    const basketCm = {
      x: this.pxToCm(this.layout.basket.x),
      y: this.pxToCm(this.layout.basket.y),
    };
    const keepWalk =
      !teleport && this.group
        ? { x: this.playerX, y: this.playerY }
        : null;
    const previousActive =
      this.online && this.youUid ? this.youUid :
        keepWalk ? nextHoleTeeOrder(this.group)[0] : this.group?.activePlayerId;
    this.group = recreateGroupAtTee(
      this.rosterNames,
      teeCm,
      basketCm,
      this.layout.par,
      previousActive,
      teleport ? undefined : this.group,
      this.rosterIds ?? undefined,
    );
    const teeSlot = suggestDiscSlot(distanceCm(teeCm, basketCm), this.bag.discs);
    this.runtimes = freshRuntimesForGroup(this.group, teeCm, teeSlot);
    this.clearRemoteFlights();
    if (keepWalk) {
      for (const runtime of this.runtimes.values()) {
        runtime.playerX = keepWalk.x;
        runtime.playerY = keepWalk.y;
      }
    }
    this.roundDone = false;
    if (index === 0) {
      this.playerCards = [];
      this.scorecard = emptyScorecard(this.course.id);
      this.roundXp = 0;
    }
    this.hyzer = 0;
    this.nose = this.height = 0;
    this.mode = "walk";
    this.baskets.forEach((basket, i) => basket.setAlpha(i === index ? 1 : 0.8));
    this.spawnTrees();
    this.applyActiveRuntime();
    this.publishRoomHoleIndex();
    this.flushPendingThrows();
  }

  private finishActivePlayerHole(basket: boolean) {
    const player = this.activePlayer();
    const trackScore = this.online ? player.id === this.youUid : player.id === "p0";
    if (trackScore && !this.scorecard.holes.some(h => h.hole === this.layout.number)) {
      const xp = holeXp(this.layout.par, player.strokes, basket);
      this.lastHoleXp = xp;
      this.roundXp += xp;
      this.updateProgress({ ...this.progress, xp: this.progress.xp + xp });
      this.scorecard = recordHole(
        this.scorecard,
        this.layout.number,
        this.layout.par,
        player.strokes,
      );
      this.grantAchievements(
        achievementsFromHole({
          strokes: player.strokes,
          par: this.layout.par,
          basket,
        }),
        this.time.now,
      );
    }
    this.finishRoundIfReady();
  }

  private finishRoundIfReady() {
    if (this.roundDone || !canStartNextHole(this.group)) return;
    if (this.group.players.length > 1) {
      this.playerCards = recordGroupHole(
        this.playerCards, this.course.id, this.layout.number, this.layout.par, this.group.players,
      );
    }
    if (!this.course.holes[this.holeIndex + 1]
      && this.scorecard.holes.length === this.course.holes.length) {
      const finishedAt = new Date().toISOString();
      this.scorecard = finishRound(this.scorecard, finishedAt);
      this.personalBest = saveBestIfBetter(window.localStorage, this.scorecard, finishedAt);
      // Optimistic local credit; Fas 4 server settle overwrites when Admin is up.
      const earned = klirrForFinishedRound(this.scorecard);
      this.profile = {
        ...withProfileBest(this.profile, this.personalBest),
        klirr: creditKlirr(this.profile.klirr, earned),
        updatedAt: finishedAt,
      };
      persistProfile(window.localStorage, this.profile);
      this.registry.set("profile", this.profile);
      this.roundDone = true;
      this.grantAchievements(achievementsFromRound(this.scorecard.courseId), this.time.now);
      if (earned >= 0 && this.scorecard.courseId !== "practice") {
        void this.settleKlirrWithServer(finishedAt);
      }
    }
  }

  private boardDistance() {
    const board = roundBoard(this.course);
    return distanceCm({ x: this.playerX, y: this.playerY }, {
      x: this.pxToCm(board.x), y: this.pxToCm(board.y),
    });
  }

  private atBoard() {
    return this.roundDone && this.boardDistance() <= 300;
  }

  private openResults(klirrEarned: number) {
    const launch = this.registry.get("launch") as LaunchConfig | undefined;
    this.registry.set(
      "resultsLaunch",
      resultsLaunchFromRound({
        standings: rankPlayers(this.playerCards, this.online ? this.youUid! : "p0"),
        scorecard: this.scorecard,
        klirrEarned,
        xpEarned: this.roundXp,
        personalBest: this.personalBest,
        playerName: this.profile.name || this.activePlayer().name,
        launch,
      }),
    );
    this.scene.start("results");
  }

  private async settleKlirrWithServer(finishedAt: string) {
    const uid = this.youUid || this.profile.profileId;
    const roundId = makeRoundId(this.scorecard.courseId, finishedAt, uid);
    const settled = await settleServerRound(getIdToken, this.scorecard, roundId);
    if (!settled.ok) return;
    this.profile = {
      ...withWallet(this.profile, settled.wallet),
      updatedAt: finishedAt,
    };
    persistProfile(window.localStorage, this.profile);
    this.registry.set("profile", this.profile);
  }

  private trySwapDisc() {
    const slot = DISC_KEYS.findIndex((key) => Phaser.Input.Keyboard.JustDown(this.keys[key]));
    if (slot >= 0 && slot < this.bag.discs.length) this.applyBagSlot(slot);
  }

  private applyBagSlot(slot: number) {
    if (!canSwapDisc(this.mode)) return;
    this.setBag(pickSlot(this.bag, slot));
    if (this.mode === "bag") this.restoreAfterBag();
    this.saveDiscChoice();
    this.syncDiscRest();
    this.persistActiveRuntime();
  }

  private goLobby() {
    this.registry.set("lobbyResume", lobbyResumeHome());
    this.scene.start("lobby");
  }

  private padVisible() {
    if (!prefersOnScreenDpad()) return false;
    return this.mode === "walk" || this.mode === "aim" || this.mode === "bag";
  }

  private openBagMenu() {
    if (!canOpenBag(this.mode)) return;
    this.bagReturnMode =
      this.mode === "aim" || this.mode === "power" ? this.mode : "walk";
    this.setBag(openBag(this.bag));
    this.mode = "bag";
  }

  private restoreAfterBag() {
    const next = this.bagReturnMode;
    this.bagReturnMode = "walk";
    this.mode = next;
    if (next === "power") {
      this.powerStartedAt = this.time.now;
      this.power = 0;
    }
  }

  private steerBag() {
    const up = Phaser.Input.Keyboard.JustDown(this.keys.up);
    const down = Phaser.Input.Keyboard.JustDown(this.keys.down);
    const left = Phaser.Input.Keyboard.JustDown(this.keys.left);
    const right = Phaser.Input.Keyboard.JustDown(this.keys.right);
    if (up || left) this.setBag(moveBagCursor(this.bag, -1));
    if (down || right) this.setBag(moveBagCursor(this.bag, 1));
  }

  private confirmBag() {
    this.setBag(selectFromBag(this.bag));
    this.restoreAfterBag();
    this.saveDiscChoice();
    this.syncDiscRest();
    this.persistActiveRuntime();
  }

  private closeBagMenu() {
    this.setBag(closeBag(this.bag));
    this.restoreAfterBag();
  }

  private setBag(next: BagState) {
    this.bag = next;
    this.selectedDisc = selectedDisc(next);
  }

  private saveDiscChoice() {
    this.profile = {
      ...this.profile,
      discSlot: this.bag.slot,
      updatedAt: new Date().toISOString(),
    };
    persistProfile(window.localStorage, this.profile);
    this.registry.set("profile", this.profile);
  }

  applyCloudProfile(profile: Profile) {
    if (!this.profile) {
      this.registry.set("profile", profile);
      return;
    }
    if (
      this.profile.profileId === profile.profileId &&
      this.profile.updatedAt === profile.updatedAt &&
      this.profile.hat === profile.hat &&
      this.profile.hair === profile.hair &&
      this.profile.shirt === profile.shirt &&
      this.profile.pants === profile.pants &&
      this.profile.shoes === profile.shoes &&
      this.profile.discSlot === profile.discSlot &&
      this.profile.owned.join() === profile.owned.join() &&
      this.profile.bagSlots === profile.bagSlots &&
      this.profile.name === profile.name
    ) {
      return;
    }
    if (profile.profileId !== this.profile.profileId) {
      this.progress = readProgress(window.localStorage, profile.profileId);
    }
    this.profile = profile;
    this.registry.set("profile", profile);
    const courseId = this.course?.id;
    const cloudBest =
      courseId && (BEST_COURSE_IDS as readonly string[]).includes(courseId)
        ? profile.bests?.[courseId as (typeof BEST_COURSE_IDS)[number]]
        : undefined;
    if (courseId && cloudBest && (!this.personalBest || cloudBest.total < this.personalBest.total)) {
      this.personalBest = { courseId, ...cloudBest };
    }
    const discs = bagDiscs(profile.owned);
    const slot = this.mode === "walk" ? profile.discSlot : this.bag.slot;
    const refreshed = starterBagState(slot, discs);
    this.setBag({
      ...refreshed,
      holding: this.bag.holding,
      open: this.bag.open,
      cursor: this.bag.open ? Math.min(this.bag.cursor, discs.length - 1) : refreshed.slot,
    });
    this.paintCurrentPlayer();
    this.syncPlayerSprite();
  }

  private onEsc() {
    this.confirmRethrowUntil = 0;
    if (this.mode === "aim" || this.mode === "power") {
      this.mode = "walk";
      this.hyzer = 0;
      this.nose = this.height = 0;
      this.syncDiscRest();
      return;
    }
    if (this.mode === "bag") {
      this.closeBagMenu();
      return;
    }
    if (this.mode === "clothes") this.dispatchClothes({ type: "close" });
  }

  private closeClothes() {
    const look = lookFromProfile(this.profile);
    this.profile = {
      ...this.profile,
      ...look,
      updatedAt: new Date().toISOString(),
    };
    persistProfile(window.localStorage, this.profile);
    this.registry.set("profile", this.profile);
    this.mode = "walk";
  }

  private async runRename() {
    if (this.renaming) return;
    this.renaming = true;
    const keyboard = this.input.keyboard;
    if (keyboard) {
      // The form receives keyup for the shortcut that opened it.
      keyboard.resetKeys();
      keyboard.enabled = false;
    }
    try {
      const next = await promptDisplayName(this.profile.name || "Spelare");
      if (!next) return;
      this.applyDisplayName(next);
    } finally {
      if (keyboard) keyboard.enabled = true;
      this.renaming = false;
    }
  }

  private applyDisplayName(raw: string) {
    const name = normalizeDisplayName(raw);
    this.profile = {
      ...this.profile,
      name,
      updatedAt: new Date().toISOString(),
    };
    persistProfile(window.localStorage, this.profile);
    this.registry.set("profile", this.profile);

    const youId = this.online ? (this.youUid ?? this.profile.profileId) : "p0";
    if (this.rosterIds) {
      const idx = this.rosterIds.indexOf(youId);
      if (idx >= 0) {
        this.rosterNames = this.rosterNames.map((entry, i) => (i === idx ? name : entry));
      }
    } else if (this.rosterNames.length > 0) {
      this.rosterNames = this.rosterNames.map((entry, i) => (i === 0 ? name : entry));
    }
    if (this.group) {
      this.group = renameGroupPlayer(this.group, youId, name);
    }
  }

  private steerClothes() {
    const key = this.clothesKeyJustDown();
    if (!key) return;
    const hit = clothesHitFromKey(key, true, this.clothesCursor);
    if (hit) this.dispatchClothes(hit);
  }

  private clothesKeyJustDown(): ClothesKey | null {
    if (Phaser.Input.Keyboard.JustDown(this.keys.up)) return "up";
    if (Phaser.Input.Keyboard.JustDown(this.keys.down)) return "down";
    if (Phaser.Input.Keyboard.JustDown(this.keys.left)) return "left";
    if (Phaser.Input.Keyboard.JustDown(this.keys.right)) return "right";
    return null;
  }

  private onPointer(pointer: Phaser.Input.Pointer) {
    const at = pointerInView(this.game.canvas, pointer.event);
    if (this.waterBanks.has(this.group.activePlayerId)) {
      const choice = at && hitHudButton(waterButtons, at.x, at.y);
      if (choice === "bank" || choice === "previous") void this.chooseWater(choice);
      return;
    }
    if (!at) {
      this.onHudPointer(pointer);
      return;
    }
    if (this.mode === "walk") {
      const { x, y, w, h } = MAP_BUTTON;
      if (this.map.terrain.visible || (!this.skillsOpen && at.x >= x && at.x < x + w && at.y >= y && at.y < y + h)) {
        this.toggleMap();
        return;
      }
      const hit = skillHit(at.x, at.y, this.skillsOpen);
      if (hit === "toggle") {
        this.toggleSkills();
        return;
      }
      if (this.skillsOpen) {
        if (hit) {
          this.skillCursor = SKILLS.indexOf(hit);
          if (at.x >= UPGRADE_X) this.updateProgress(upgrade(this.progress, hit));
        }
        return;
      }
    }
    const pad = this.padVisible() ? dpadHit(at.x, at.y) : null;
    if (pad) {
      this.padArmed = true;
      this.padDir = pad;
      if (this.mode === "bag") {
        const back = pad === "up" || pad === "left";
        this.setBag(moveBagCursor(this.bag, back ? -1 : 1));
      }
      return;
    }
    if (bagMenuActive(this.mode)) {
      const slot = hitBagSlot(at.x, at.y, this.bag.discs.length);
      if (slot !== null) {
        this.applyBagSlot(slot);
        return;
      }
    }
    if (this.mode === "aim" || this.mode === "power") {
      const action = hitThrowHud(
        at.x,
        at.y,
        throwHudRows({
          mode: this.mode,
          ...this.shotSettings(),
          power: this.power,
        }),
      );
      if (action) {
        this.applyThrowHit(action);
        return;
      }
    }
    const id = hitHudButton(this.playButtons(), at.x, at.y);
    if (id) {
      this.clickPlay(id);
      return;
    }
    const switcherY = courseSwitcherY(this.scoreHud());
    if (this.mode === "walk" && hitHudButton(this.rethrowButtons(switcherY), at.x, at.y)) {
      this.requestRethrow();
      return;
    }
    if (!this.online) {
      const courseId = hitHudButton(this.courseHudButtons(), at.x, at.y);
      const courseMap: Record<string, string> = {
        practice: "practice",
        jarva: "jarva-front9",
        skog: "skogsbana",
        back18: "jarva-back18",
      };
      if (courseId && courseMap[courseId] && courseMap[courseId] !== this.course.id) {
        this.registry.set("courseId", courseMap[courseId]);
        this.scene.restart();
        return;
      }
    }
    this.onHudPointer(pointer);
  }

  private onPointerUp() {
    this.padArmed = false;
    this.padDir = null;
  }

  private playButtons() {
    const action = this.walkAction();
    const walkSpace =
      this.mode === "aim"
        ? "HÅRDHET"
        : this.mode === "power"
          ? "LÅS"
          : this.mode === "fly"
            ? "I LUFTEN"
            : walkSpaceLabel(action);
    return playActionButtons({
      mode: this.mode,
      twoPlayers: !this.online && this.group.players.length > 1,
      hotSeat: !this.online,
      bagOpen: this.mode === "bag",
      spaceLabel: this.mode === "walk" && this.activePlayer().complete
        ? this.roundDone ? (this.atBoard() ? "LÄS" : "TILL TAVLA")
          : this.nextTee() && !this.atNextTee() ? "TILL TEE" : "VÄNTAR"
        : this.mode === "bag" ? "BYT" : walkSpace,
      spaceEnabled: this.canPressWalkSpace(),
    });
  }

  private walkAction() {
    return walkThrowAction(
      { x: this.playerX, y: this.playerY },
      this.discCm,
      this.obMark,
      this.obRetrieved,
    );
  }

  private canPressWalkSpace() {
    if (this.sendingPenalty) return false;
    if (this.activePlayer().complete) return this.atBoard();
    return this.walkAction() !== "blocked";
  }

  private clickPlay(id: string) {
    switch (id) {
      case "space":
        this.onSpace(this.time.now);
        return;
      case "bag":
        if (this.mode === "bag") this.closeBagMenu();
        else if (canOpenBag(this.mode)) this.openBagMenu();
        return;
      case "clothes":
        if (this.mode === "clothes") this.dispatchClothes({ type: "save" });
        else if (this.mode === "walk") this.dispatchClothes({ type: "open" });
        return;
      case "guest":
        if (this.mode === "walk") this.toggleGuest();
        return;
      case "turn":
        if (this.mode === "walk") this.switchHotSeat();
        return;
      case "lobby":
        this.goLobby();
        return;
      case "esc":
        this.onEsc();
        return;
      default:
        return;
    }
  }

  private applyThrowHit(action: ThrowHudAction) {
    switch (action) {
      case "aimLeft":
        this.aim -= 8;
        this.aim = mod(this.aim, 360);
        return;
      case "aimRight":
        this.aim += 8;
        this.aim = mod(this.aim, 360);
        return;
      case "hyzerUp":
        this.hyzer = Math.min(1, this.hyzer + 0.15);
        return;
      case "hyzerDown":
        this.hyzer = Math.max(-1, this.hyzer - 0.15);
        return;
      case "heightUp":
        this.height = Math.min(1, this.height + 0.25);
        return;
      case "heightDown":
        this.height = Math.max(-1, this.height - 0.25);
        return;
      case "noseUp":
        this.nose = Math.min(1, this.nose + 0.15);
        return;
      case "noseDown":
        this.nose = Math.max(-1, this.nose - 0.15);
        return;
      case "space":
        this.onSpace(this.time.now);
        return;
      default: {
        const _exhaustive: never = action;
        throw new Error(`Okänt kast: ${_exhaustive}`);
      }
    }
  }

  private onHudPointer(pointer: Phaser.Input.Pointer) {
    if (this.mode !== "walk" && this.mode !== "clothes") return;
    const event = pointer.event as MouseEvent | TouchEvent;
    const touch = "changedTouches" in event ? event.changedTouches[0] : undefined;
    const clientX = "clientX" in event ? event.clientX : touch?.clientX;
    const clientY = "clientY" in event ? event.clientY : touch?.clientY;
    if (clientX === undefined || clientY === undefined) return;
    const hud = pointerToHud(clientX, clientY, this.game.canvas.getBoundingClientRect());
    const hit = hitClothes(hud.x, hud.y, this.mode === "clothes", this.clothesCursor, this.profile.owned);
    if (hit) this.dispatchClothes(hit);
  }

  private dispatchClothes(hit: ClothesHit) {
    const next = applyClothesHit(lookFromProfile(this.profile), this.clothesCursor, hit, this.profile.owned);
    this.clothesCursor = next.cursor;
    this.profile = { ...this.profile, ...next.look };
    this.paintCurrentPlayer();
    switch (next.command) {
      case "open":
        this.clothesCursor = "hat";
        this.mode = "clothes";
        return;
      case "close":
      case "save":
        this.closeClothes();
        return;
      case "stay":
        return;
      default: {
        const _exhaustive: never = next.command;
        throw new Error(`Okänt klädkommando: ${_exhaustive}`);
      }
    }
  }

  private autoPickUpIfAtLie() {
    if (this.discInBasket || this.roundDone) return;
    if (this.activePlayer().complete) return;
    if (this.bag.holding) return;
    const player = { x: this.playerX, y: this.playerY };
    if (!canThrowFrom(player, this.discCm, this.obMark, this.obRetrieved)) return;
    // Disc goes in hand; discCm stays the lie so throw origin does not follow the walk.
    this.setBag(pickUpDisc(this.bag));
    this.persistActiveRuntime();
  }

  private shotSettings() {
    const origin = throwOrigin(this.discCm, this.obMark);
    const field = holeFieldCm(this.layout, this.pxPerMeter);
    const putt = isPutt({ ...origin, field, disc: this.selectedDisc.stats });
    const skills = this.online || this.activePlayer().id === "p0" ? this.progress : INITIAL;
    return {
      ...release(skills, putt, this.aim, this.power, this.hyzer, this.nose, this.height),
      hint: putt && field.basket ? `PUTT CA ${puttPower(distanceCm(origin, field.basket))}%` : `MAX ${powerLimit(skills)}%`,
    };
  }

  private throwDisc(time: number) {
    const { aimDegrees, power, hyzer, nose, height } = this.shotSettings();
    const playerId = this.group.activePlayerId;
    this.setBag(releaseAfterThrow(this.bag));
    const started = beginThrowFromOb(this.discCm, this.obMark);
    const origin = started.origin;
    this.previousLie = { ...origin };
    this.obMark = started.obCrossing;
    this.obRetrieved = started.retrieved;
    this.discInBasket = false;
    this.group = recordPlayerThrow(this.group, playerId);
    this.syncHoleFromGroup();
    const wind = courseWind(this.course);
    const input = {
      x: Math.round(origin.x),
      y: Math.round(origin.y),
      aimDegrees,
      hyzer,
      nose,
      height,
      power,
      disc: this.selectedDisc.stats,
      wind,
      field: holeFieldCm(this.layout, this.pxPerMeter),
    };
    this.flight = simulateThrow(input);
    this.confirmRethrowUntil = this.penaltyUntil = 0;
    const draft = {
      uid: playerId, holeIndex: this.holeIndex, x: input.x, y: input.y,
      aimDegrees, hyzer, nose, height, power, discId: this.selectedDisc.id,
    };
    this.lastThrows.set(playerId, draft);
    this.flightStartedAt = time;
    this.mode = "fly";
    this.disc.setVisible(true);
    this.discShadow.setVisible(true);
    playThrow();
    if (this.online && this.roundSync) {
      const at = new Date().toISOString();
      this.localThrowAt = at;
      void this.roundSync
        .publishThrow(draft, at)
        .then((published) => {
          this.seenThrowIds.add(published.id);
          this.localThrowAt = published.at || at;
        })
        .catch(() => {
          /* local flight still runs if publish fails */
        });
    }
  }

  private onRemoteThrows(throws: RoomThrow[]) {
    for (const entry of newThrowsSince(this.seenThrowIds, throws)) {
      this.seenThrowIds.add(entry.id);
      const kind = classifyRemoteThrow(entry, this.holeIndex, this.youUid);
      if (kind === "skip") continue;
      if (kind === "pending") {
        this.pendingThrows.push(entry);
        continue;
      }
      this.beginRemoteThrow(entry);
    }
  }

  private flushPendingThrows() {
    const { ready, rest } = takePendingForHole(this.pendingThrows, this.holeIndex);
    this.pendingThrows = rest;
    for (const entry of ready) this.beginRemoteThrow(entry);
  }

  private publishRoomHoleIndex() {
    if (!this.online || !this.roundSync || !this.youUid) return;
    this.roomHoleIndex = Math.max(this.roomHoleIndex, this.holeIndex);
    void this.roundSync.publishHoleIndex(this.holeIndex, this.youUid).catch(() => {
      /* local hole still advances if publish fails */
    });
  }

  private onRemoteRound(round: RoomRound | null) {
    if (!round) return;
    // Shared pointer only — local hole still advances by walking to the next tee
    // after canStartNextHole. Pending throws flush in beginHole.
    this.roomHoleIndex = Math.max(this.roomHoleIndex, round.holeIndex);
  }

  private beginRemoteThrow(entry: RoomThrow) {
    if (entry.holeIndex !== this.holeIndex) {
      this.pendingThrows.push(entry);
      return;
    }
    const player = this.group.players.find((p) => p.id === entry.uid);
    if (!player || player.complete) return;
    if (player.inFlight) {
      // A late join or delayed tee change can deliver several throws at once.
      this.pendingThrows.push(entry);
      return;
    }
    if (entry.waterChoice) {
      this.applyWaterChoice(entry.uid, entry.waterChoice, entry.at);
      return;
    }
    if (entry.rethrow) {
      this.applyRethrow(entry.uid);
      return;
    }
    this.waterBanks.delete(entry.uid);
    this.lastThrows.set(entry.uid, entry);
    const disc = discFromId(entry.discId);
    const previousLie = { x: entry.x, y: entry.y };
    this.group = recordPlayerThrow(this.group, entry.uid);
    const flight = simulateThrow({
      x: Math.round(entry.x),
      y: Math.round(entry.y),
      aimDegrees: Math.round(entry.aimDegrees),
      hyzer: entry.hyzer,
      nose: entry.nose,
      height: entry.height,
      power: entry.power,
      disc: disc.stats,
      wind: courseWind(this.course),
      field: holeFieldCm(this.layout, this.pxPerMeter),
    });
    const runtime = this.runtimes.get(entry.uid);
    if (runtime) {
      this.runtimes.set(entry.uid, { ...runtime, holding: false });
    }
    this.remoteFlights.push({
      discId: entry.discId,
      hyzer: entry.hyzer,
      id: entry.id,
      playerId: entry.uid,
      flight,
      startedAt: this.time.now,
      previousLie,
      sampleCount: flight.samples.length,
      at: entry.at,
    });
    this.ensureRemoteFlightVisual(entry.id);
    playThrow();
  }

  private advanceRemoteFlights(time: number) {
    if (this.remoteFlights.length === 0) return;

    const { airborne, landed } = partitionRemoteFlights(this.remoteFlights, time);
    for (const remote of airborne) {
      const index = flightSampleIndex(remote.startedAt, time, remote.sampleCount);
      this.showRemoteSample(remote, index);
    }

    if (landed.length === 0) {
      this.remoteFlights = airborne;
      return;
    }

    const basketCm = {
      x: this.pxToCm(this.layout.basket.x),
      y: this.pxToCm(this.layout.basket.y),
    };
    // Equal-distance away uses throw `at` — resolve earliest stamp first.
    const landedOrdered = [...landed].sort(
      (a, b) => a.at.localeCompare(b.at) || a.id.localeCompare(b.id),
    );
    for (const remote of landedOrdered) {
      const index = flightSampleIndex(remote.startedAt, time, remote.sampleCount);
      this.showRemoteSample(remote, index);
      const rest = resolveFlightRest(
        this.group,
        remote.playerId,
        remote.flight,
        remote.previousLie,
        basketCm,
        {
          walkBounds: this.walkBounds,
          lieEstablishedAt: remote.at || undefined,
        },
      );
      this.group = rest.group;
      const runtime = this.runtimes.get(remote.playerId);
      if (runtime) {
        this.runtimes.set(remote.playerId, {
          ...runtime,
          discCm: { ...rest.discCm },
          discInBasket: rest.discInBasket,
          obMark: rest.obMark ? { ...rest.obMark } : null,
          obRetrieved: rest.obRetrieved,
          previousLie: rest.discInBasket ? runtime.previousLie : { ...rest.discCm },
          holding: false,
        });
      }
      if (rest.waterFlash) {
        this.rememberWater(remote.playerId, remote.flight, remote.previousLie);
        this.waterFlashUntil = time + 1600;
      }
      if (remote.flight.outcome === "basket") {
        playBasket();
        this.korgUntil = time + 1600;
      }
      this.destroyRemoteFlightVisual(remote.id);
    }
    this.remoteFlights = airborne;
    this.flushPendingThrows();
    this.finishRoundIfReady();
  }

  private ensureRemoteFlightVisual(id: string): RemoteFlightVisual {
    const existing = this.remoteFlightVisuals.get(id);
    if (existing) return existing;
    // Simultaneous throws must not share the local player's live disc texture.
    const texture = this.textures.createCanvas(`flight-${id}`, DISC_SIZE, DISC_SIZE);
    if (!texture) throw new Error("Discen fick ingen textur.");
    const visual: RemoteFlightVisual = {
      texture,
      paintedKey: "",
      disc: this.add.image(0, 0, texture.key).setOrigin(0.5, 0.5).setVisible(false),
      shadow: this.add.image(0, 0, "shadow").setOrigin(0.5, 0.5).setVisible(false),
    };
    this.remoteFlightVisuals.set(id, visual);
    return visual;
  }

  private destroyRemoteFlightVisual(id: string) {
    const visual = this.remoteFlightVisuals.get(id);
    if (!visual) return;
    visual.disc.destroy();
    visual.shadow.destroy();
    this.textures.remove(visual.texture.key);
    this.remoteFlightVisuals.delete(id);
  }

  private clearRemoteFlights() {
    for (const id of [...this.remoteFlightVisuals.keys()]) {
      this.destroyRemoteFlightVisual(id);
    }
    this.remoteFlights = [];
  }

  // The basket sprite is taller than the map scale. Settle into its tray.
  private discLift(flight: Flight, index: number, z: number) {
    const lift = flight.putt ? Math.round(z * 0.1) : this.cmToPx(z);
    if (flight.outcome !== "basket") return lift;
    const blend = Math.min(1, Math.max(0, (index - flight.samples.length + 18) / 10));
    return Math.round(lift + (12 + (z - 90) * 0.1 - lift) * blend);
  }

  private showRemoteSample(remote: RemoteFlight, index: number) {
    const sample = remote.flight.samples[index];
    if (!sample) return;
    const visual = this.ensureRemoteFlightVisual(remote.id);
    const samples = remote.flight.samples;
    const view = discFlightPose({
      headingDeg: headingFromSamples(samples, index, 0),
      hyzer: remote.hyzer,
      bendSign: bendSignFromSamples(samples, index),
      tick: index,
    });
    const key = `${view.headingDeg}:${view.tilt}:${view.spin}`;
    if (visual.paintedKey !== key) {
      paintDisc(visual.texture.context, view, remote.discId);
      visual.texture.refresh();
      visual.paintedKey = key;
    }
    const x = this.cmToPx(sample.x);
    const y = this.cmToPx(sample.y);
    const lift = this.discLift(remote.flight, index, sample.z);
    visual.shadow.setPosition(x, y).setDepth(y).setVisible(true);
    visual.disc.setPosition(x, y - lift).setDepth(y + 1).setVisible(true);
    resetDiscSpriteRotation(visual.disc, null);
    visual.disc.setFlipX(false);
  }

  private localPresenceDraft(): RoomPresence {
    const frame = this.resolvePlayerFrame() as PresenceFrame;
    const look = lookFromProfile(this.profile);
    const showLie = this.mode !== "fly" && !this.discInBasket && (!this.bag.holding || !this.obRetrieved);
    const landed = this.runtimes.get(this.group.activePlayerId)?.bagSlot;
    return {
      uid: this.youUid ?? this.profile.profileId,
      x: this.playerX,
      y: this.playerY,
      pose: this.pose,
      facingLeft: this.facingLeft,
      frame,
      bagState: this.mode === "bag" ? "open" : bagOnGround(this.mode) ? "ground" : "worn",
      bagSlots: this.profile.bagSlots,
      discId: showLie && landed !== undefined ? this.bag.discs[landed]?.id ?? this.selectedDisc.id : this.selectedDisc.id,
      clothes: look,
      holding: this.bag.holding,
      lieX: showLie ? this.discCm.x : null,
      lieY: showLie ? this.discCm.y : null,
      discInBasket: this.discInBasket,
      at: "",
    };
  }

  private publishLocalPresence(force: boolean, time = 0) {
    if (!this.online || !this.presenceSync || !this.youUid) return;
    if (!force && time - this.lastPresencePublishAt < 80) return;
    this.lastPresencePublishAt = time || this.time.now;
    const draft = this.localPresenceDraft();
    void this.presenceSync.publishPresence(draft).catch(() => {
      /* local avatar still moves if publish fails */
    });
  }

  private onRemotePresence(seats: RoomPresence[]) {
    const remotes = remotePresenceExcept(seats, this.youUid);
    const keep = new Set(remotes.map((seat) => seat.uid));
    for (const uid of [...this.remoteSeats.keys()]) {
      if (!keep.has(uid)) this.destroyRemoteSeat(uid);
    }
    for (const presence of remotes) {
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

  private createRemoteSeat(presence: RoomPresence): RemoteSeatVisual {
    const key = `remote-player-${presence.uid}`;
    const canvas = document.createElement("canvas");
    canvas.width = 16;
    canvas.height = 16;
    if (this.textures.exists(key)) this.textures.remove(key);
    const texture = this.textures.addCanvas(key, canvas);
    if (!texture) throw new Error("Fjärrspelaren fick ingen textur.");
    const visual: RemoteSeatVisual = {
      uid: presence.uid,
      canvas,
      texture,
      player: this.add.image(0, 0, key).setOrigin(0.5, 1),
      shadow: this.add.image(0, 0, "shadow").setOrigin(0.5, 0.5),
      heldDisc: this.add.image(0, 0, "disc").setOrigin(0.5, 0.5).setVisible(false),
      heldShadow: this.add.image(0, 0, "shadow").setOrigin(0.5, 0.5).setVisible(false),
      lieDisc: this.add.image(0, 0, "disc").setOrigin(0.5, 0.5).setVisible(false),
      lieShadow: this.add.image(0, 0, "shadow").setOrigin(0.5, 0.5).setVisible(false),
      paintedKey: "",
      presence,
    };
    this.paintRemoteSeat(visual);
    return visual;
  }

  private paintRemoteSeat(visual: RemoteSeatVisual) {
    const { presence } = visual;
    const flip = presence.facingLeft && presence.pose === "side";
    const c = presence.clothes;
    const key = `${presence.bagState}:${presence.bagSlots}:${presence.discId}:${presence.pose}:${flip ? "L" : "R"}:${presence.frame}:${c.hat}:${c.hair}:${c.shirt}:${c.pants}:${c.shoes}`;
    if (key === visual.paintedKey) return;
    visual.paintedKey = key;
    const ctx = visual.canvas.getContext("2d");
    if (!ctx) return;
    paintPlayer(ctx, presence.pose, { ...resolveClothes(c), checkingBag: presence.bagState === "open" }, presence.frame);
    if (presence.bagState === "worn") paintWornBag(ctx, presence.pose, presence.bagSlots ?? 5);
    const mold = presence.discId ?? "fairway";
    const discKey = "seat-disc-" + mold;
    if (!this.textures.exists(discKey)) {
      const texture = this.textures.createCanvas(discKey, DISC_SIZE, DISC_SIZE);
      if (!texture) throw new Error("Discen fick ingen textur.");
      paintDisc(texture.context, REST_DISC_VIEW, mold);
      texture.refresh();
    }
    visual.heldDisc.setTexture(discKey);
    visual.lieDisc.setTexture(discKey);
    visual.texture.refresh();
    visual.player.setFlipX(flip);
  }

  private placeRemoteSeats() {
    let seat = 0;
    for (const visual of this.remoteSeats.values()) {
      const { presence } = visual;
      const x = this.cmToPx(presence.x);
      const y = this.cmToPx(presence.y);
      // Separate overlapping avatars at the tee without moving the actual lie.
      const close = Math.abs(x - this.cmToPx(this.playerX)) < 16 && Math.abs(y - this.cmToPx(this.playerY)) < 15;
      const avatarX = close ? x + (seat === 1 ? -30 : 30) : x;
      const avatarY = close && seat === 2 ? y + 32 : y;
      this.placeAvatar(visual.player, visual.shadow, avatarX, avatarY);
      if (close) seat++;

      const bakedDisc =
        presence.frame === "hold" || presence.frame === "windup" || presence.frame === "release";
      if (presence.holding && !bakedDisc && presence.bagState === "worn") {
        const side = presence.facingLeft ? -5 : 5;
        const hx = avatarX + (presence.pose === "side" ? side : 4);
        const hy = avatarY - 10;
        visual.heldShadow.setPosition(hx, hy + 2).setDepth(avatarY + 1).setVisible(true);
        visual.heldDisc.setPosition(hx, hy).setDepth(avatarY + 2).setVisible(true);
      } else {
        visual.heldDisc.setVisible(false);
        visual.heldShadow.setVisible(false);
      }

      if (
        !this.remoteFlights.some(f => f.playerId === visual.uid) &&
        !presence.discInBasket &&
        presence.lieX !== null &&
        presence.lieY !== null
      ) {
        const lx = this.cmToPx(presence.lieX);
        const ly = this.cmToPx(presence.lieY);
        visual.lieShadow.setPosition(lx, ly).setDepth(ly).setVisible(true);
        visual.lieDisc.setPosition(lx, ly).setDepth(ly + 1).setVisible(true);
      } else {
        visual.lieDisc.setVisible(false);
        visual.lieShadow.setVisible(false);
      }
    }
  }

  private destroyRemoteSeat(uid: string) {
    const visual = this.remoteSeats.get(uid);
    if (!visual) return;
    visual.player.destroy();
    visual.shadow.destroy();
    visual.heldDisc.destroy();
    visual.heldShadow.destroy();
    visual.lieDisc.destroy();
    visual.lieShadow.destroy();
    const key = `remote-player-${uid}`;
    if (this.textures.exists(key)) this.textures.remove(key);
    this.remoteSeats.delete(uid);
  }

  private clearRemoteSeats() {
    for (const uid of [...this.remoteSeats.keys()]) this.destroyRemoteSeat(uid);
  }

  private advanceFlight(time: number) {
    if (!this.flight) return;
    const index = Math.min(
      this.flight.samples.length - 1,
      Math.floor((time - this.flightStartedAt) / (1000 / 60)),
    );
    this.showSample(this.flight, index);
    if (index < this.flight.samples.length - 1) return;

    const flight = this.flight;
    const playerId = this.group.activePlayerId;
    const basketCm = {
      x: this.pxToCm(this.layout.basket.x),
      y: this.pxToCm(this.layout.basket.y),
    };
    const rest = resolveFlightRest(
      this.group,
      playerId,
      flight,
      this.previousLie,
      basketCm,
      {
        walkBounds: this.walkBounds,
        lieEstablishedAt: this.localThrowAt ?? undefined,
      },
    );
    this.group = rest.group;
    this.discCm = rest.discCm;
    this.obMark = rest.obMark;
    this.obRetrieved = rest.obRetrieved;
    this.discInBasket = rest.discInBasket;
    this.localThrowAt = null;
    this.persistActiveRuntime();
    this.syncHoleFromGroup();
    if (rest.waterFlash) {
      this.rememberWater(playerId, flight, this.previousLie);
      this.waterFlashUntil = time + 1600;
      this.padArmed = false;
      this.input.keyboard?.resetKeys();
    }
    this.grantAchievements(
      achievementsFromThrow({
        outcome: flight.outcome,
        wind: courseWind(this.course),
        power: this.lastThrows.get(playerId)?.power ?? 0,
      }),
      time,
    );
    if (flight.outcome === "basket") {
      playBasket();
      if (this.hole.strokes < this.hole.par) playBirdie();
      this.finishActivePlayerHole(true);
      this.korgUntil = time + 1600;
    } else if (this.activePlayer().complete) {
      this.finishActivePlayerHole(false);
    } else {
      // The player can always override the suggestion with V or a number key.
      this.applySuggestedDiscForLie(rest.discCm, basketCm);
    }
    this.flight = null;
    this.syncDiscRest();
    this.mode = "walk";
    this.syncCameraFollow(this.discCm);
  }

  private rememberWater(uid: string, flight: Flight, previous: Point) {
    if (this.group.players.find(p => p.id === uid)?.complete) return;
    const ponds = holeFieldCm(this.layout, this.pxPerMeter).water ?? [];
    this.waterBanks.set(uid, bankLie(flight.samples, ponds, this.walkBounds, previous));
  }

  private async chooseWater(choice: "bank" | "previous") {
    const uid = this.group.activePlayerId;
    const draft = this.lastThrows.get(uid);
    if (!draft || this.sendingPenalty || !this.waterBanks.has(uid)) return;
    let at: string | undefined;
    if (this.online) {
      this.sendingPenalty = draft;
      try {
        if (!this.roundSync) throw new Error("Rum saknas");
        at = (await this.roundSync.publishThrow({ ...draft, waterChoice: choice })).at;
      } catch {
        if (this.sendingPenalty === draft) this.penaltyErrorUntil = this.time.now + 3000;
        return;
      } finally {
        if (this.sendingPenalty === draft) this.sendingPenalty = null;
      }
    }
    if (this.lastThrows.get(uid) === draft && this.sys.isActive()) this.applyWaterChoice(uid, choice, at);
  }

  private applyWaterChoice(uid: string, choice: "bank" | "previous", at?: string) {
    const bank = this.waterBanks.get(uid);
    const draft = this.lastThrows.get(uid);
    const runtime = this.runtimes.get(uid);
    if (!bank || !draft || !runtime) return;
    this.waterBanks.delete(uid);
    this.lastThrows.delete(uid);
    const local = uid === this.group.activePlayerId;
    const lie = choice === "bank" ? bank : { x: draft.x, y: draft.y };
    if (choice === "bank") this.group = playFromBank(this.group, uid, lie, { lieEstablishedAt: at });
    this.runtimes.set(uid, {
      ...runtime, discCm: lie, previousLie: lie, holding: choice === "previous",
      bagSlot: local ? this.bag.discs.findIndex(d => d.id === draft.discId) : runtime.bagSlot,
    });
    if (local) {
      this.applyActiveRuntime();
      if (choice === "bank") {
        this.applySuggestedDiscForLie(lie, { x: this.pxToCm(this.layout.basket.x), y: this.pxToCm(this.layout.basket.y) });
      }
      this.persistActiveRuntime();
      this.input.keyboard?.resetKeys();
      this.penaltyErrorUntil = 0;
      this.waterFlashUntil = this.time.now + 1800;
    }
  }

  private rethrowButtons(y: number) {
    return !this.sendingPenalty && canRethrow(this.activePlayer()) && this.lastThrows.has(this.group.activePlayerId)
      ? [rethrowButton(this.time.now < this.confirmRethrowUntil, y)] : [];
  }

  private async requestRethrow() {
    const player = this.activePlayer();
    const draft = this.lastThrows.get(player.id);
    if (this.sendingPenalty || !draft || !canRethrow(player)) return;
    if (this.time.now >= this.confirmRethrowUntil) {
      this.confirmRethrowUntil = this.time.now + 4000;
      return;
    }
    this.confirmRethrowUntil = 0;
    if (this.online) {
      this.sendingPenalty = draft;
      try {
        if (!this.roundSync) throw new Error("Rum saknas");
        await this.roundSync.publishThrow({ ...draft, rethrow: true });
      } catch {
        if (this.sendingPenalty === draft) this.penaltyErrorUntil = this.time.now + 3000;
        return;
      } finally {
        if (this.sendingPenalty === draft) this.sendingPenalty = null;
      }
    }
    if (this.lastThrows.get(player.id) === draft && (this.sys.isActive() || this.sys.isSleeping())) this.applyRethrow(player.id);
  }

  private applyRethrow(uid: string) {
    const draft = this.lastThrows.get(uid);
    const runtime = this.runtimes.get(uid);
    if (!draft || !runtime) return;
    const origin = { x: draft.x, y: draft.y };
    const next = abandonThrow(this.group, uid, origin);
    if (next === this.group) return;
    this.group = next;
    this.penaltyErrorUntil = 0;
    this.lastThrows.delete(uid);
    if (uid === this.group.activePlayerId) this.persistActiveRuntime();
    const current = this.runtimes.get(uid)!;
    this.runtimes.set(uid, {
      ...current, discCm: origin, previousLie: origin, obMark: null, obRetrieved: true,
      discInBasket: false, holding: true,
      bagSlot: uid === this.group.activePlayerId
        ? this.bag.discs.findIndex(d => d.id === draft.discId) : current.bagSlot,
    });
    if (uid === this.group.activePlayerId) {
      this.applyActiveRuntime();
      this.penaltyUntil = this.time.now + 2200;
      if (this.activePlayer().complete) this.finishActivePlayerHole(false);
    } else {
      this.finishRoundIfReady();
    }
  }

  private grantAchievements(candidates: readonly AchievementId[], time: number) {
    if (candidates.length === 0) return;
    const { next, freshly } = unlockAchievements(this.achievements, candidates);
    if (freshly.length === 0) return;
    this.achievements = next;
    saveAchievements(window.localStorage, next);
    this.achievementFlashLabel = freshly.map((id) => ACHIEVEMENT_LABELS[id]).join(" · ");
    this.achievementFlashUntil = time + 2200;
  }

  private syncCameraFollow(discCm: Point = this.discCm) {
    const next = cameraFollowTarget({
      localDiscInFlight: this.mode === "fly",
      player: { x: this.playerX, y: this.playerY },
      disc: discCm,
      followingDisc: this.cameraFollow === "disc",
    });
    if (next === this.cameraFollow) return;
    this.cameraFollow = next;
    const target = next === "disc" ? this.disc : this.player;
    this.cameras.main.startFollow(target, true, 1, 1);
  }


  /**
   * Pre-select a mold from remaining distance after a lie settles.
   * Suggestion only — does not lock; player can still open VÄSKA / press 1–7
   * anytime except while flying (`canSwapDisc` / `canOpenBag` unchanged).
   */
  private applySuggestedDiscForLie(lie: Point, basket: Point) {
    const slot = suggestDiscSlot(distanceCm(lie, basket), this.bag.discs);
    this.setBag({ ...this.bag, slot, cursor: slot });
  }

  private syncDiscRest() {
    const x = this.cmToPx(this.discCm.x);
    const y = this.cmToPx(this.discCm.y);
    const lift = this.discInBasket ? 12 : 0;
    const hideGround = this.bag.holding && !this.discInBasket && this.obRetrieved;
    this.discShadow.setPosition(x, y).setDepth(y).setVisible(!hideGround);
    this.disc.setPosition(x, y - lift).setDepth(y + 1).setVisible(!hideGround);
    // The automatic suggestion is for the next shot. Keep the thrown mold on the ground.
    const landed = this.runtimes.get(this.group.activePlayerId)?.bagSlot;
    this.applyDiscView(
      discFlightPose({ headingDeg: this.discHeading, hyzer: 0, tick: 0 }),
      hideGround || landed === undefined ? this.selectedDisc.id : this.bag.discs[landed]?.id,
    );
  }

  private placeHeldDisc() {
    const bakedDisc =
      this.playerFrame === "hold" || this.playerFrame === "windup" || this.playerFrame === "release";
    if (
      bakedDisc ||
      this.mode === "bag" ||
      this.mode === "aim" ||
      this.mode === "power" ||
      this.mode === "fly" ||
      !this.bag.holding
    ) {
      this.heldDisc.setVisible(false);
      this.heldShadow.setVisible(false);
      return;
    }
    const px = this.cmToPx(this.playerX);
    const py = this.cmToPx(this.playerY);
    const side = this.facingLeft ? -5 : 5;
    const hx = px + (this.pose === "side" ? side : 3);
    const hy = py - 7;
    this.heldShadow.setPosition(hx, py - 1).setDepth(py - 1).setVisible(true);
    this.heldDisc.setPosition(hx, hy).setDepth(py + 2).setVisible(true);
    this.applyDiscView(REST_DISC_VIEW);
  }

  private showSample(flight: Flight, index: number) {
    const sample = flight.samples[index];
    if (!sample) return;
    const x = this.cmToPx(sample.x);
    const y = this.cmToPx(sample.y);
    const lift = this.discLift(flight, index, sample.z);
    this.discShadow.setPosition(x, y).setDepth(y).setVisible(true);
    this.disc.setPosition(x, y - lift).setDepth(y + 1).setVisible(true);
    const heading = headingFromSamples(flight.samples, index, this.aim);
    this.discHeading = heading;
    this.applyDiscView(
      discFlightPose({
        headingDeg: heading,
        hyzer: this.lastThrows.get(this.group.activePlayerId)?.hyzer ?? this.hyzer,
        bendSign: bendSignFromSamples(flight.samples, index),
        tick: index,
      }),
      this.lastThrows.get(this.group.activePlayerId)?.discId,
    );
    this.syncCameraFollow({ x: sample.x, y: sample.y });
  }

  /** Default sikte mot korgen när kastet startar. */
  private aimTowardBasket() {
    const origin = throwOrigin(this.discCm, this.obMark);
    this.aim = aimDegreesToward(
      { x: this.cmToPx(origin.x), y: this.cmToPx(origin.y) },
      this.layout.basket,
    );
  }

  private drawMandoMarkers() {
    for (const tree of this.layout.trees) {
      if (!tree.mando) continue;
      const ax = tree.x + (tree.mando === "right" ? 10 : -10);
      const ay = tree.y - TREE_H + 6;
      this.worldGfx.fillStyle(0xf4f0dc, 1);
      this.worldGfx.fillRect(ax - 1, ay, 1, 8);
      this.worldGfx.fillStyle(0xc43028, 1);
      if (tree.mando === "right") {
        this.worldGfx.fillRect(ax, ay, 5, 3);
        this.worldGfx.fillRect(ax + 3, ay + 1, 2, 1);
      } else {
        this.worldGfx.fillRect(ax - 5, ay, 5, 3);
        this.worldGfx.fillRect(ax - 5, ay + 1, 2, 1);
      }
    }
  }

  private drawNameplates() {
    for (const visual of this.remoteSeats.values()) {
      const name = this.rosterNameFor(visual.uid);
      const { x, y } = visual.player;
      const { bagState, bagSlots } = visual.presence;
      if (bagState === "open" || bagState === "ground") {
        paintGroundBag(this.worldGfx, x + (visual.presence.x < this.pxToCm(18) ? 11 : -11), y, bagSlots ?? 5, bagState === "open");
      }
      drawNameplate(this.worldGfx, name, x, y);
    }
  }

  private drawAim() {
    this.worldGfx.clear();
    this.drawMandoMarkers();
    for (const [i, hole] of this.course.holes.entries()) {
      const { x, y } = hole.basket;
      const label = String(hole.number);
      const active = i === this.holeIndex;
      paintTextOutlined(this.worldGfx, label, x - 3 * label.length, y - BASKET_H - 8,
        active ? 0xffdf75 : 0xfff8ec, 0x1a1420);
      if (active) {
        this.worldGfx.fillStyle(0xffdf75, 1);
        this.worldGfx.fillRect(x - 5, y - BASKET_H, 10, 1);
      }
    }
    if (this.obMark && !this.obRetrieved) {
      const mx = this.cmToPx(this.obMark.x);
      const my = this.cmToPx(this.obMark.y);
      this.worldGfx.fillStyle(0xf4f1e4, 1);
      this.worldGfx.fillRect(mx, my - 7, 1, 7);
      this.worldGfx.fillStyle(0xd64545, 1);
      this.worldGfx.fillRect(mx + 1, my - 7, 4, 3);
    }
    const lieSpot = lieSpotForCurrentPlayer(
      this.group.activePlayerId,
      this.group.activePlayerId,
      this.discCm,
      this.obMark,
    );
    const showLie =
      lieSpot !== null &&
      shouldShowLieMarker({
        isCurrentPlayer: true,
        complete: this.activePlayer().complete,
        discInBasket: this.discInBasket,
        inFlight: this.mode === "fly",
        mustRetrieve: mustRetrieve(this.obMark, this.obRetrieved),
      });
    if (lieSpot && showLie) {
      const mx = this.cmToPx(lieSpot.x);
      const my = this.cmToPx(lieSpot.y);
      const atLie = canThrowFrom(
        { x: this.playerX, y: this.playerY },
        this.discCm,
        this.obMark,
        this.obRetrieved,
      );
      this.worldGfx.setDepth(my);
      drawLieMarker(this.worldGfx, mx, my, { atLie });
    }
    if (bagOnGround(this.mode)) {
      const px = this.cmToPx(this.playerX);
      const py = this.cmToPx(this.playerY);
      const side = px < 18 ? 1 : -1;
      paintGroundBag(this.worldGfx, px + side * 11, py, this.profile.bagSlots, this.mode === "bag");
    }
    this.drawNameplates();
    const tee = this.nextTee();
    if (tee || (this.roundDone && !this.atBoard())) {
      const board = roundBoard(this.course);
      const x = tee ? this.cmToPx(tee.x) : board.x;
      const y = tee ? this.cmToPx(tee.y) : board.y;
      this.worldGfx.setDepth(9999);
      if (tee) {
        const number = this.course.holes[this.holeIndex + 1]!.number;
        paintTextOutlined(this.worldGfx, `TEE ${number}`, x - 15, y + 7, 0xffdf75, 0x1a1420);
      }
      const dx = x - this.player.x;
      const dy = y - this.player.y;
      const distance = Math.hypot(dx, dy);
      if (distance > 14) {
        const ux = dx / distance;
        const uy = dy / distance;
        const r = Math.min(37, distance - 4);
        // Keep the chevron legible against both paths and grass.
        for (const outline of [true, false]) {
          this.worldGfx.fillStyle(outline ? 0x1a1420 : 0xffdf75);
          for (let i = -6; i <= 6; i++) {
            const offset = r - Math.abs(i);
            const px = Math.round(this.player.x + offset * ux - i * uy);
            const py = Math.round(this.player.y + offset * uy + i * ux);
            if (outline) this.worldGfx.fillRect(px - 2, py - 2, 5, 5);
            else this.worldGfx.fillRect(px - 1, py - 1, 3, 3);
          }
        }
      }
    }
    if (this.mode !== "aim" && this.mode !== "power") return;
    const origin = throwOrigin(this.discCm, this.obMark);
    const x = this.cmToPx(origin.x);
    const y = this.cmToPx(origin.y) - 8;
    const settings = this.shotSettings();
    const deg = settings.aimDegrees;
    const reach = 26;
    const x2 = x + Math.round((cos1024(deg) * reach) / 1024);
    const y2 = y + Math.round((sin1024(deg) * reach) / 1024);
    this.worldGfx.fillStyle(0xf4f1e4, 1);
    plotLine(this.worldGfx, x, y, x2, y2);
    this.discShadow.setPosition(x2, y2 + 8).setVisible(true).setDepth(y2);
    const lift = Math.max(2, 7 + Math.round(settings.height * 6) + Math.round(settings.nose * 3) + Math.round(Math.abs(settings.hyzer) * 4));
    this.disc.setPosition(x2, y2 + 8 - lift).setVisible(true).setDepth(y2 + 1);
    this.discHeading = this.aim;
    this.applyDiscView(discFlightPose({ headingDeg: deg, hyzer: settings.hyzer, tick: 0 }));
  }

  private rosterNameFor(uid: string | null | undefined): string {
    if (!uid) return this.profile.name || "Spelare";
    if (this.rosterIds) {
      const idx = this.rosterIds.indexOf(uid);
      if (idx >= 0) return this.rosterNames[idx] ?? "Spelare";
    }
    const player = this.group.players.find((entry) => entry.id === uid);
    return player?.name ?? this.profile.name ?? "Spelare";
  }

  private drawHud(time: number) {
    this.hud.clear();
    if (this.waterBanks.has(this.group.activePlayerId)) {
      drawScorePlate(this.hud, this.scoreHud());
      drawWaterChoice(this.hud, !!this.sendingPenalty, time < this.penaltyErrorUntil);
      return;
    }
    if (this.skillsOpen) {
      drawSkills(this.hud, this.progress, true, this.skillCursor);
      return;
    }
    const hints = this.hintLines();
    if (this.mode !== "clothes" && hints.length) drawMessageBar(this.hud, hints);

    const score = this.scoreHud();
    drawScorePlate(this.hud, score);

    if (time < this.hintFlashUntil && !this.activePlayer().complete) {
      drawBanner(this.hud, lieFlash(Boolean(this.obMark && !this.obRetrieved)), null, 214);
    }

    if (time < this.gateFlashUntil) {
      const gate = this.group.players.length > 1 ? "VÄNTA PÅ ALLA" : "VÄNTA";
      drawBanner(this.hud, gate, null, 214);
    }

    if (this.mode === "aim" || this.mode === "power") {
      drawThrowPanel(
        this.hud,
        throwHudRows({
          mode: this.mode,
          ...this.shotSettings(),
          power: this.power,
        }),
      );
    }

    if (this.mode === "walk") this.drawStatus(time);

    if (this.mode === "clothes") {
      drawClothesPanel(
        this.hud,
        lookFromProfile(this.profile),
        this.clothesCursor,
        this.profile.name || "Spelare",
        this.profile.owned,
      );
    }

    if (bagMenuActive(this.mode)) {
      drawBagPanel(this.hud, this.bag, this.profile.bagSlots);
    }
    if (this.padVisible()) drawDpad(this.hud, this.padArmed ? this.padDir : null);
    drawButtons(this.hud, this.playButtons());
    if (this.mode === "walk") {
      const y = courseSwitcherY(this.scoreHud());
      // Online: lobby already chose the course — hide mode chips that fight the score plate.
      if (!this.online) drawButtons(this.hud, this.courseHudButtons());
      drawButtons(this.hud, this.rethrowButtons(y));
    }

    if (this.mode === "walk") {
      drawMapButton(this.hud);
      drawSkills(this.hud, this.progress, this.skillsOpen, this.skillCursor);
      if (this.map.terrain.visible) {
        const others = [...this.remoteSeats.values()].map(({ presence }) =>
          ({ x: this.cmToPx(presence.x), y: this.cmToPx(presence.y) }));
        this.map.show(this.hud, this.holeIndex, this.player, others, !!this.nextTee(), this.roundDone);
      }
    }
  }

  private drawStatus(time: number) {
    const achievement = time < this.achievementFlashUntil && this.achievementFlashLabel;
    if (this.sendingPenalty) {
      drawToast(this.hud, "SPARAR PLIKT");
    } else if (time < this.confirmRethrowUntil) {
      drawToast(this.hud, "OMKAST +1 PLIKT", "R BEKRÄFTA  ESC AVBRYT");
    } else if (time < this.penaltyUntil) {
      drawToast(this.hud, "+1 PLIKT", this.hole.complete ? "MAXSLAG" : "FÖRRA LÄGET");
    } else if (time < this.penaltyErrorUntil) {
      drawToast(this.hud, "OMKAST EJ SPARAT", "FÖRSÖK IGEN");
    } else if (achievement) {
      drawToast(this.hud, achievement, "PRESTATION");
    } else if (time < this.waterFlashUntil) {
      drawToast(this.hud, "VATTEN +1");
    } else if (time < this.korgUntil) {
      drawToast(this.hud, "KORG");
    } else if (this.roundDone) {
      const best =
        this.personalBest ?? loadBest(window.localStorage, this.scorecard.courseId);
      const bestLine = best
        ? `BÄSTA ${best.total} (${best.toPar >= 0 ? "+" : ""}${best.toPar})`
        : null;
      const earned = klirrForFinishedRound(this.scorecard);
      drawToast(
        this.hud,
        `RUNDAN KLAR  ${totalStrokes(this.scorecard)} SLAG`,
        earned > 0 ? `+${earned} KLIRR` : bestLine,
      );
    } else if (this.activePlayer().complete) {
      const next = this.course.holes[this.holeIndex + 1];
      if (next) drawToast(this.hud, `HÅL ${next.number}  PAR ${next.par}`, `${next.lengthM} M`);
    }
  }

  private scoreHud(): ScoreHud {
    const turnId = turnPlayerId(this.group);
    const turn = turnId ? this.group.players.find((player) => player.id === turnId) : undefined;
    const throwing = this.mode === "aim" || this.mode === "power";
    const multi = this.group.players.length > 1;
    const activeName = compactDisplayName(this.activePlayer().name);
    return {
      hole: holeInfoLine({
        number: this.layout.number,
        par: this.layout.par,
        lengthM: this.layout.lengthM,
      }),
      strokes: `SLAG ${this.hole.strokes}`,
      active: activeName,
      turn: multi && turn ? `TUR ${compactDisplayName(turn.name)}` : null,
      round:
        this.scorecard.holes.length > 0
          ? `${totalStrokes(this.scorecard)} (${toPar(this.scorecard) >= 0 ? "+" : ""}${toPar(this.scorecard)})`
          : null,
      disc:
        this.activePlayer().complete || throwing || this.mode === "bag" || this.mode === "clothes"
          ? null
          : this.bag.holding
            ? this.selectedDisc.name
            : `TOM ${this.selectedDisc.name}`,
      wind: courseWindLabel(this.course),
    };
  }

  private courseHudButtons() {
    return courseButtons(this.course.id, courseSwitcherY(this.scoreHud()));
  }

  private hintLines(): string[] {
    switch (this.mode) {
      case "aim":
        return ["VÄNSTER HÖGER SIKTE  UPP NER HYZER", "W S NÄSA  D E HÖJD  V VÄSKA"];
      case "power":
        return ["V VÄSKA  SPACE LÅSER HÅRDHET  ESC AVBRYTER"];
      case "fly":
        return [this.selectedDisc.name];
      case "clothes":
        return [CLOTHES_HINT];
      case "bag":
        return ["UPP NER  ENTER BYTER  ESC"];
      case "walk":
        break;
      default: {
        const _exhaustive: never = this.mode;
        throw new Error(`Okänt läge: ${_exhaustive}`);
      }
    }
    if (this.roundDone) {
      return [this.atBoard() ? "SPACE  LÄS RESULTAT" : `GÅ TILL ANSLAGSTAVLAN  ${Math.ceil(this.boardDistance() / 100)} M`];
    }
    if (this.activePlayer().complete) {
      const player = this.activePlayer();
      const delta = player.strokes - this.layout.par;
      const score = !this.discInBasket ? "MAXSLAG" : player.strokes === 1 ? "ACE" :
        delta === -2 ? "EAGLE" : delta === -1 ? "BIRDIE" : delta === 0 ? "PAR" : delta > 0 ? "+" + delta : String(delta);
      const xp = this.lastHoleXp && (this.online || player.id === "p0") ? `  +${this.lastHoleXp} XP` : "";
      const result = `HÅL ${this.layout.number}  ${player.strokes} SLAG  ${score}${xp}`;
      const tee = this.nextTee();
      const waiting = this.group.players.filter(p => !p.complete);
      const status = waiting.length
        ? (this.online ? "VÄNTAR PÅ " : "T BYT TILL ") + compactDisplayName(waiting[0]!.name).slice(0, 12)
          + (waiting.length > 1 ? ` +${waiting.length - 1}` : "")
        : "";
      if (!tee) return [result, status || "RUNDAN KLAR"];
      const meters = Math.ceil(distanceCm({ x: this.playerX, y: this.playerY }, tee) / 100);
      const number = this.course.holes[this.holeIndex + 1]!.number;
      const target = this.atNextTee() ? `VID TEE ${number}` : `TEE ${number}  ${meters} M`;
      return [result, target + "   " + (status || (meters <= 4 ? "GÅ TILL TEE" : "FÖLJ PILEN"))];
    }
    if (this.discInBasket) return ["I KORGEN"];
    // The enabled action button already shows KAST or HÄMTA and its shortcut.
    const action = this.walkAction();
    if (action !== "blocked") return [];
    return this.obMark && !this.obRetrieved ? ["GÅ TILL DISCEN"] : [lieWalkHint(action)];
  }
}

function plotLine(
  graphics: Phaser.GameObjects.Graphics,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
) {
  let x = x0;
  let y = y0;
  const dx = Math.abs(x1 - x0);
  const dy = Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1;
  const sy = y0 < y1 ? 1 : -1;
  let err = dx - dy;
  for (let step = 0; step < 40; step += 1) {
    graphics.fillRect(x, y, 1, 1);
    if (x === x1 && y === y1) break;
    const e2 = 2 * err;
    if (e2 > -dy) {
      err -= dy;
      x += sx;
    }
    if (e2 < dx) {
      err += dx;
      y += sy;
    }
  }
}
