import { cos1024, sin1024 } from "@/game/sim/trig";
import type { BagDisc } from "@/content/discs";

export const DISC_SIZE = 8;

export type DiscTilt = "flat" | "hyzer" | "anhyzer";

export type DiscView = {
  headingDeg: number;
  tilt: DiscTilt;
  spin: 0 | 1;
};

export const REST_DISC_VIEW: DiscView = {
  headingDeg: 0,
  tilt: "flat",
  spin: 0,
};

const SPIN_TICKS = 4;
const TILT_DEADZONE = 0.12;

/** Kanonisk disc pekar +x (sikt 0). `s` är stämpeln mot nosen. `d` är låg kant. */
const DISC_FLAT_0 = sheet([
  "..oooo..",
  ".orrrro.",
  "oorrsrro",
  "oorrsoss",
  "oorrsrro",
  "oorrorro",
  ".orrrro.",
  "..oooo..",
]);

const DISC_FLAT_1 = sheet([
  "..oooo..",
  ".orrrro.",
  "oorrorro",
  "oorrsrro",
  "oorrsoss",
  "oorrsrro",
  ".orrrro.",
  "..oooo..",
]);

const DISC_HYZER_0 = sheet([
  "........",
  "..oooo..",
  ".odrsoss",
  "oodrsoss",
  "oorrsrro",
  ".oooooo.",
  "........",
  "........",
]);

const DISC_HYZER_1 = sheet([
  "........",
  "..oooo..",
  ".odrrsso",
  "oodrsoss",
  "oorrsoso",
  ".oooooo.",
  "........",
  "........",
]);

const DISC_ANHYZER_0 = sheet([
  "........",
  "........",
  ".oooooo.",
  "oorrsrro",
  "oodrsoss",
  ".odrsoss",
  "..oooo..",
  "........",
]);

const DISC_ANHYZER_1 = sheet([
  "........",
  "........",
  ".oooooo.",
  "oorrsoso",
  "oodrsoss",
  ".odrrsso",
  "..oooo..",
  "........",
]);

function sheet(rows: string[]): string[] {
  if (rows.length !== DISC_SIZE) {
    throw new Error(`Discspriten ska vara ${String(DISC_SIZE)} rader.`);
  }
  for (const row of rows) {
    if (row.length !== DISC_SIZE) {
      throw new Error(`Discspriten ska vara ${String(DISC_SIZE)} px bred: "${row}"`);
    }
  }
  return rows;
}

function mod(value: number, span: number): number {
  const remainder = value % span;
  return remainder < 0 ? remainder + span : remainder;
}

function canonicalRows(tilt: DiscTilt, spin: 0 | 1): string[] {
  switch (tilt) {
    case "flat":
      return spin === 0 ? DISC_FLAT_0 : DISC_FLAT_1;
    case "hyzer":
      return spin === 0 ? DISC_HYZER_0 : DISC_HYZER_1;
    case "anhyzer":
      return spin === 0 ? DISC_ANHYZER_0 : DISC_ANHYZER_1;
    default: {
      const _exhaustive: never = tilt;
      throw new Error(`Okänd lutning: ${_exhaustive}`);
    }
  }
}

/**
 * Närmaste 45°-steg, 0 = öster (+x). Phaser-rotation skippas; pixlarna bakas.
 */
export function snapHeadingDeg(headingDeg: number): number {
  return mod(Math.round(mod(headingDeg, 360) / 45) * 45, 360);
}

/** 0 = +x, 90 = +y (nedåt på skärmen), samma som kastsim. */
export function headingFromDelta(dx: number, dy: number): number {
  if (dx === 0 && dy === 0) return 0;
  return mod(Math.round((Math.atan2(dy, dx) * 180) / Math.PI), 360);
}

export function headingFromSamples(
  samples: ReadonlyArray<{ x: number; y: number }>,
  index: number,
  fallbackDeg: number,
): number {
  const cur = samples[index];
  const next = samples[index + 1];
  const prev = samples[index - 1];
  if (cur && next && (next.x !== cur.x || next.y !== cur.y)) {
    return headingFromDelta(next.x - cur.x, next.y - cur.y);
  }
  if (cur && prev && (cur.x !== prev.x || cur.y !== prev.y)) {
    return headingFromDelta(cur.x - prev.x, cur.y - prev.y);
  }
  return fallbackDeg;
}

/**
 * Negativt = böj åt vänster (hyzer/fade), positivt = åt höger (anhyzer/turn).
 */
export function bendSignFromSamples(
  samples: ReadonlyArray<{ x: number; y: number }>,
  index: number,
): number {
  if (index < 1 || index + 1 >= samples.length) return 0;
  const a = samples[index - 1];
  const b = samples[index];
  const c = samples[index + 1];
  if (!a || !b || !c) return 0;
  const h0 = headingFromDelta(b.x - a.x, b.y - a.y);
  const h1 = headingFromDelta(c.x - b.x, c.y - b.y);
  const delta = mod(h1 - h0 + 180, 360) - 180;
  if (delta < -2) return -1;
  if (delta > 2) return 1;
  return 0;
}

export function discTiltFrom(hyzer: number, bendSign = 0): DiscTilt {
  if (hyzer > TILT_DEADZONE) return "hyzer";
  if (hyzer < -TILT_DEADZONE) return "anhyzer";
  if (bendSign < 0) return "hyzer";
  if (bendSign > 0) return "anhyzer";
  return "flat";
}

export function discFlightPose(input: {
  headingDeg: number;
  hyzer: number;
  bendSign?: number;
  tick?: number;
}): DiscView {
  const tick = Math.max(0, Math.trunc(input.tick ?? 0));
  return {
    headingDeg: snapHeadingDeg(input.headingDeg),
    tilt: discTiltFrom(input.hyzer, input.bendSign ?? 0),
    spin: Math.floor(tick / SPIN_TICKS) % 2 === 0 ? 0 : 1,
  };
}

/**
 * Medurs runt centrum, Y nedåt — samma som Phaser och sikt 0→90.
 */
function rotateRowsCw(rows: string[], deg: number): string[] {
  const turned = snapHeadingDeg(deg);
  if (turned === 0) return rows;
  const n = rows.length;
  const cx = (n - 1) / 2;
  const cy = (n - 1) / 2;
  const cos = cos1024(turned);
  const sin = sin1024(turned);
  const out: string[][] = Array.from({ length: n }, () => Array.from({ length: n }, () => "."));
  for (let y = 0; y < n; y += 1) {
    for (let x = 0; x < n; x += 1) {
      const dx = x - cx;
      const dy = y - cy;
      const sx = Math.round(cx + (dx * cos + dy * sin) / 1024);
      const sy = Math.round(cy + (-dx * sin + dy * cos) / 1024);
      if (sx < 0 || sy < 0 || sx >= n || sy >= n) continue;
      const ch = rows[sy]?.[sx] ?? ".";
      out[y]![x] = ch;
    }
  }
  return out.map((row) => row.join(""));
}

export type DiscMoldId = BagDisc["id"];

export type DiscPalette = {
  o: string;
  r: string;
  d: string;
  s: string;
};

/** Matches bag mini-disc fills: cream putter, gold mid, rust fairway. */
export const DISC_PALETTES: Record<DiscMoldId, DiscPalette> = {
  putter: {
    o: "#c8c4b4",
    r: "#f4f1e4",
    d: "#9a9688",
    s: "#243878",
  },
  mid: {
    o: "#a07010",
    r: "#d49a18",
    d: "#8b5a10",
    s: "#fff8ec",
  },
  fairway: {
    o: "#f4f1e4",
    r: "#d64545",
    d: "#8b2a2a",
    s: "#ffe08a",
  },
  approach: { o: "#ccf6df", r: "#41be98", d: "#14595e", s: "#fff8ec" },
  "turn-mid": { o: "#ffccd7", r: "#f16aaa", d: "#8d2b63", s: "#fff8ec" },
  driver: { o: "#c5eaff", r: "#3d9ff4", d: "#243878", s: "#fff8ec" },
  "curve-driver": { o: "#ebdcff", r: "#ab74ed", d: "#50338a", s: "#ffe08a" },
};

/** Default = fairway (starter slot 2). Prefer discColorsFor(mold). */
export const DISC_COLORS: DiscPalette = DISC_PALETTES.fairway;

export function discColorsFor(mold: DiscMoldId = "fairway"): DiscPalette {
  return DISC_PALETTES[mold];
}

/**
 * Putter stamp sits nearer the center; fairway/mid keep the nose-forward mark.
 * Applied in canonical (+x) space before heading rotation.
 */
function stampMoldRows(rows: string[], mold: DiscMoldId): string[] {
  if (mold !== "putter") return rows;
  return rows.map((row) => {
    const cells = row.split("");
    for (let x = 0; x < cells.length; x += 1) {
      if (cells[x] !== "s") continue;
      // Slide nose stamp one px toward center so putters read as a center plate.
      if (x > 0 && cells[x - 1] === "r") {
        cells[x] = "r";
        cells[x - 1] = "s";
      }
    }
    return cells.join("");
  });
}

export function discRows(view: DiscView = REST_DISC_VIEW, mold: DiscMoldId = "fairway"): string[] {
  const source = stampMoldRows(canonicalRows(view.tilt, view.spin), mold);
  return rotateRowsCw(source, view.headingDeg);
}

export type RotatableSprite = {
  setRotation: (value: number) => unknown;
};

/** First paint happens before Phaser Image nodes exist. */
export function resetDiscSpriteRotation(
  disc: RotatableSprite | null | undefined,
  held: RotatableSprite | null | undefined,
): void {
  disc?.setRotation(0);
  held?.setRotation(0);
};
