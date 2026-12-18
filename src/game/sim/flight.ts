import type { DiscStats } from "@/content/discs";
import { overlapsBasket } from "@/game/sim/basket";
import {
  findTreeHit,
  flightCanopyTrees,
  lieOutsideTree,
  pushOutOfTrees,
  type TreeCircle,
} from "@/game/sim/trees";
import { cos1024, sin1024 } from "@/game/sim/trig";
import { windFpDelta } from "@/game/sim/wind";

export type ThrowInput = {
  x: number;
  y: number;
  aimDegrees: number;
  /** −1…1. Positivt är hyzer, negativt är anhyzer. */
  hyzer: number;
  /**
   * Nosvinkel −1…1. Positivt är näsa upp (högre, kortare).
   * Negativt är näsa ner (lägre). Saknas räknas som 0, så äldre kast utan fältet
   * (t.ex. online) fortfarande går att simulera.
   */
  nose?: number;
  power: number;
  disc: DiscStats;
  wind: { x: number; y: number };
  field?: ThrowField;
};

/** Hinder i planet, allt i centimeter. Valsfritt: utan field är flykten ren. */
export type ThrowField = {
  trees?: ReadonlyArray<{ x: number; y: number; r: number }>;
  obLineX?: number;
  /** Vattenytor som rektanglar (vänster, topp, bredd, höjd). */
  water?: ReadonlyArray<{ x: number; y: number; w: number; h: number }>;
  basket?: { x: number; y: number; r: number; maxZ: number };
};

export type FlightSample = {
  x: number;
  y: number;
  z: number;
};

export type FlightOutcome = "ground" | "tree" | "basket" | "ob" | "water";

export type Flight = {
  samples: FlightSample[];
  landing: { x: number; y: number };
  outcome: FlightOutcome;
  /** Första punkten efter OB-linjen vid in→ut-passage (eller start om kastet aldrig var inne). */
  obCrossing?: { x: number; y: number };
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

/**
 * RHBH bend (aim 0 = +x, +y = höger).
 * `spinMilli` decays faster than planar speed so turn→fade reads as an S-curve:
 * - Negative turn → high-spin right
 * - Positive fade → low-spin left
 * - Hyzer (+): less turn, more fade / left lean
 * - Anhyzer (−): more turn, less fade / right lean (fade floor keeps S possible)
 */
function rhbhBendMilli(
  disc: DiscStats,
  hyzerMilli: number,
  spinMilli: number,
): number {
  const turnScale = clamp(1000 - Math.trunc((hyzerMilli * 700) / 1000), 200, 1800);
  const fadeScale = clamp(1000 + Math.trunc((hyzerMilli * 700) / 1000), 450, 1800);
  const spin = clamp(spinMilli, 0, 1000);
  const spent = 1000 - spin;

  const turnRight = Math.max(0, -disc.turn);
  const turnLeft = Math.max(0, disc.turn);

  let bend = 0;
  bend += Math.trunc((turnRight * 36 * spin * turnScale) / (1000 * 1000));
  bend -= Math.trunc((turnLeft * 36 * spin * turnScale) / (1000 * 1000));
  bend -= Math.trunc((disc.fade * 32 * spent * fadeScale) / (1000 * 1000));

  // Release angle lean — spin-weighted so anhyzer still allows late fade (S-curve).
  if (hyzerMilli > 0) {
    bend -= Math.trunc((hyzerMilli * 32 * spent) / 100_000);
  } else if (hyzerMilli < 0) {
    bend += Math.trunc((-hyzerMilli * 32 * spin) / 100_000);
  }
  return bend;
}

export function simulateThrow(input: ThrowInput): Flight {
  const power = clamp(Math.round(input.power), 0, 100);
  const hyzerMilli = clamp(Math.round(input.hyzer * 1000), -1000, 1000);
  const noseMilli = clamp(Math.round((input.nose ?? 0) * 1000), -1000, 1000);
  const launch = Math.max(1, Math.round((input.disc.speed * 9 + input.disc.glide * 2) * power / 100) * FP);

  let x = input.x * FP;
  let y = input.y * FP;
  let z = Math.max(80, 320 + Math.trunc((noseMilli * 160) / 1000)) * FP;
  let vz = 900 + Math.trunc((noseMilli * 480) / 1000);
  let heading = mod(Math.round(input.aimDegrees), 360) * 256;
  let speed = launch;
  // Spin decays faster than drag so fade arrives mid-flight (readable RHBH S-curve).
  // Faster discs keep spin a touch longer (more high-speed turn before fade).
  let spinMilli = 1000 + clamp(input.disc.speed - 2, 0, 8) * 8;
  spinMilli = clamp(spinMilli, 1000, 1100);
  const windDelta = windFpDelta(input.wind);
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
    const late = launch - speed;
    heading += rhbhBendMilli(input.disc, hyzerMilli, spinMilli);
    // Hyzer holds spin longer (more fade authority); anhyzer dumps spin into turn.
    const spinDrag = hyzerMilli >= 0 ? 980 - Math.trunc((hyzerMilli * 4) / 1000) : 974;
    spinMilli = Math.max(0, Math.trunc((spinMilli * spinDrag) / 1000));

    const deg = mod(Math.trunc(heading / 256), 360);
    x += Math.trunc((speed * cos1024(deg)) / 1024) + windDelta.x;
    y += Math.trunc((speed * sin1024(deg)) / 1024) + windDelta.y;
    const drag = 996 - Math.trunc((Math.max(0, noseMilli) * 8) / 1000);
    speed = Math.trunc((speed * drag) / 1000);

    const glideLift = Math.trunc((input.disc.glide * 40 * speed) / launch);
    const noseGlideCut = Math.trunc((glideLift * Math.max(0, -noseMilli)) / 1000);
    const stall = Math.trunc((Math.max(0, noseMilli) * 28 * late) / (launch * 1000));
    vz -= 70 - Math.min(55, glideLift - noseGlideCut) + stall;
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

  return resolveField(input.field, samples);
}

/**
 * Läser flighten bakifrån och avgör vad som hände: korg med låg höjd,
 * träd i planet eller OB utöver linjen. Truncering sker vid träff så att
 * discen varken flyger igenom korgen eller vidare förbi trädet.
 */
function resolveField(field: ThrowField | undefined, samples: FlightSample[]): Flight {
  let obCrossing: { x: number; y: number } | undefined;
  if (field?.obLineX !== undefined) {
    obCrossing = findObCrossing(samples, field.obLineX);
  }

  let outcome: FlightOutcome = obCrossing ? "ob" : "ground";
  let kept = samples;

  if (field?.basket) {
    for (let i = 0; i < samples.length; i += 1) {
      const sample = samples[i];
      if (!sample) continue;
      if (
        sample.z <= field.basket.maxZ &&
        overlapsBasket(sample, field.basket, field.basket.r)
      ) {
        kept = samples.slice(0, i + 1);
        outcome = "basket";
        break;
      }
    }
  }

  let treeLanding: { x: number; y: number } | undefined;
  if (outcome !== "basket" && field?.trees) {
    const canopies = flightCanopyTrees(field.trees);
    const hit = findTreeHit(kept, canopies);
    if (hit) {
      const prev = kept[Math.max(0, hit.sampleIndex - 1)] ?? kept[0]!;
      const curr = kept[hit.sampleIndex] ?? prev;
      const hitZ = Math.max(
        0,
        Math.round(prev.z + (curr.z - prev.z) * hit.t),
      );
      const contact: FlightSample = {
        x: hit.point.x,
        y: hit.point.y,
        z: hitZ,
      };
      // Bounce-stop: short outward settle so the path reads as a hit, not a clip.
      const lie = treeBounceLie(hit.point, hit.tree, canopies);
      const bounce: FlightSample = { x: lie.x, y: lie.y, z: 0 };
      kept = [...kept.slice(0, hit.sampleIndex), contact, bounce];
      outcome = "tree";
      treeLanding = lie;
    }
  }

  if (outcome !== "basket" && outcome !== "tree" && field?.water) {
    for (let i = 0; i < kept.length; i += 1) {
      const sample = kept[i];
      if (!sample || sample.z > 0) continue;
      if (insideWater(sample, field.water)) {
        kept = kept.slice(0, i + 1);
        outcome = "water";
        break;
      }
    }
  }

  if (outcome === "ob" && field?.water && insideWater(kept.at(-1) ?? { x: 0, y: 0 }, field.water)) {
    outcome = "water";
  }

  const landing = kept.at(-1) ?? { x: 0, y: 0, z: 0 };
  const flight: Flight = {
    samples: kept,
    landing: treeLanding ?? { x: landing.x, y: landing.y },
    outcome,
  };
  if (obCrossing && outcome === "ob") flight.obCrossing = obCrossing;
  return flight;
}

function treeBounceLie(
  hit: { x: number; y: number },
  tree: TreeCircle,
  canopies: ReadonlyArray<TreeCircle>,
): { x: number; y: number } {
  const bounced = lieOutsideTree(hit, tree, 18);
  const freed = pushOutOfTrees(bounced, canopies.map((c) => ({ ...c, r: c.r + 1 })));
  return { x: Math.round(freed.x), y: Math.round(freed.y) };
}

/**
 * OB kräver passage in→ut, eller att kastet startar och stannar på OB-sidan.
 * Kast från markeringen (redan förbi linjen) som går in räknas inte som nytt OB.
 */
function findObCrossing(
  samples: ReadonlyArray<FlightSample>,
  obLineX: number,
): { x: number; y: number } | undefined {
  let seenInBounds = false;
  for (const sample of samples) {
    if (sample.x <= obLineX) {
      seenInBounds = true;
      continue;
    }
    if (seenInBounds) {
      return { x: sample.x, y: sample.y };
    }
  }
  const start = samples[0];
  if (start && start.x > obLineX && !seenInBounds) {
    return { x: start.x, y: start.y };
  }
  return undefined;
}

function insideWater(
  point: { x: number; y: number },
  water: ReadonlyArray<{ x: number; y: number; w: number; h: number }>,
): boolean {
  for (const pond of water) {
    if (
      point.x >= pond.x &&
      point.x < pond.x + pond.w &&
      point.y >= pond.y &&
      point.y < pond.y + pond.h
    ) {
      return true;
    }
  }
  return false;
}
