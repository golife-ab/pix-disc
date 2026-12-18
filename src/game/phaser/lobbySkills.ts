import Phaser from "phaser";
import { readProgress, remaining, saveProgress, SKILLS, upgrade } from "../sim/skills";
import { drawSkills, skillHit, UPGRADE_X } from "./skillHud";
import type { PixelGfx } from "./pixelUi";

type Keys = Record<"p" | "esc" | "up" | "down" | "enter", Phaser.Input.Keyboard.Key>;

/** Shared by the main menu, public directory and walking room. */
export class LobbySkills {
  open = false;
  private cursor = 0;
  private progress;

  constructor(private profileId: string) {
    this.progress = readProgress(window.localStorage, profileId);
  }

  get hasPoints() { return remaining(this.progress) > 0; }

  get label() {
    const points = remaining(this.progress);
    return points ? "MIN SPELARE +" + points : "MIN SPELARE";
  }

  draw(g: PixelGfx) {
    drawSkills(g, this.progress, this.open, this.cursor, true);
  }

  toggle() {
    this.open = !this.open;
    if (this.open) this.progress = readProgress(window.localStorage, this.profileId);
  }

  private raise() {
    this.progress = readProgress(window.localStorage, this.profileId);
    const next = upgrade(this.progress, SKILLS[this.cursor]!);
    if (next !== this.progress) saveProgress(window.localStorage, this.profileId, next);
    this.progress = next;
  }

  handleKeys(keys: Keys) {
    const down = Phaser.Input.Keyboard.JustDown;
    if (down(keys.p) || (this.open && down(keys.esc))) this.toggle();
    else if (!this.open) return false;
    else if (down(keys.up)) this.cursor = (this.cursor + SKILLS.length - 1) % SKILLS.length;
    else if (down(keys.down)) this.cursor = (this.cursor + 1) % SKILLS.length;
    else if (down(keys.enter)) this.raise();
    else return false;
    return true;
  }

  pointer(x: number, y: number) {
    const hit = skillHit(x, y, this.open, true);
    if (hit === "toggle") this.toggle();
    else if (hit) {
      this.cursor = SKILLS.indexOf(hit);
      if (x >= UPGRADE_X) this.raise();
    } else return this.open;
    return true;
  }
}
