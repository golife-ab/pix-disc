import { expect, test } from "vitest";
import { INITIAL, release, upgrade } from "../sim/skills";
import { skillHit, skillValue } from "./skillHud";

test("lobby och bana använder samma förhandsvisade kastvärden", () => {
  const p = { ...INITIAL, xp: 25 };
  expect(skillValue(p, "distance")).toBe("72%");
  const next = upgrade(p, "distance");
  expect(skillValue(next, "distance")).toBe(release(next, false, 0, 100, 0, 0).power + "%");
  expect(skillValue(upgrade(p, "accuracy"), "accuracy")).toBe("5 GR");
  expect(skillValue(upgrade(p, "control"), "control")).toBe("8 STEG");
});

test("träffytor följer panelens rader och stängknapp", () => {
  expect(skillHit(410, 15, false, true)).toBe("toggle");
  expect(skillHit(410, 45, false)).toBe("toggle");
  expect(skillHit(410, 45, true)).toBeUndefined();
  expect(skillHit(410, 121, true)).toBe("distance");
  expect(skillHit(410, 154, true)).toBe("accuracy");
  expect(skillHit(410, 185, true)).toBe("control");
  expect(skillHit(410, 231, true)).toBe("toggle");
});
