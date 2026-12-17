import type { DiscStats } from "@/content/discs";
import { cos1024, sin1024 } from "@/game/sim/trig";

export type ThrowInput = {
  x: number;
  y: number;
  aimDegrees: number;
  hyzer: number;
  power: number;
  disc: DiscStats;
  wind: { x: number; y: number };
};

export type FlightSample = {
  x: number;
  y: number;
  z: number;
};

export type Flight = {
  samples: FlightSample[];
  landing: { x: number; y: number };
};

const FP = 256;
const MAX_TICKS = 360;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function mod(value: number, span: number): number {
  const remainder = value % span;
  return remainder < 0 ? remainder + span : remainder;
}

export function simulateThrow(input: ThrowInput): Flight {
  const power = clamp(Math.round(input.power), 0, 100);
  const hyzerMilli = clamp(Math.round(input.hyzer * 1000), -1000, 1000);
  const launch = Math.max(1, Math.round((input.disc.speed * 9 + input.disc.glide * 2) * power / 100) * FP);

  let x = input.x * FP;
  let y = input.y * FP;
  let z = 320 * FP;
  let vz = 900;
  let heading = mod(Math.round(input.aimDegrees), 360) * 256;
  let speed = launch;
  const samples: FlightSample[] = [];

  const push = () => {
    samples.push({
      x: Math.trunc(x / FP),
      y: Math.trunc(y / FP),
      z: Math.max(0, Math.trunc(z / FP)),
    });
  };

  push();

  for (let tick = 0; tick < MAX_TICKS; tick += 1) {
    const early = speed;
    const late = launch - speed;
    let bend = 0;
    bend += Math.trunc((-input.disc.turn * 18 * early) / launch);
    bend -= Math.trunc((input.disc.fade * 14 * late) / launch);
    if (hyzerMilli > 0) {
      bend -= Math.trunc((hyzerMilli * 220 * late) / (launch * 1000));
    } else if (hyzerMilli < 0) {
      bend += Math.trunc((-hyzerMilli * 300 * early) / (launch * 1000));
    }
    heading += bend;

    const deg = mod(Math.trunc(heading / 256), 360);
    x += Math.trunc((speed * cos1024(deg)) / 1024);
    y += Math.trunc((speed * sin1024(deg)) / 1024);
    speed = Math.trunc((speed * 996) / 1000);

    const glideLift = Math.trunc((input.disc.glide * 40 * speed) / launch);
    vz -= 70 - Math.min(55, glideLift);
    z += vz;

    if (z <= 0) {
      z = 0;
      push();
      break;
    }
    push();
  }

  if ((samples.at(-1)?.z ?? 0) !== 0) {
    z = 0;
    push();
  }

  const landing = samples.at(-1) ?? { x: input.x, y: input.y, z: 0 };
  return {
    samples,
    landing: { x: landing.x, y: landing.y },
  };
}
