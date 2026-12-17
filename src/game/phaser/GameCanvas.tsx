"use client";

import { useEffect, useRef } from "react";
import { loadProfile, type Profile } from "@/profile/profile";

const VIEW_W = 512;
const VIEW_H = 288;

type PracticeGame = {
  destroy: (removeCanvas: boolean) => void;
  scene: { getScene: (key: string) => { applyCloudProfile?: (profile: Profile) => void } | null };
};

export function GameCanvas() {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    let dead = false;
    let game: PracticeGame | undefined;

    const fit = () => {
      const canvas = host.querySelector("canvas");
      if (!canvas) return;
      const chrome = 28;
      const zoom = Math.max(
        1,
        Math.floor(
          Math.min((window.innerWidth - chrome) / VIEW_W, (window.innerHeight - chrome) / VIEW_H),
        ),
      );
      canvas.style.setProperty("width", `${VIEW_W * zoom}px`, "important");
      canvas.style.setProperty("height", `${VIEW_H * zoom}px`, "important");
      canvas.style.imageRendering = "pixelated";
    };

    const now = new Date().toISOString();
    const profile = loadProfile(window.localStorage, now, () => crypto.randomUUID());
    let unmountEmail: (() => void) | undefined;
    let unmountName: (() => void) | undefined;

    void (async () => {
      const { createPracticeGame } = await import("@/game/phaser/createPracticeGame");
      const { hydrateCloudProfile } = await import("@/cloud/firebase-client");
      const { mountEmailForm } = await import("@/cloud/email-form");
      const { mountNameForm } = await import("@/cloud/name-form");
      if (dead) return;
      unmountEmail = mountEmailForm(host).destroy;
      unmountName = mountNameForm(host).destroy;
      game = createPracticeGame(host, profile) as PracticeGame;
      fit();
      host.querySelector("canvas")?.focus();
      const synced = await hydrateCloudProfile(window.localStorage, now, () => crypto.randomUUID());
      if (dead) return;
      game.scene.getScene("lobby")?.applyCloudProfile?.(synced);
      game.scene.getScene("practice")?.applyCloudProfile?.(synced);
    })();

    window.addEventListener("resize", fit);
    return () => {
      dead = true;
      window.removeEventListener("resize", fit);
      unmountEmail?.();
      unmountName?.();
      game?.destroy(true);
    };
  }, []);

  return <div ref={hostRef} className="game-shell" />;
}
