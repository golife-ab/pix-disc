export const THROW_HUD_PANEL = {
  x: 140,
  y: 4,
  w: 368,
  rowH: 14,
  padY: 8,
  rowHitH: 12,
} as const;

export type ThrowHudAction =
  | "aimLeft"
  | "aimRight"
  | "hyzerUp"
  | "hyzerDown"
  | "noseUp"
  | "noseDown"
  | "heightUp"
  | "heightDown"
  | "space";

export type ThrowHudMode = "aim" | "power";

export type ThrowHudKind = "aim" | "hyzer" | "nose" | "height" | "power";

export type ThrowHudFillKind = "heading" | "bipolar" | "meter";

export type ThrowHudRow = {
  kind: ThrowHudKind;
  title: string;
  shortcut: string;
  valueLabel: string;
  /** heading/meter: 0…1. bipolar: −1…1. */
  fill: number;
  fillKind: ThrowHudFillKind;
  active: boolean;
};

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function wrapDegrees(aimDegrees: number): number {
  return ((Math.round(aimDegrees) % 360) + 360) % 360;
}

export function hyzerValueLabel(hyzer: number): string {
  if (hyzer > 0.12) return "HYZER";
  if (hyzer < -0.12) return "ANHYZER";
  return "PLATT";
}

export function noseValueLabel(nose: number): string {
  if (nose > 0.12) return "UPP";
  if (nose < -0.12) return "NER";
  return "PLATT";
}

export function aimValueLabel(aimDegrees: number): string {
  const deg = wrapDegrees(aimDegrees);
  if (deg >= 100) return String(deg);
  if (deg >= 10) return `0${String(deg)}`;
  return `00${String(deg)}`;
}

export function throwHudRows(input: {
  mode: ThrowHudMode;
  aimDegrees: number;
  hyzer: number;
  nose: number;
  height?: number;
  power: number;
  hint?: string;
}): ThrowHudRow[] {
  const height = clamp(input.height ?? 0, -1, 1);
  const aiming = input.mode === "aim";
  const power = clamp(Math.round(input.power), 0, 100);
  return [
    {
      kind: "aim",
      title: "SIKTE",
      shortcut: "VÄNSTER HÖGER",
      valueLabel: aimValueLabel(input.aimDegrees),
      fill: wrapDegrees(input.aimDegrees) / 360,
      fillKind: "heading",
      active: aiming,
    },
    {
      kind: "hyzer",
      title: "HYZER",
      shortcut: "UPP NER",
      valueLabel: hyzerValueLabel(input.hyzer),
      fill: clamp(input.hyzer, -1, 1),
      fillKind: "bipolar",
      active: aiming,
    },
    {
      kind: "nose",
      title: "NÄSA",
      shortcut: "W S",
      valueLabel: noseValueLabel(input.nose),
      fill: clamp(input.nose, -1, 1),
      fillKind: "bipolar",
      active: aiming,
    },
    {
      kind: "height",
      title: "HÖJD",
      shortcut: "D LÄGRE   E HÖGRE",
      valueLabel: height === 0 ? "NORMAL" : (height < 0 ? "LÅG " : "HÖG ") + Math.round(Math.abs(height) * 100),
      fill: height,
      fillKind: "bipolar",
      active: aiming,
    },
    {
      kind: "power",
      title: "HÅRDHET",
      shortcut: input.hint ? "SPACE  " + input.hint : "SPACE",
      valueLabel: aiming ? "--" : String(power),
      fill: aiming ? 0 : power / 100,
      fillKind: "meter",
      active: !aiming,
    },
  ];
}

export function hitThrowHud(px: number, py: number, rows: readonly ThrowHudRow[]): ThrowHudAction | null {
  const panel = THROW_HUD_PANEL;
  if (px < panel.x || px >= panel.x + panel.w) return null;
  for (let i = 0; i < rows.length; i += 1) {
    const y = panel.y + panel.padY + i * panel.rowH;
    if (py < y || py >= y + panel.rowHitH) continue;
    const row = rows[i]!;
    const left = px < panel.x + panel.w / 2;
    switch (row.kind) {
      case "aim":
        return left ? "aimLeft" : "aimRight";
      case "hyzer":
        return left ? "hyzerDown" : "hyzerUp";
      case "nose":
        return left ? "noseDown" : "noseUp";
      case "height":
        return left ? "heightDown" : "heightUp";
      case "power":
        return "space";
      default: {
        const _exhaustive: never = row.kind;
        throw new Error(`Okänd rad: ${_exhaustive}`);
      }
    }
  }
  return null;
}
