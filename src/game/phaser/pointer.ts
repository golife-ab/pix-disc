import { VIEW_H, VIEW_W } from "@/game/phaser/pixelUi";

export function pointerInView(
  canvas: HTMLCanvasElement,
  event: Event | undefined,
): { x: number; y: number } | null {
  if (!event || !("clientX" in event)) return null;
  const rect = canvas.getBoundingClientRect();
  const src = event as PointerEvent;
  if (rect.width <= 0 || rect.height <= 0) return null;
  return {
    x: Math.floor(((src.clientX - rect.left) / rect.width) * VIEW_W),
    y: Math.floor(((src.clientY - rect.top) / rect.height) * VIEW_H),
  };
}
