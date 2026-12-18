import { expect, test } from "vitest";
import { INITIAL, earnedPoints, holeXp, readProgress, release, remaining, saveProgress, upgrade } from "./skills";
import { FAIRWAY } from "@/content/discs";
import { simulateThrow } from "./flight";

test("första korgträffen låser upp ett val, poängen kan inte spenderas igen", () => {
  const p = { ...INITIAL, xp: holeXp(3, 3, true) };
  expect(remaining(p)).toBe(1);
  const better = upgrade(p, "control");
  expect(better.control).toBe(1);
  expect(upgrade(better, "distance")).toEqual(better);
  expect(holeXp(3, 2, true)).toBeGreaterThan(p.xp);
  expect(holeXp(3, 7, false)).toBeLessThan(p.xp);
  expect(earnedPoints(100000)).toBe(12);
});

test("träning förlänger drivern och förfinar vinklarna utan att förkorta putten", () => {
  const pro = { xp: 3600, distance: 4, accuracy: 4, control: 4 };
  const full = release(pro, false, 8, 100, 0.14, 0.17);
  expect(full).toEqual({ height: 0, aimDegrees: 8, power: 100, hyzer: 0.14, nose: 0.17 });
  expect(release(INITIAL, false, 8, 100, 0.14, 0.17)).toEqual({ height: 0, aimDegrees: 6, power: 72, hyzer: 0.25, nose: 0.25 });
  const drive = (p: typeof pro) => simulateThrow({
    ...release(p, false, 0, 100, 0, 0), x: 0, y: 0, wind: { x: 0, y: 0 }, disc: FAIRWAY,
  }).landing.x;
  expect(drive(pro)).toBeGreaterThan(drive(INITIAL));
  expect(release(INITIAL, true, 0, 58, 0, 0).power).toBe(58);
  expect(upgrade(pro, "accuracy")).toEqual(pro);
});

test("XP är separat per profil och ogiltig fördelning avvisas", () => {
  const data = new Map<string, string>();
  const store = { getItem: (key: string) => data.get(key) ?? null, setItem: (key: string, value: string) => data.set(key, value) };
  const p = { ...INITIAL, xp: 25, distance: 1 };
  saveProgress(store, "a", p);
  expect(readProgress(store, "a")).toEqual(p);
  expect(readProgress(store, "b")).toEqual(INITIAL);
  saveProgress(store, "b", { ...p, control: 2 });
  expect(readProgress(store, "b")).toEqual(INITIAL);
});
