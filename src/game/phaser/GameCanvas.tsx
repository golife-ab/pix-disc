"use client";

import { useEffect, useRef } from "react";
import { loadProfile } from "@/profile/profile";

const VIEW_W = 512;
const VIEW_H = 288;

export function GameCanvas() {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    let dead = false;
    let game: { destroy: (removeCanvas: boolean) => void } | undefined;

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

    const profile = loadProfile(window.localStorage, new Date().toISOString(), () =>
      crypto.randomUUID(),
    );

    void (async () => {
      const { createPracticeGame } = await import("@/game/phaser/createPracticeGame");
      if (dead) return;
      game = createPracticeGame(host, profile);
      fit();
      host.querySelector("canvas")?.focus();
    })();

    window.addEventListener("resize", fit);
    return () => {
      dead = true;
      window.removeEventListener("resize", fit);
      game?.destroy(true);
    };
  }, []);

  return <div ref={hostRef} className="game-shell" />;
}
