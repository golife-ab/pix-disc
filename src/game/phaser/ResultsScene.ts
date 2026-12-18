import Phaser from "phaser";
import { paintText } from "@/game/phaser/font";
import { drawButtons, hitHudButton } from "@/game/phaser/hudButtons";
import { pointerInView } from "@/game/phaser/pointer";
import { drawResultsBoard, resultsBoardButtons } from "@/game/phaser/resultsHud";
import { UI } from "@/game/phaser/pixelUi";
import { lobbyResumeHome, lobbyResumeRoom } from "@/game/sim/lobby-resume";
import {
  buildResultsSummary,
  type ResultsLaunch,
} from "@/game/sim/round-results";
import type { Profile } from "@/profile/profile";

export class ResultsScene extends Phaser.Scene {
  private launch!: ResultsLaunch;
  private gfx!: Phaser.GameObjects.Graphics;
  private keys!: {
    space: Phaser.Input.Keyboard.Key;
    esc: Phaser.Input.Keyboard.Key;
    r: Phaser.Input.Keyboard.Key;
    l: Phaser.Input.Keyboard.Key;
  };

  constructor() {
    super("results");
  }

  create() {
    const raw = this.registry.get("resultsLaunch") as ResultsLaunch | undefined;
    if (!raw?.scorecard) {
      this.goLeave();
      return;
    }
    this.launch = raw;
    this.cameras.main.setRoundPixels(true);
    this.gfx = this.add.graphics().setScrollFactor(0).setDepth(1);

    const keyboard = this.input.keyboard;
    if (!keyboard) throw new Error("Tangentbordet saknas.");
    this.keys = keyboard.addKeys({
      space: Phaser.Input.Keyboard.KeyCodes.SPACE,
      esc: Phaser.Input.Keyboard.KeyCodes.ESC,
      r: Phaser.Input.Keyboard.KeyCodes.R,
      l: Phaser.Input.Keyboard.KeyCodes.L,
    }) as ResultsScene["keys"];
    keyboard.addCapture(["SPACE", "ESC", "R", "L"]);
    this.input.on("pointerdown", this.onPointer, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.input.off("pointerdown", this.onPointer, this);
    });

    this.draw();
  }

  update() {
    if (Phaser.Input.Keyboard.JustDown(this.keys.esc) || Phaser.Input.Keyboard.JustDown(this.keys.l)) {
      this.goLeave();
      return;
    }
    if (this.launch.roomCode && Phaser.Input.Keyboard.JustDown(this.keys.r)) {
      this.goRoom();
      return;
    }
    if (!this.launch.roomCode && Phaser.Input.Keyboard.JustDown(this.keys.space)) {
      this.goAgain();
    }
  }

  private buttons() {
    return resultsBoardButtons(Boolean(this.launch.roomCode));
  }

  private draw() {
    this.gfx.clear();
    const summary = buildResultsSummary(this.launch);
    drawResultsBoard(this.gfx, summary);
    drawButtons(this.gfx, this.buttons());
    if (this.launch.xpEarned) paintText(this.gfx, `+${this.launch.xpEarned} XP`, 428, 8, UI.gold);
    paintText(this.gfx, "PIXDISC", 8, 8, UI.gold, 1);
  }

  private onPointer(pointer: Phaser.Input.Pointer) {
    const at = pointerInView(this.game.canvas, pointer.event);
    if (!at) return;
    const id = hitHudButton(this.buttons(), at.x, at.y);
    if (id === "results:leave") this.goLeave();
    else if (id === "results:room") this.goRoom();
    else if (id === "results:again") this.goAgain();
  }

  private goLeave() {
    this.registry.remove("resultsLaunch");
    this.registry.set("lobbyResume", lobbyResumeHome());
    this.scene.start("lobby");
  }

  private goRoom() {
    const code = this.launch.roomCode;
    if (!code) {
      this.goLeave();
      return;
    }
    this.registry.remove("resultsLaunch");
    this.registry.set("lobbyResume", lobbyResumeRoom(code));
    this.scene.start("lobby");
  }

  private goAgain() {
    const profile = this.registry.get("profile") as Profile | undefined;
    this.registry.remove("resultsLaunch");
    this.registry.set("launch", {
      courseId: this.launch.courseId,
      guest: false,
      roomCode: null,
      online: false,
    });
    this.registry.set("courseId", this.launch.courseId);
    if (profile) this.registry.set("profile", profile);
    this.scene.start("practice");
  }
}
