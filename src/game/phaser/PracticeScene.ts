import Phaser from "phaser";
import { PRACTICE, practiceFieldCm } from "@/content/courses/practice";
import { discBySlot, type BagDisc } from "@/content/discs";
import { simulateThrow, type Flight } from "@/game/sim/flight";
import { cos1024, sin1024 } from "@/game/sim/trig";
import { recordBasket, recordPenalty, recordThrow, startHole, type HoleState } from "@/game/sim/hole";
import { canRetrieve, canThrowFrom, throwOrigin, type Point } from "@/game/sim/throwgate";
import { paintText, textWidth } from "@/game/phaser/font";
import { paintBasket, paintDisc, paintGrass, paintPlayer, paintShadow, paintTree, type Pose } from "@/game/phaser/sprites";
import { saveProfile, type Profile } from "@/profile/profile";

const VIEW_W = 512;
const VIEW_H = 288;
const COURSE = PRACTICE;
const WORLD_W = COURSE.world.w;
const WORLD_H = COURSE.world.h;
const PX_PER_METER = COURSE.pxPerMeter;
const TEE = COURSE.tee;
const BASKET = COURSE.basket;
const TREE = COURSE.tree;
const OB_X = COURSE.obX;
const WATER = COURSE.water;
const WALK_CM_PER_SEC = 1400;

const SHIRTS = ["#e8d5a3", "#d64545", "#3d6fd4", "#f0c93a", "#7d4ea3", "#e07a32", "#2b2b2b", "#f4f4f4"];
const HATS = ["#8a5a32", "#c43737", "#2c4fa8", "#e2c14b", "#4e8a3a", "#6a3d86", "#1c1c1c", "#ececec"];

type Mode = "walk" | "aim" | "power" | "fly" | "clothes";

function cmToPx(cm: number): number {
  return Math.round((cm * PX_PER_METER) / 100);
}

function pxToCm(px: number): number {
  return Math.round((px * 100) / PX_PER_METER);
}

function mod(value: number, span: number): number {
  const remainder = value % span;
  return remainder < 0 ? remainder + span : remainder;
}

export class PracticeScene extends Phaser.Scene {
  private profile!: Profile;
  private mode: Mode = "walk";
  private aim = 0;
  private hyzer = 0;
  private power = 0;
  private powerStartedAt = 0;
  private flight: Flight | null = null;
  private flightStartedAt = 0;
  private pose: Pose = "front";
  private facingLeft = false;
  private playerX = pxToCm(TEE.x);
  private playerY = pxToCm(TEE.y);
  private discCm: Point = { x: pxToCm(TEE.x), y: pxToCm(TEE.y) };
  private discInBasket = false;
  private obMark: Point | null = null;
  private obRetrieved = true;
  private previousLie: Point = { x: pxToCm(TEE.x), y: pxToCm(TEE.y) };
  private hole: HoleState = startHole(COURSE.par);
  private bagSlot = 2;
  private selectedDisc: BagDisc = discBySlot(2);
  private hintFlashUntil = 0;
  private korgUntil = 0;
  private waterFlashUntil = 0;
  private playerCanvas!: HTMLCanvasElement;
  private playerTexture!: Phaser.Textures.CanvasTexture;
  private player!: Phaser.GameObjects.Image;
  private playerShadow!: Phaser.GameObjects.Image;
  private disc!: Phaser.GameObjects.Image;
  private discShadow!: Phaser.GameObjects.Image;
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
  };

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

  private build() {
    this.profile = this.registry.get("profile") as Profile;
    this.drawField();
    this.playerCanvas = document.createElement("canvas");
    this.playerCanvas.width = 16;
    this.playerCanvas.height = 16;
    const added = this.textures.addCanvas("player", this.playerCanvas);
    if (!added) throw new Error("Spelaren fick ingen textur.");
    this.playerTexture = added;
    this.paintCurrentPlayer();

    this.playerShadow = this.add.image(TEE.x, TEE.y, "shadow").setOrigin(0.5, 0.5);
    this.player = this.add.image(TEE.x, TEE.y, "player").setOrigin(0.5, 1);
    this.discShadow = this.add.image(0, 0, "shadow").setOrigin(0.5, 0.5).setVisible(false);
    this.disc = this.add.image(0, 0, "disc").setOrigin(0.5, 0.5).setVisible(false);
    this.add.image(BASKET.x, BASKET.y, "basket").setOrigin(0.5, 1).setDepth(BASKET.y);

    this.worldGfx = this.add.graphics();
    this.hud = this.add.graphics().setScrollFactor(0).setDepth(10000);

    this.cameras.main.setBounds(0, 0, WORLD_W, WORLD_H);
    this.cameras.main.setRoundPixels(true);
    this.cameras.main.startFollow(this.player, true, 1, 1);

    const keyboard = this.input.keyboard;
    if (!keyboard) throw new Error("Tangentbordet saknas.");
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
    }) as PracticeScene["keys"];
    keyboard.addCapture(["UP", "DOWN", "LEFT", "RIGHT", "SPACE", "C", "ESC", "ENTER", "ONE", "TWO", "THREE"]);
    this.placePlayer();
    this.syncDiscRest();
    (window as unknown as { __pix?: PracticeScene }).__pix = this;
  }

  update(time: number, delta: number) {
    const dt = delta / 1000;
    if (Phaser.Input.Keyboard.JustDown(this.keys.esc)) this.onEsc();
    if (Phaser.Input.Keyboard.JustDown(this.keys.c) && this.mode === "walk") this.mode = "clothes";
    if (Phaser.Input.Keyboard.JustDown(this.keys.enter) && this.mode === "clothes") this.closeClothes();
    if (this.mode === "walk") this.pickDisc();
    if (Phaser.Input.Keyboard.JustDown(this.keys.space)) this.onSpace(time);

    if (this.mode === "walk") this.walk(dt);
    if (this.mode === "aim") this.steer(dt);
    if (this.mode === "power") this.sweepPower(time);
    if (this.mode === "fly") this.advanceFlight(time);
    if (this.mode === "clothes") this.recolor();

    this.placePlayer();
    this.drawAim();
    this.drawHud(time);
  }

  private drawField() {
    const grass = document.createElement("canvas");
    grass.width = WORLD_W;
    grass.height = WORLD_H;
    const ctx = grass.getContext("2d");
    if (!ctx) throw new Error("Gräset fick ingen rityta.");
    paintGrass(ctx, WORLD_W, WORLD_H);
    ctx.fillStyle = "#3c9a48";
    ctx.fillRect(TEE.x - 8, TEE.y - 16, BASKET.x - TEE.x + 16, 32);
    ctx.fillStyle = "#d7c48a";
    ctx.fillRect(TEE.x - 10, TEE.y - 6, 20, 12);
    ctx.fillStyle = "#2a6f9a";
    ctx.fillRect(WATER.x, WATER.y, WATER.w, WATER.h);
    ctx.fillStyle = "#3f8fbf";
    ctx.fillRect(WATER.x + 4, WATER.y + 4, WATER.w - 8, 4);
    ctx.fillStyle = "#f4f1e4";
    for (let y = 0; y < WORLD_H; y += 12) {
      ctx.fillRect(OB_X, y, 2, 6);
    }
    const textCtx = {
      fillStyle: (color: number) => {
        ctx.fillStyle = `#${color.toString(16).padStart(6, "0")}`;
      },
      fillRect: (x: number, y: number, w: number, h: number) => {
        ctx.fillRect(x, y, w, h);
      },
    };
    paintText(textCtx, "OB", OB_X - 7, 8, 0xf4f1e4);
    paintText(textCtx, "OB", OB_X - 7, WORLD_H - 16, 0xf4f1e4);
    this.textures.addCanvas("field", grass);
    this.add.image(0, 0, "field").setOrigin(0, 0).setDepth(0);

    const basket = document.createElement("canvas");
    basket.width = 16;
    basket.height = 24;
    const basketCtx = basket.getContext("2d");
    if (!basketCtx) throw new Error("Korgen fick ingen rityta.");
    paintBasket(basketCtx);
    this.textures.addCanvas("basket", basket);

    const disc = document.createElement("canvas");
    disc.width = 8;
    disc.height = 8;
    const discCtx = disc.getContext("2d");
    if (!discCtx) throw new Error("Discen fick ingen rityta.");
    paintDisc(discCtx);
    this.textures.addCanvas("disc", disc);

    const shadow = document.createElement("canvas");
    shadow.width = 8;
    shadow.height = 4;
    const shadowCtx = shadow.getContext("2d");
    if (!shadowCtx) throw new Error("Skuggan fick ingen rityta.");
    paintShadow(shadowCtx);
    this.textures.addCanvas("shadow", shadow);

    const tree = document.createElement("canvas");
    tree.width = 16;
    tree.height = 16;
    const treeCtx = tree.getContext("2d");
    if (!treeCtx) throw new Error("Trädet fick ingen rityta.");
    paintTree(treeCtx);
    this.textures.addCanvas("tree", tree);
    this.add.image(TREE.x, TREE.y, "tree").setOrigin(0.5, 1).setDepth(TREE.y);
  }

  private paintCurrentPlayer() {
    const ctx = this.playerCanvas.getContext("2d");
    if (!ctx) return;
    const shirt = SHIRTS[mod(this.profile.shirt, SHIRTS.length)] ?? SHIRTS[0];
    const hat = HATS[mod(this.profile.hat, HATS.length)] ?? HATS[0];
    paintPlayer(ctx, this.pose, shirt, hat);
    this.playerTexture.refresh();
  }

  private setPose(pose: Pose, facingLeft: boolean) {
    if (pose === this.pose && facingLeft === this.facingLeft) return;
    this.pose = pose;
    this.facingLeft = facingLeft;
    this.paintCurrentPlayer();
    this.player.setFlipX(facingLeft && pose === "side");
  }

  private placePlayer() {
    const x = cmToPx(this.playerX);
    const y = cmToPx(this.playerY);
    this.player.setPosition(x, y).setDepth(y);
    this.playerShadow.setPosition(x, y - 1).setDepth(y - 1);
  }

  private walk(dt: number) {
    let mx = 0;
    let my = 0;
    if (this.keys.left.isDown) mx -= 1;
    if (this.keys.right.isDown) mx += 1;
    if (this.keys.up.isDown) my -= 1;
    if (this.keys.down.isDown) my += 1;
    if (mx === 0 && my === 0) return;
    if (mx !== 0 && my !== 0) {
      mx *= 0.7071;
      my *= 0.7071;
    }
    const step = WALK_CM_PER_SEC * dt;
    const margin = pxToCm(8);
    this.playerX = Phaser.Math.Clamp(this.playerX + mx * step, margin, pxToCm(WORLD_W) - margin);
    this.playerY = Phaser.Math.Clamp(this.playerY + my * step, margin, pxToCm(WORLD_H) - margin);
    if (Math.abs(mx) > Math.abs(my)) this.setPose("side", mx < 0);
    else this.setPose(my < 0 ? "back" : "front", false);
  }

  private steer(dt: number) {
    if (this.keys.left.isDown) this.aim -= 110 * dt;
    if (this.keys.right.isDown) this.aim += 110 * dt;
    if (this.keys.up.isDown) this.hyzer = Math.min(1, this.hyzer + dt * 0.85);
    if (this.keys.down.isDown) this.hyzer = Math.max(-1, this.hyzer - dt * 0.85);
    this.aim = mod(this.aim, 360);
  }

  private sweepPower(time: number) {
    const period = 1500;
    const phase = ((time - this.powerStartedAt) % period) / period;
    const triangle = phase < 0.5 ? phase * 2 : 2 - phase * 2;
    this.power = Math.round(triangle * 100);
  }

  private onSpace(time: number) {
    if (this.mode === "walk") {
      const player = { x: this.playerX, y: this.playerY };
      if (this.hole.complete) {
        this.resetHole();
        return;
      }
      if (canRetrieve(player, this.discCm, this.obMark, this.obRetrieved)) {
        this.retrieveDisc();
        return;
      }
      if (!canThrowFrom(player, this.discCm, this.obMark, this.obRetrieved)) {
        this.hintFlashUntil = time + 1400;
        return;
      }
      this.mode = "aim";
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

  private retrieveDisc() {
    if (!this.obMark) return;
    this.obRetrieved = true;
    this.discCm = { ...this.obMark };
    this.syncDiscRest();
  }

  private resetHole() {
    this.hole = startHole(COURSE.par);
    this.discInBasket = false;
    this.obMark = null;
    this.obRetrieved = true;
    this.discCm = { x: pxToCm(TEE.x), y: pxToCm(TEE.y) };
    this.previousLie = { ...this.discCm };
    this.playerX = this.discCm.x;
    this.playerY = this.discCm.y;
    this.hyzer = 0;
    this.mode = "walk";
    this.syncDiscRest();
  }

  private pickDisc() {
    if (Phaser.Input.Keyboard.JustDown(this.keys.one)) this.bagSlot = 0;
    else if (Phaser.Input.Keyboard.JustDown(this.keys.two)) this.bagSlot = 1;
    else if (Phaser.Input.Keyboard.JustDown(this.keys.three)) this.bagSlot = 2;
    else return;
    this.selectedDisc = discBySlot(this.bagSlot);
  }

  private onEsc() {
    if (this.mode === "aim" || this.mode === "power") {
      this.mode = "walk";
      this.hyzer = 0;
      this.syncDiscRest();
      return;
    }
    if (this.mode === "clothes") this.closeClothes();
  }

  private closeClothes() {
    this.profile = {
      ...this.profile,
      shirt: mod(this.profile.shirt, SHIRTS.length),
      hat: mod(this.profile.hat, HATS.length),
      updatedAt: new Date().toISOString(),
    };
    saveProfile(window.localStorage, this.profile);
    this.registry.set("profile", this.profile);
    this.mode = "walk";
  }

  private recolor() {
    let shirt = this.profile.shirt;
    let hat = this.profile.hat;
    if (Phaser.Input.Keyboard.JustDown(this.keys.left)) shirt -= 1;
    if (Phaser.Input.Keyboard.JustDown(this.keys.right)) shirt += 1;
    if (Phaser.Input.Keyboard.JustDown(this.keys.up)) hat += 1;
    if (Phaser.Input.Keyboard.JustDown(this.keys.down)) hat -= 1;
    shirt = mod(shirt, SHIRTS.length);
    hat = mod(hat, HATS.length);
    if (shirt === this.profile.shirt && hat === this.profile.hat) return;
    this.profile = { ...this.profile, shirt, hat };
    this.paintCurrentPlayer();
  }

  private throwDisc(time: number) {
    const origin = throwOrigin(this.discCm, this.obMark);
    this.previousLie = { ...origin };
    this.obMark = null;
    this.obRetrieved = true;
    this.discInBasket = false;
    this.hole = recordThrow(this.hole);
    this.flight = simulateThrow({
      x: Math.round(origin.x),
      y: Math.round(origin.y),
      aimDegrees: Math.round(this.aim),
      hyzer: this.hyzer,
      power: this.power,
      disc: this.selectedDisc.stats,
      wind: { x: 0, y: 0 },
      field: practiceFieldCm(COURSE),
    });
    this.flightStartedAt = time;
    this.mode = "fly";
    this.disc.setVisible(true);
    this.discShadow.setVisible(true);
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
    switch (flight.outcome) {
      case "basket":
        this.discInBasket = true;
        this.discCm = { x: pxToCm(BASKET.x), y: pxToCm(BASKET.y) };
        this.hole = recordBasket(this.hole);
        this.korgUntil = time + 1600;
        break;
      case "ob":
        this.obMark = flight.obCrossing ?? null;
        this.obRetrieved = false;
        this.discCm = flight.landing;
        this.hole = recordPenalty(this.hole);
        break;
      case "water":
        this.discCm = { ...this.previousLie };
        this.obMark = null;
        this.obRetrieved = true;
        this.hole = recordPenalty(this.hole);
        this.waterFlashUntil = time + 1600;
        break;
      case "tree":
      case "ground":
        this.discCm = flight.landing;
        break;
      default: {
        const _exhaustive: never = flight.outcome;
        throw new Error(`Okänt utfall: ${_exhaustive}`);
      }
    }
    this.syncDiscRest();
    this.mode = "walk";
  }

  private syncDiscRest() {
    const x = cmToPx(this.discCm.x);
    const y = cmToPx(this.discCm.y);
    const lift = this.discInBasket ? 12 : 0;
    this.discShadow.setPosition(x, y).setDepth(y).setVisible(true);
    this.disc.setPosition(x, y - lift).setDepth(y + 1).setVisible(true);
    this.disc.setRotation(0);
  }

  private showSample(flight: Flight, index: number) {
    const sample = flight.samples[index];
    if (!sample) return;
    const x = cmToPx(sample.x);
    const y = cmToPx(sample.y);
    const lift = cmToPx(sample.z);
    this.discShadow.setPosition(x, y).setDepth(y).setVisible(true);
    this.disc.setPosition(x, y - lift).setDepth(y + 1).setVisible(true);
    const tilt = this.hyzer > 0.35 ? -0.5 : this.hyzer < -0.35 ? 0.5 : 0;
    this.disc.setRotation(tilt);
  }

  private drawAim() {
    this.worldGfx.clear();
    if (this.obMark) {
      const mx = cmToPx(this.obMark.x);
      const my = cmToPx(this.obMark.y);
      this.worldGfx.fillStyle(0xf4f1e4, 1);
      this.worldGfx.fillRect(mx, my - 7, 1, 7);
      this.worldGfx.fillStyle(0xd64545, 1);
      this.worldGfx.fillRect(mx + 1, my - 7, 4, 3);
    }
    if (this.mode !== "aim" && this.mode !== "power") return;
    const origin = throwOrigin(this.discCm, this.obMark);
    const x = cmToPx(origin.x);
    const y = cmToPx(origin.y) - 8;
    const deg = Math.round(this.aim);
    const reach = 26;
    const x2 = x + Math.round((cos1024(deg) * reach) / 1024);
    const y2 = y + Math.round((sin1024(deg) * reach) / 1024);
    this.worldGfx.fillStyle(0xf4f1e4, 1);
    plotLine(this.worldGfx, x, y, x2, y2);
    this.discShadow.setPosition(x2, y2 + 8).setVisible(true).setDepth(y2);
    const lift = 6 + Math.round(Math.abs(this.hyzer) * 4);
    this.disc.setPosition(x2, y2 + 8 - lift).setVisible(true).setDepth(y2 + 1);
    this.disc.setRotation(this.hyzer * 0.8);
  }

  private drawHud(time: number) {
    this.hud.clear();
    this.hud.fillStyle(0x0f380f, 1);
    this.hud.fillRect(0, VIEW_H - 16, VIEW_W, 16);
    const line = this.hint();
    paintText(this.hud, line, Math.round((VIEW_W - textWidth(line)) / 2), VIEW_H - 12, 0xe7f0c4, 1);

    const strokes = `SLAG ${this.hole.strokes}`;
    paintText(this.hud, strokes, 8, 8, 0xe7f0c4, 1);
    paintText(this.hud, this.selectedDisc.name, VIEW_W - 8 - textWidth(this.selectedDisc.name), 8, 0xe7f0c4, 1);

    if (time < this.hintFlashUntil) {
      const flash = this.obMark && !this.obRetrieved ? "HÄMTA DISCEN" : "GÅ TILL DISCEN";
      paintText(
        this.hud,
        flash,
        Math.round((VIEW_W - textWidth(flash)) / 2),
        VIEW_H - 28,
        0xf0c93a,
        1,
      );
    }

    if (this.mode === "aim" || this.mode === "power") {
      const label = this.hyzer > 0.12 ? "HYZER" : this.hyzer < -0.12 ? "ANHYZER" : "PLATT";
      paintText(this.hud, label, 8, 20, 0xf4f1e4, 1);
    }

    if (this.hole.complete) {
      const done = `HÅLET KLART  ${this.hole.strokes} SLAG`;
      paintText(this.hud, done, Math.round((VIEW_W - textWidth(done, 2)) / 2), 100, 0xf0c93a, 2);
    }

    if (time < this.waterFlashUntil) {
      const wet = "VATTEN +1";
      paintText(this.hud, wet, Math.round((VIEW_W - textWidth(wet)) / 2), 84, 0x3f8fbf, 1);
    }

    if (this.mode === "power") {
      this.hud.fillStyle(0x14331c, 1);
      this.hud.fillRect(156, 28, 200, 9);
      this.hud.fillStyle(0xf0c93a, 1);
      this.hud.fillRect(156, 28, this.power * 2, 9);
      paintText(this.hud, "HÅRDHET", 156, 18, 0xe7f0c4, 1);
    }

    if (this.mode === "clothes") {
      this.hud.fillStyle(0x0f380f, 1);
      this.hud.fillRect(96, 20, 320, 62);
      this.hud.fillStyle(0xe7f0c4, 1);
      this.hud.fillRect(96, 20, 320, 1);
      paintText(this.hud, "KLÄDER", 112, 28, 0xf4f1e4, 1);
      paintText(this.hud, "VÄNSTER HÖGER TRÖJA", 112, 42, 0xe7f0c4, 1);
      paintText(this.hud, "UPP NER MÖSSA", 112, 54, 0xe7f0c4, 1);
      paintText(this.hud, "ENTER SPARAR", 112, 66, 0xe7f0c4, 1);
    }

    if (time < this.korgUntil) {
      const label = "KORG";
      paintText(this.hud, label, Math.round((VIEW_W - textWidth(label, 2)) / 2), 120, 0xf0c93a, 2);
    }
  }

  private hint(): string {
    if (this.mode === "aim") return "VÄNSTER HÖGER VINKEL  UPP NER HYZER  SPACE";
    if (this.mode === "power") return "SPACE LÅSER  ESC AVBRYTER";
    if (this.mode === "fly") return this.selectedDisc.name;
    if (this.mode === "clothes") return "ESC STÄNGER";
    if (this.hole.complete) return "SPACE NYTT HÅL";
    if (this.obMark && !this.obRetrieved) return "GÅ TILL DISCEN  SPACE HÄMTAR";
    if (this.obMark) return "GÅ TILL MARKERINGEN  SPACE KASTAR";
    if (this.discInBasket) return "I KORGEN";
    return "PILAR GÅR  SPACE SIKTAR  1 2 3 DISC  C KLÄDER";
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
