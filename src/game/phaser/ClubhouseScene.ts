import Phaser from "phaser";
import {
  CLUB_SPAWN,
  CLUB_WORLD,
  clubHotspots,
  hotspotCenter,
  nearestHotspot,
  type ClubHotspot,
} from "@/content/clubhouse-floor";
import { paintText } from "@/game/phaser/font";
import { drawButtons, hitHudButton } from "@/game/phaser/hudButtons";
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
import { UI } from "@/game/phaser/pixelUi";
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
import { entryFromProfile, leaderboardRows } from "@/game/sim/leaderboard";
import { lookFromProfile, resolveClothes } from "@/profile/clothes";
import { type Profile } from "@/profile/profile";

const WALK_PX_PER_SEC = 70;

export class ClubhouseScene extends Phaser.Scene {
  private profile!: Profile;
  private launch!: ClubhouseLaunch;
  private spots = clubHotspots();
  private gfx!: Phaser.GameObjects.Graphics;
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
  private boardOpen = false;
  private message: string | null = null;
  private leaving = false;
  private keys!: {
    up: Phaser.Input.Keyboard.Key;
    down: Phaser.Input.Keyboard.Key;
    left: Phaser.Input.Keyboard.Key;
    right: Phaser.Input.Keyboard.Key;
    space: Phaser.Input.Keyboard.Key;
    enter: Phaser.Input.Keyboard.Key;
    esc: Phaser.Input.Keyboard.Key;
    k: Phaser.Input.Keyboard.Key;
  };

  constructor() {
    super("clubhouse");
  }

  create() {
    this.profile = this.registry.get("profile") as Profile;
    this.launch = (this.registry.get("clubhouseLaunch") as ClubhouseLaunch | undefined) ?? {
      roomCode: null,
      returnTo: "lobby",
    };
    this.boardOpen = false;
    this.message = null;
    this.leaving = false;
    this.playerX = CLUB_SPAWN.x;
    this.playerY = CLUB_SPAWN.y;
    this.ensureTextures();
    this.gfx = this.add.graphics().setDepth(0);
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
      k: Phaser.Input.Keyboard.KeyCodes.K,
    }) as ClubhouseScene["keys"];
    keyboard.addCapture(["UP", "DOWN", "LEFT", "RIGHT", "SPACE", "ENTER", "ESC", "K"]);
    this.input.on("pointerdown", this.onPointer, this);
    this.cameras.main.setBounds(0, 0, CLUB_WORLD.w, CLUB_WORLD.h);
    this.cameras.main.setRoundPixels(true);
    this.cameras.main.centerOn(CLUB_WORLD.w / 2, CLUB_WORLD.h / 2);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.input.off("pointerdown", this.onPointer, this);
    });
    this.events.on(Phaser.Scenes.Events.WAKE, () => {
      this.profile = this.registry.get("profile") as Profile;
      this.leaving = false;
      this.paintLocalPlayer();
    });
    this.drawWorld();
    this.drawHud();
  }

  update(_time: number, delta: number) {
    if (this.leaving || !this.sys.isActive()) return;
    if (!this.boardOpen) this.walk(delta / 1000);
    this.handleKeys();
    if (this.leaving || !this.sys.isActive() || !this.player) return;
    this.syncPlayerSprite();
    this.drawWorld();
    this.drawHud();
  }

  private handleKeys() {
    if (Phaser.Input.Keyboard.JustDown(this.keys.k)) {
      this.leaveClubhouse();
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
    this.playerX = Phaser.Math.Clamp(this.playerX + mx * WALK_PX_PER_SEC * dt, 16, CLUB_WORLD.w - 16);
    this.playerY = Phaser.Math.Clamp(this.playerY + my * WALK_PX_PER_SEC * dt, 96, CLUB_WORLD.h - 16);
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
        this.boardOpen = true;
        this.message = null;
        return;
      case "shopDoor":
        this.openShop();
        return;
      case "ready":
        this.message = "REDO KOMMER I FAS 6";
        return;
      default: {
        const _exhaustive: never = spot.id;
        return _exhaustive;
      }
    }
  }

  private closeBoard() {
    this.boardOpen = false;
  }

  private openShop() {
    if (this.leaving) return;
    this.leaving = true;
    this.closeBoard();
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
    const target = this.launch.returnTo === "practice" ? "practice" : "lobby";
    this.scene.wake(target);
    this.scene.stop();
  }

  private onPointer(pointer: Phaser.Input.Pointer) {
    const at = pointerInView(this.game.canvas, pointer.event);
    if (!at) return;
    const id = hitHudButton(this.buttons(), at.x, at.y);
    if (!id) return;
    switch (id) {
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
    return clubhouseActionButtons({
      atHotspot: Boolean(spot),
      boardOpen: this.boardOpen,
      hotspotLabel: spot?.label ?? null,
    });
  }

  private boardRows() {
    return leaderboardRows([entryFromProfile(this.profile)]);
  }

  private drawWorld() {
    this.gfx.clear();
    paintClubhouseRoom(this.gfx, CLUB_WORLD.w, CLUB_WORLD.h);
    for (const spot of this.spots) paintClubHotspot(this.gfx, spot);
  }

  private drawHud() {
    this.hud.clear();
    drawClubhouseChrome(this.hud, this.message, Boolean(this.launch.roomCode));
    const spot = this.atHotspot();
    if (spot && !this.boardOpen) {
      const c = hotspotCenter(spot);
      drawHotspotHint(this.hud, spot.label, c.x, spot.y - 4);
    }
    if (this.boardOpen) drawBoardPanel(this.hud, this.boardRows());
    drawButtons(this.hud, this.buttons());
    // Tiny name plate under chrome so board isn't the only identity signal.
    if (!this.boardOpen) {
      paintText(this.hud, this.profile.name || "SPELARE", 16, 40, UI.cream, 1);
    }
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
    const key = `${this.pose}:${flip ? "L" : "R"}:${this.playerFrame}:${look.hat}:${look.hair}:${look.shirt}:${look.pants}:${look.shoes}`;
    if (key === this.paintedKey) return;
    this.paintedKey = key;
    const ctx = this.playerCanvas.getContext("2d");
    if (!ctx) return;
    paintPlayer(ctx, this.pose, resolveClothes(look), this.playerFrame);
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
}
