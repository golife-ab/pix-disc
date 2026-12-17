import Phaser from "phaser";
import { hydrateCloudProfile } from "@/cloud/firebase-client";
import { getLobbyBackend, lobbyNetworkLabel } from "@/cloud/lobby";
import { paintText, textWidth } from "@/game/phaser/font";
import {
  drawButtons,
  hitHudButton,
  lobbyHomeButtons,
  lobbyJoinButtons,
  lobbyJoinSlots,
  lobbyRoomButtons,
} from "@/game/phaser/hudButtons";
import { UI, VIEW_H, VIEW_W, drawWindow } from "@/game/phaser/pixelUi";
import { pointerInView } from "@/game/phaser/pointer";
import {
  HOME_ITEMS,
  ROOM_ITEMS,
  backspaceJoinCode,
  confirmLobby,
  createLobbyState,
  cycleJoinSlot,
  moveLobbyCursor,
  roomItemAt,
  setLobbyCursor,
  typeJoinCode,
  type LobbyBackend,
  type LobbyState,
  type LaunchConfig,
} from "@/game/sim/lobby";
import { type Profile } from "@/profile/profile";

export class LobbyScene extends Phaser.Scene {
  private profile!: Profile;
  private backend!: LobbyBackend;
  private state!: LobbyState;
  private gfx!: Phaser.GameObjects.Graphics;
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
    b: Phaser.Input.Keyboard.Key;
    g: Phaser.Input.Keyboard.Key;
  };

  constructor() {
    super("lobby");
  }

  private hydrating = false;
  private confirming = false;

  create() {
    this.hydrating = true;
    this.profile = this.registry.get("profile") as Profile;
    this.backend = getLobbyBackend();
    this.state = createLobbyState(this.profile.name || "Spelare", this.profile.profileId);
    this.cameras.main.setRoundPixels(true);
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
      b: Phaser.Input.Keyboard.KeyCodes.B,
      g: Phaser.Input.Keyboard.KeyCodes.G,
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
    ]);
    keyboard.on("keydown", this.onKey, this);
    this.input.on("pointerdown", this.onPointer, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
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
    this.draw();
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
    } finally {
      this.hydrating = false;
    }
  }

  update() {
    if (this.hydrating || this.confirming) return;
    if (Phaser.Input.Keyboard.JustDown(this.keys.up)) this.move(-1);
    if (Phaser.Input.Keyboard.JustDown(this.keys.down)) this.move(1);
    if (this.state.screen === "home") {
      const index = this.numberIndex();
      if (index !== null && index < HOME_ITEMS.length) {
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
    return null;
  }

  private onKey(event: KeyboardEvent) {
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

  private back() {
    if (this.state.screen === "home") return;
    this.state = { ...this.state, screen: "home", cursor: 0, joinError: null, room: null };
    this.draw();
  }

  private async confirm() {
    if (this.hydrating || this.confirming) return;
    this.confirming = true;
    try {
      const result = await confirmLobby(this.state, Math.random, this.backend);
      this.state = result.state;
      if (result.type === "launch") {
        this.launch(result.launch);
        return;
      }
      this.draw();
    } catch {
      this.state = { ...this.state, joinError: "NÄT FEL" };
      this.draw();
    } finally {
      this.confirming = false;
    }
  }

  private launch(launch: LaunchConfig) {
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

  private click(id: string) {
    if (id.startsWith("home:")) {
      const item = id.slice(5);
      const index = HOME_ITEMS.findIndex((entry) => entry === item);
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
    switch (this.state.screen) {
      case "home":
        return lobbyHomeButtons(this.state);
      case "join":
        return [...lobbyJoinSlots(this.state), ...lobbyJoinButtons()];
      case "room":
        return lobbyRoomButtons(this.state);
      default: {
        const _exhaustive: never = this.state.screen;
        throw new Error(`Okänd lobby: ${_exhaustive}`);
      }
    }
  }

  private draw() {
    this.gfx.clear();
    this.gfx.fillStyle(UI.ink, 1);
    this.gfx.fillRect(0, 0, VIEW_W, VIEW_H);
    this.paintGround();
    if (this.state.screen === "home") this.paintClubhouse();
    paintText(this.gfx, "PIXDISC", Math.round((VIEW_W - textWidth("PIXDISC", 2)) / 2), 10, UI.gold, 2);
    paintText(this.gfx, "BARA VÄNNER", Math.round((VIEW_W - textWidth("BARA VÄNNER")) / 2), 30, UI.cream, 1);
    const name = this.state.playerName.toUpperCase();
    paintText(this.gfx, name, Math.round((VIEW_W - textWidth(name)) / 2), 44, UI.paper, 1);

    switch (this.state.screen) {
      case "home":
        drawWindow(this.gfx, 120, 64, 272, 108);
        break;
      case "join":
        drawWindow(this.gfx, 120, 72, 272, 108);
        paintText(this.gfx, "RUMSKOD  KLICKA ELLER SKRIV", 136, 84, UI.ink, 1);
        if (this.state.joinError) {
          paintText(this.gfx, this.state.joinError, 136, 186, UI.rust, 1);
        }
        break;
      case "room":
        drawWindow(this.gfx, 96, 62, 320, 176);
        if (this.state.room) {
          paintText(this.gfx, `RUM  ${this.state.room.code}`, 112, 72, UI.rust, 1);
          paintText(this.gfx, "BARA VÄNNER", 112, 86, UI.navy, 1);
          let seatY = 192;
          for (const seat of this.state.room.seats) {
            const tag = seat.you ? "DU" : "  ";
            paintText(
              this.gfx,
              `${tag} ${seat.name.toUpperCase()}`,
              280,
              seatY,
              seat.you ? UI.rust : seat.empty ? UI.muted : UI.ink,
              1,
            );
            seatY += 12;
          }
        }
        break;
      default: {
        const _exhaustive: never = this.state.screen;
        throw new Error(`Okänd lobby: ${_exhaustive}`);
      }
    }

    drawButtons(this.gfx, this.buttons());
    const net = lobbyNetworkLabel();
    paintText(this.gfx, net, Math.round((VIEW_W - textWidth(net)) / 2), VIEW_H - 18, UI.cream, 1);
  }

  private paintGround() {
    this.gfx.fillStyle(0x14331c, 1);
    this.gfx.fillRect(0, 200, VIEW_W, 88);
    this.gfx.fillStyle(0x1c4a24, 1);
    for (let x = 0; x < VIEW_W; x += 8) {
      for (let y = 200; y < VIEW_H; y += 8) {
        if (((x + y) / 8) % 2 === 0) this.gfx.fillRect(x, y, 8, 8);
      }
    }
  }

  private paintClubhouse() {
    paintHouse(this.gfx, 16);
    paintHouse(this.gfx, 424);
  }
}

function paintHouse(g: Phaser.GameObjects.Graphics, x: number) {
  g.fillStyle(0x6b4428, 1);
  g.fillRect(x, 148, 72, 52);
  g.fillStyle(0x8a5a32, 1);
  g.fillRect(x - 4, 140, 80, 12);
  g.fillStyle(UI.ink, 1);
  g.fillRect(x + 28, 168, 16, 32);
  g.fillStyle(UI.gold, 1);
  g.fillRect(x + 38, 182, 2, 2);
  g.fillStyle(0x3f8fbf, 1);
  g.fillRect(x + 8, 160, 14, 10);
  g.fillRect(x + 50, 160, 14, 10);
}
