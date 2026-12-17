import Phaser from "phaser";
import { getIdToken, persistProfile } from "@/cloud/firebase-client";
import { getShopPresenceSync } from "@/cloud/shop-presence-client";
import {
  remoteShopPresenceExcept,
  type ShopPresence,
  type ShopPresenceFrame,
  type ShopPresencePose,
} from "@/cloud/shop-presence";
import type { ShopPresenceSync } from "@/cloud/shop-presence-sync";
import { buyServerShopItem, fetchShopStock } from "@/cloud/wallet-api";
import { shopItemById, type ShopItemId } from "@/content/shop";
import { fullShopStock, type ShopStockCounts } from "@/content/shop-stock";
import {
  SHOP_SPAWN,
  SHOP_WORLD,
  nearestShelf,
  shelfLabelMaxWidth,
  shopShelves,
  type ShopShelf,
} from "@/content/shop-floor";
import { paintText } from "@/game/phaser/font";
import { drawButtons, hitHudButton } from "@/game/phaser/hudButtons";
import { pointerInView } from "@/game/phaser/pointer";
import {
  drawShelfHint,
  drawShelfInspect,
  drawShopChrome,
  fitShelfLabel,
  paintShopRoom,
  paintShopShelf,
  shopActionButtons,
  type ShopLaunch,
} from "@/game/phaser/shopHud";
import { UI } from "@/game/phaser/pixelUi";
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
  applyCosmetic,
  buyShopItem,
  canBuyItem,
  closedShop,
  openShop,
  type ShopBuyResult,
  type ShopState,
} from "@/game/sim/shop";
import { lookFromProfile, resolveClothes } from "@/profile/clothes";
import { walletFromProfile, withWallet, type Profile } from "@/profile/profile";

const WALK_PX_PER_SEC = 70;

type RemoteShopVisual = {
  uid: string;
  canvas: HTMLCanvasElement;
  texture: Phaser.Textures.CanvasTexture;
  player: Phaser.GameObjects.Image;
  shadow: Phaser.GameObjects.Image;
  paintedKey: string;
  presence: ShopPresence;
};

export class ShopScene extends Phaser.Scene {
  private profile!: Profile;
  private launch!: ShopLaunch;
  private shelves = shopShelves();
  private gfx!: Phaser.GameObjects.Graphics;
  private hud!: Phaser.GameObjects.Graphics;
  private player!: Phaser.GameObjects.Image;
  private playerShadow!: Phaser.GameObjects.Image;
  private playerCanvas!: HTMLCanvasElement;
  private playerTexture!: Phaser.Textures.CanvasTexture;
  private paintedKey = "";
  private playerX: number = SHOP_SPAWN.x;
  private playerY: number = SHOP_SPAWN.y;
  private pose: Pose = "front";
  private facingLeft = false;
  private walkClock = 0;
  private playerFrame: PlayerFrame = "idle";
  private shop: ShopState = closedShop();
  private inspectId: ShopItemId | null = null;
  private message: string | null = null;
  /** Blocks double Space while Admin buy is in flight. */
  private buying = false;
  /** Shared shop stock counts (server or full-stock stub). */
  private stockCounts: ShopStockCounts = fullShopStock(new Date(0).toISOString(), null).counts;
  /** Set before stop/wake so mid-update does not touch destroyed sprites. */
  private leaving = false;
  private presenceSync: ShopPresenceSync | null = null;
  private presenceUnsub: (() => void) | null = null;
  private lastPresencePublishAt = 0;
  private remoteSeats = new Map<string, RemoteShopVisual>();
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
    super("shop");
  }

  create() {
    this.profile = this.registry.get("profile") as Profile;
    this.launch = (this.registry.get("shopLaunch") as ShopLaunch | undefined) ?? {
      roomCode: null,
      returnTo: "lobby",
    };
    this.shop = closedShop();
    this.inspectId = null;
    this.message = null;
    this.leaving = false;
    this.playerX = SHOP_SPAWN.x;
    this.playerY = SHOP_SPAWN.y;
    this.ensureTextures();
    this.gfx = this.add.graphics().setDepth(0);
    this.hud = this.add.graphics().setScrollFactor(0).setDepth(10000);
    this.playerCanvas = document.createElement("canvas");
    this.playerCanvas.width = 16;
    this.playerCanvas.height = 16;
    if (this.textures.exists("shop-player")) this.textures.remove("shop-player");
    const added = this.textures.addCanvas("shop-player", this.playerCanvas);
    if (!added) throw new Error("Butiksspelaren fick ingen textur.");
    this.playerTexture = added;
    this.playerShadow = this.add.image(this.playerX, this.playerY, "shop-shadow").setOrigin(0.5, 0.5);
    this.player = this.add.image(this.playerX, this.playerY, "shop-player").setOrigin(0.5, 1);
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
    }) as ShopScene["keys"];
    keyboard.addCapture(["UP", "DOWN", "LEFT", "RIGHT", "SPACE", "ENTER", "ESC", "K"]);
    this.input.on("pointerdown", this.onPointer, this);
    this.cameras.main.setBounds(0, 0, SHOP_WORLD.w, SHOP_WORLD.h);
    this.cameras.main.setRoundPixels(true);
    this.cameras.main.centerOn(SHOP_WORLD.w / 2, SHOP_WORLD.h / 2);

    if (this.launch.roomCode) {
      this.presenceSync = getShopPresenceSync(this.launch.roomCode);
      this.presenceUnsub =
        this.presenceSync?.watchPresence((seats) => this.onRemotePresence(seats)) ?? null;
      this.publishLocalPresence(true);
    }

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.teardown());
    this.drawWorld();
    this.drawHud();
    void this.refreshStock();
  }

  private async refreshStock() {
    const result = await fetchShopStock();
    if (!result.ok || this.leaving) return;
    this.stockCounts = result.stock;
    this.drawHud();
  }

  private remainingFor(itemId: ShopItemId): number {
    return this.stockCounts[itemId] ?? 0;
  }

  private applyStockCounts(counts: ShopStockCounts | undefined) {
    if (!counts) return;
    this.stockCounts = counts;
  }

  private decrementLocalStock(itemId: ShopItemId) {
    const left = this.remainingFor(itemId);
    if (left < 1) return;
    this.stockCounts = { ...this.stockCounts, [itemId]: left - 1 };
  }

  private teardown() {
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
    if (!this.inspectId) this.walk(delta / 1000);
    this.handleKeys();
    // leaveShop stops this scene mid-frame — sprites are gone after that.
    if (this.leaving || !this.sys.isActive() || !this.player) return;
    this.syncPlayerSprite();
    this.publishLocalPresence(false, this.time.now);
    this.drawWorld();
    this.drawHud();
  }

  private handleKeys() {
    if (Phaser.Input.Keyboard.JustDown(this.keys.k)) {
      this.leaveShop();
      return;
    }
    if (Phaser.Input.Keyboard.JustDown(this.keys.esc)) {
      if (this.inspectId) this.closeInspect();
      else this.leaveShop();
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
    this.playerX = Phaser.Math.Clamp(this.playerX + mx * WALK_PX_PER_SEC * dt, 16, SHOP_WORLD.w - 16);
    this.playerY = Phaser.Math.Clamp(this.playerY + my * WALK_PX_PER_SEC * dt, 96, SHOP_WORLD.h - 16);
    const facing = poseFromWalk(mx, my);
    if (facing) {
      this.pose = facing.pose;
      this.facingLeft = facing.facingLeft;
    }
    this.playerFrame = walkFrameAt(this.walkClock);
  }

  private atShelf(): ShopShelf | null {
    return nearestShelf(this.playerX, this.playerY, this.shelves);
  }

  private onSpace() {
    if (this.buying || this.leaving) return;
    const wallet = walletFromProfile(this.profile);
    if (this.inspectId) {
      void this.purchaseInspect(this.inspectId, wallet);
      return;
    }
    const shelf = this.atShelf();
    if (!shelf) return;
    this.inspectId = shelf.id;
    this.shop = openShop();
    this.message = null;
  }

  private async purchaseInspect(itemId: ShopItemId, wallet: ReturnType<typeof walletFromProfile>) {
    this.buying = true;
    this.message = "…";
    try {
      const remote = await buyServerShopItem(getIdToken, itemId);
      if (remote.ok) {
        const item = shopItemById(itemId);
        if (!item) {
          this.message = "SAKNAS";
          return;
        }
        this.applyStockCounts(remote.stock);
        this.applyBuy({
          ok: true,
          wallet: remote.wallet,
          item,
          message: remote.message ?? `KÖPT ${item.name}`,
        });
        return;
      }

      // Soft-fail without Admin / auth: keep local stub so offline/CI still plays.
      if (
        remote.error === "admin_unavailable" ||
        remote.error === "no_token" ||
        remote.error === "network"
      ) {
        const local = buyShopItem(wallet, itemId, this.remainingFor(itemId));
        if (local.ok) this.decrementLocalStock(itemId);
        this.applyBuy(local);
        return;
      }

      this.message = remote.message ?? remote.error;
      this.applyStockCounts(remote.stock);
      if (remote.wallet) {
        this.profile = {
          ...withWallet(this.profile, remote.wallet),
          updatedAt: new Date().toISOString(),
        };
        persistProfile(window.localStorage, this.profile);
        this.registry.set("profile", this.profile);
      }
    } finally {
      this.buying = false;
    }
  }

  private applyBuy(result: ShopBuyResult) {
    this.message = result.message;
    if (!result.ok) return;
    let next = withWallet(this.profile, result.wallet);
    const cosmetic = applyCosmetic(result.wallet, result.item);
    if (cosmetic.hat !== undefined) next = { ...next, hat: cosmetic.hat };
    next = { ...next, updatedAt: new Date().toISOString() };
    this.profile = next;
    persistProfile(window.localStorage, this.profile);
    this.registry.set("profile", this.profile);
    this.paintLocalPlayer();
  }

  private closeInspect() {
    this.inspectId = null;
    this.shop = closedShop();
  }

  private leaveShop() {
    if (this.leaving) return;
    this.leaving = true;
    this.closeInspect();
    let target: "practice" | "clubhouse" | "lobby";
    switch (this.launch.returnTo) {
      case "practice":
        target = "practice";
        break;
      case "clubhouse":
        target = "clubhouse";
        break;
      case "lobby":
        target = "lobby";
        break;
      default: {
        const _exhaustive: never = this.launch.returnTo;
        target = _exhaustive;
        break;
      }
    }
    // Wake the slept caller first, then stop. Stopping mid-update used to throw
    // on setFlipX and leave practice/lobby asleep (soft-lock).
    this.scene.wake(target);
    this.scene.stop();
  }

  private onPointer(pointer: Phaser.Input.Pointer) {
    const at = pointerInView(this.game.canvas, pointer.event);
    if (!at) return;
    const id = hitHudButton(this.buttons(), at.x, at.y);
    if (!id) return;
    switch (id) {
      case "shop:space":
        this.onSpace();
        return;
      case "shop:leave":
        this.leaveShop();
        return;
      case "shop:esc":
        if (this.inspectId) this.closeInspect();
        else this.leaveShop();
        return;
      default:
        return;
    }
  }

  private buttons() {
    const shelf = this.atShelf();
    const item = this.inspectId ? shopItemById(this.inspectId) : null;
    const wallet = walletFromProfile(this.profile);
    return shopActionButtons({
      atShelf: Boolean(shelf),
      inspecting: Boolean(this.inspectId),
      canBuy: item ? canBuyItem(wallet, item, this.remainingFor(item.id)) : false,
    });
  }

  private ensureTextures() {
    if (this.textures.exists("shop-shadow")) return;
    const shadow = document.createElement("canvas");
    shadow.width = SHADOW_W;
    shadow.height = SHADOW_H;
    const shadowCtx = shadow.getContext("2d");
    if (!shadowCtx) throw new Error("Butiksskuggan fick ingen rityta.");
    paintShadow(shadowCtx);
    this.textures.addCanvas("shop-shadow", shadow);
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

  private syncPlayerSprite() {
    if (!this.player || !this.playerShadow) return;
    this.paintLocalPlayer();
    this.player.setPosition(this.playerX, this.playerY).setDepth(this.playerY);
    this.playerShadow.setPosition(this.playerX, this.playerY - 1).setDepth(this.playerY - 1);
  }

  private localPresenceDraft() {
    return {
      uid: this.profile.profileId,
      x: this.playerX,
      y: this.playerY,
      pose: this.pose as ShopPresencePose,
      facingLeft: this.facingLeft,
      frame: (this.playerFrame === "stepA" || this.playerFrame === "stepB"
        ? this.playerFrame
        : "idle") as ShopPresenceFrame,
      clothes: lookFromProfile(this.profile),
    };
  }

  private publishLocalPresence(force: boolean, time = 0) {
    if (!this.presenceSync) return;
    if (!force && time - this.lastPresencePublishAt < 80) return;
    this.lastPresencePublishAt = time || this.time.now;
    void this.presenceSync.publishPresence(this.localPresenceDraft()).catch(() => undefined);
  }

  private onRemotePresence(seats: ShopPresence[]) {
    const remotes = remoteShopPresenceExcept(seats, this.profile.profileId);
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

  private createRemoteSeat(presence: ShopPresence): RemoteShopVisual {
    const key = `shop-remote-${presence.uid}`;
    const canvas = document.createElement("canvas");
    canvas.width = 16;
    canvas.height = 16;
    if (this.textures.exists(key)) this.textures.remove(key);
    const texture = this.textures.addCanvas(key, canvas);
    if (!texture) throw new Error("Fjärrkund fick ingen textur.");
    const visual: RemoteShopVisual = {
      uid: presence.uid,
      canvas,
      texture,
      player: this.add.image(0, 0, key).setOrigin(0.5, 1),
      shadow: this.add.image(0, 0, "shop-shadow").setOrigin(0.5, 0.5),
      paintedKey: "",
      presence,
    };
    this.paintRemoteSeat(visual);
    return visual;
  }

  private paintRemoteSeat(visual: RemoteShopVisual) {
    const { presence } = visual;
    const flip = presence.facingLeft && presence.pose === "side";
    const c = presence.clothes;
    const key = `${presence.pose}:${flip ? "L" : "R"}:${presence.frame}:${c.hat}:${c.hair}:${c.shirt}:${c.pants}:${c.shoes}`;
    if (key === visual.paintedKey) return;
    visual.paintedKey = key;
    const ctx = visual.canvas.getContext("2d");
    if (!ctx) return;
    paintPlayer(ctx, presence.pose, resolveClothes(c), presence.frame as PlayerFrame);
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
    const key = `shop-remote-${uid}`;
    if (this.textures.exists(key)) this.textures.remove(key);
    this.remoteSeats.delete(uid);
  }

  private clearRemoteSeats() {
    for (const uid of [...this.remoteSeats.keys()]) this.destroyRemoteSeat(uid);
  }

  private drawWorld() {
    this.gfx.clear();
    paintShopRoom(this.gfx, SHOP_WORLD.w, SHOP_WORLD.h);
    for (const shelf of this.shelves) {
      this.paintShelf(shelf);
    }
    const near = this.atShelf();
    if (near && !this.inspectId) {
      drawShelfHint(this.gfx, near.label, near.x + near.w / 2, near.y + near.h + 8);
    }
  }

  private paintShelf(shelf: ShopShelf) {
    paintShopShelf(this.gfx, shelf);
    const label = fitShelfLabel(shelf.label, shelfLabelMaxWidth(shelf.w));
    paintText(this.gfx, label, shelf.x + 6, shelf.y + shelf.h - 12, UI.ink, 1);
  }

  private drawHud() {
    this.hud.clear();
    const wallet = walletFromProfile(this.profile);
    drawShopChrome(this.hud, wallet, this.message, Boolean(this.presenceSync));
    if (this.inspectId) {
      const item = shopItemById(this.inspectId);
      if (item) drawShelfInspect(this.hud, item, wallet, this.remainingFor(item.id));
    }
    drawButtons(this.hud, this.buttons());
  }
}
