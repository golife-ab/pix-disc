export function overlapsBasket(
  disc: { x: number; y: number },
  basket: { x: number; y: number },
  radius: number,
): boolean {
  const dx = disc.x - basket.x;
  const dy = disc.y - basket.y;
  return dx * dx + dy * dy <= radius * radius;
}
