import { describe, expect, test } from "vitest";
import {
  applyClothesHit,
  clothesHitFromKey,
  clothesLayout,
  defaultLook,
  hitClothes,
  HAT_NONE,
  lookFromProfile,
  pointerToHud,
  resolveClothes,
  slotByDelta,
  slotValueLabel,
  swatchHex,
} from "@/profile/clothes";

describe("kläder", () => {
  test("gammal profil utan hår byxor skor får standardvärden", () => {
    expect(lookFromProfile({ hat: 1, shirt: 3 })).toEqual({
      hat: 1,
      hair: 0,
      shirt: 3,
      pants: 0,
      shoes: 0,
    });
  });

  test("mössa INGEN målar h-pixlar i hårfärg", () => {
    const painted = resolveClothes({ ...defaultLook(), hat: HAT_NONE, hair: 3 });
    expect(painted.hatOn).toBe(false);
    expect(painted.hat).toBe(painted.hair);
    expect(painted.hair).toBe("#1c1c1c");
    expect(slotValueLabel("hat", HAT_NONE)).toBe("INGEN");
    expect(swatchHex("hat", HAT_NONE)).toBeNull();
  });

  test("C öppnar, pilar byter rad och färg, Enter sparar, Esc stänger", () => {
    expect(clothesHitFromKey("c", false, "hat")).toEqual({ type: "open" });
    expect(clothesHitFromKey("up", false, "hat")).toBeNull();
    expect(clothesHitFromKey("down", true, "hat")).toEqual({ type: "select", slot: "hair" });
    expect(clothesHitFromKey("up", true, "hat")).toEqual({ type: "select", slot: "shoes" });
    expect(clothesHitFromKey("left", true, "shirt")).toEqual({
      type: "cycle",
      slot: "shirt",
      delta: -1,
    });
    expect(clothesHitFromKey("right", true, "pants")).toEqual({
      type: "cycle",
      slot: "pants",
      delta: 1,
    });
    expect(clothesHitFromKey("enter", true, "hat")).toEqual({ type: "save" });
    expect(clothesHitFromKey("esc", true, "hat")).toEqual({ type: "close" });
    expect(clothesHitFromKey("c", true, "hat")).toEqual({ type: "close" });
    expect(slotByDelta("shoes", 1)).toBe("hat");
  });

  test("klick på C KLÄDER, rutor, pilar, SPARA och STÄNG", () => {
    const layout = clothesLayout();
    // Floating open chip removed — open via bottom strip / C key only.
    expect(hitClothes(400, 20, false)).toBeNull();

    const hair = layout.rows[1]!;
    expect(hitClothes(hair.row.x + 2, hair.row.y + 2, true, "hat")).toEqual({
      type: "select",
      slot: "hair",
    });
    expect(hitClothes(hair.prev.x + 1, hair.prev.y + 1, true, "hat")).toEqual({
      type: "cycle",
      slot: "hair",
      delta: -1,
    });
    expect(hitClothes(hair.next.x + 1, hair.next.y + 1, true, "hat")).toEqual({
      type: "cycle",
      slot: "hair",
      delta: 1,
    });
    expect(
      hitClothes(layout.swatches[2]!.rect.x + 1, layout.swatches[2]!.rect.y + 1, true, "hair"),
    ).toEqual({
      type: "set",
      slot: "hair",
      index: 2,
    });

    expect(layout.swatches).toHaveLength(9);
    expect(
      hitClothes(
        layout.swatches[HAT_NONE]!.rect.x + 1,
        layout.swatches[HAT_NONE]!.rect.y + 1,
        true,
        "hat",
      ),
    ).toEqual({ type: "set", slot: "hat", index: HAT_NONE });
    expect(
      hitClothes(
        layout.swatches[HAT_NONE]!.rect.x + 1,
        layout.swatches[HAT_NONE]!.rect.y + 1,
        true,
        "hair",
      ),
    ).toBeNull();

    expect(hitClothes(layout.saveBtn.x + 1, layout.saveBtn.y + 1, true)).toEqual({ type: "save" });
    expect(hitClothes(layout.closeBtn.x + 1, layout.closeBtn.y + 1, true)).toEqual({
      type: "close",
    });
  });

  test("apply sätter färg, wrappar och öppnar/sparar", () => {
    const look = defaultLook();
    expect(applyClothesHit(look, "hat", { type: "open" }).command).toBe("open");
    expect(applyClothesHit(look, "hat", { type: "save" }).command).toBe("save");
    expect(applyClothesHit(look, "hat", { type: "close" }).command).toBe("close");

    const cycled = applyClothesHit({ ...look, shirt: 0 }, "shirt", {
      type: "cycle",
      slot: "shirt",
      delta: -1,
    });
    expect(cycled.look.shirt).toBe(7);
    expect(cycled.cursor).toBe("shirt");

    const set = applyClothesHit(look, "hat", { type: "set", slot: "pants", index: 4 });
    expect(set.look.pants).toBe(4);
    expect(set.cursor).toBe("pants");
    expect(set.command).toBe("stay");
  });

  test("pekare skalar CSS-zoom till 512×288", () => {
    expect(pointerToHud(50, 20, { left: 10, top: 10, width: 1024, height: 576 })).toEqual({
      x: 20,
      y: 5,
    });
  });
});

test("köpta hattar kan väljas med pil och klick, oägda hoppas över", () => {
  const look = { ...defaultLook(), hat: HAT_NONE };
  const cycle = { type: "cycle", slot: "hat", delta: 1 } as const;
  expect(applyClothesHit(look, "hat", cycle).look.hat).toBe(0);
  const hats = ["hat-sun"];
  const sun = applyClothesHit(look, "hat", cycle, hats).look;
  expect(slotValueLabel("hat", sun.hat)).toBe("SOLHATT");
  expect(resolveClothes(sun).hatOn).toBe(true);
  expect(lookFromProfile({ ...sun, owned: [] }).hat).toBe(defaultLook().hat);
  expect(lookFromProfile({ ...sun, owned: hats }).hat).toBe(sun.hat);
  const swatch = clothesLayout(hats).swatches.at(-1)!;
  const hit = hitClothes(swatch.rect.x, swatch.rect.y, true, "hat", hats)!;
  expect(applyClothesHit(look, "hat", hit, hats).look.hat).toBe(sun.hat);
  expect(applyClothesHit(look, "hat", hit).look.hat).toBe(HAT_NONE);
});
