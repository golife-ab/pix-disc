import type { ConsoleMessage } from "@playwright/test";

/** Console / page errors that must not fail smoke e2e (esp. on CI without auth). */
export function isBenignErrorText(text: string): boolean {
  if (text.includes("Download the React DevTools")) return true;
  if (text.includes("[HMR]")) return true;
  if (text.includes("[Fast Refresh]")) return true;
  if (text.includes("webpack-hmr")) return true;
  // Background Firestore/RTDB noise (anonymous / missing rules) — expected in CI smoke.
  if (text.includes("FirebaseError") || text.includes("@firebase/")) return true;
  if (text.includes("Missing or insufficient permissions")) return true;
  return false;
}

export function isBenignConsole(msg: ConsoleMessage): boolean {
  if (msg.type() === "warning") return true;
  return isBenignErrorText(msg.text());
}
