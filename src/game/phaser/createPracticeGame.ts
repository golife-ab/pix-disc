import Phaser from "phaser";
import { ClubhouseScene } from "@/game/phaser/ClubhouseScene";
import { LobbyScene } from "@/game/phaser/LobbyScene";
import { PracticeScene } from "@/game/phaser/PracticeScene";
import { ResultsScene } from "@/game/phaser/ResultsScene";
import { ShopScene } from "@/game/phaser/ShopScene";
import type { Profile } from "@/profile/profile";

export function createPracticeGame(parent: HTMLElement, profile: Profile) {
  return new Phaser.Game({
    type: Phaser.AUTO,
    width: 512,
    height: 288,
    parent,
    pixelArt: true,
    backgroundColor: "#14331c",
    banner: false,
    audio: { noAudio: true },
    fps: { target: 60 },
    scale: {
      mode: Phaser.Scale.NONE,
      width: 512,
      height: 288,
    },
    scene: [LobbyScene, PracticeScene, ShopScene, ClubhouseScene, ResultsScene],
    callbacks: {
      preBoot: (game) => {
        game.registry.set("profile", profile);
      },
    },
  });
}
