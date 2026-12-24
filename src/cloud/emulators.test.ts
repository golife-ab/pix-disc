import { expect, test } from "vitest";
import { emulatorProjectId, emulatorsEnabled } from "@/cloud/emulators";

test("emulators are off unless the flag is 1 or true", () => {
  expect(emulatorsEnabled({})).toBe(false);
  expect(emulatorsEnabled({ NEXT_PUBLIC_FIREBASE_USE_EMULATORS: "0" })).toBe(false);
  expect(emulatorsEnabled({ NEXT_PUBLIC_FIREBASE_USE_EMULATORS: "1" })).toBe(true);
  expect(emulatorsEnabled({ NEXT_PUBLIC_FIREBASE_USE_EMULATORS: " TRUE " })).toBe(true);
});

test("emulator project id gets the demo- prefix once", () => {
  expect(emulatorProjectId("pixdisc-golife")).toBe("demo-pixdisc-golife");
  expect(emulatorProjectId("demo-pixdisc-golife")).toBe("demo-pixdisc-golife");
});

test("emulators stay off on Vercel Production", () => {
  expect(
    emulatorsEnabled({
      NEXT_PUBLIC_FIREBASE_USE_EMULATORS: "1",
      NEXT_PUBLIC_VERCEL_ENV: "production",
    }),
  ).toBe(false);
});
