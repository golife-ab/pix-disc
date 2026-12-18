import type { DiscStats } from "@/content/discs";
import { overlapsBasket } from "@/game/sim/basket";
import {
  findTreeHit,
  flightTreeVolumes,
  lieOutsideTree,
  pushOutOfTrees,
  segmentCircleEntry,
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
  /** Launch elevation, from low (-1) to high (+1), independent of nose angle. */
  height?: number;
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
  putt?: boolean;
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

/** Cirkel ett och två. Snabbare discar kan fortfarande kastas över hinder. */
export function isPutt(input: Pick<ThrowInput, "disc" | "field" | "x" | "y">): boolean {
  const basket = input.field?.basket;
  return !!basket && input.disc.speed <= 3 && overlapsBasket(input, basket, 2000);
}

// Plan längd i cm vid kedjehöjd i stiltje. Samma kurva styr HUD och simulering.
function puttRange(power: number): number {
  return Math.round(power * (7 + 0.18 * power));
}

export function puttPower(distanceCm: number): number {
  for (let p = 1; p < 100; p++) {
    if (distanceCm <= (puttRange(p) + puttRange(p + 1)) / 2) return p;
  }
  return 100;
}

function simulatePutt(input: ThrowInput, power: number, hyzerMilli: number, noseMilli: number): Flight {
  const range = puttRange(power);
  const heading = mod(Math.round(input.aimDegrees), 360);
  const cos = cos1024(heading);
  const sin = sin1024(heading);
  const wind = windFpDelta(input.wind);
  const ticks = 25 + Math.round(0.66 * power);
  const arc = 10 + Math.round(power * (0.6 + 0.4 * clamp(input.height ?? 0, -1, 1)));
  const samples: FlightSample[] = [];
  for (let tick = 0; tick <= MAX_TICKS; tick++) {
    const t = tick / ticks;
    // Släpp från brösthöjd. Banan fortsätter nedåt efter kedjehöjd vid t=1.
    const z = Math.max(0, Math.round(112 + 4 * arc * t * (1 - t) - 10 * t + noseMilli * 0.07 * t));
    const forward = range * t;
    const side = -forward * t * hyzerMilli / 10000;
    const drift = tick * tick / (4 * ticks * FP);
    const x = input.x + Math.round((forward * cos - side * sin) / 1024 + drift * wind.x);
    const y = input.y + Math.round((forward * sin + side * cos) / 1024 + drift * wind.y);
    samples.push({ x, y, z });
    if (z === 0) break;
  }
  return { ...resolveField(input.field, samples), putt: true };
}

export function simulateThrow(input: ThrowInput): Flight {
  const power = clamp(Math.round(input.power), 0, 100);
  const hyzerMilli = clamp(Math.round(input.hyzer * 1000), -1000, 1000);
  const noseMilli = clamp(Math.round((input.nose ?? 0) * 1000), -1000, 1000);
  if (isPutt(input)) return simulatePutt(input, power, hyzerMilli, noseMilli);
  const launch = Math.max(1, Math.round((input.disc.speed * 9 + input.disc.glide * 2) * power / 100) * FP);

  let x = input.x * FP;
  let y = input.y * FP;
  // Release from shoulder height. Steeper launches exchange forward speed for lift.
  const height = clamp(input.height ?? 0, -1, 1);
  let z = 135 * FP;
  let vz = 1160 + Math.round(height * 960) + Math.trunc(noseMilli * 0.48);
  let heading = mod(Math.round(input.aimDegrees), 360) * 256;
  let speed = Math.round(launch * (1 - 0.16 * height * height * Math.max(0, height)));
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
    const drag = 996 - Math.round(4 * Math.max(0, height)) - Math.trunc((Math.max(0, noseMilli) * 8) / 1000);
    speed = Math.trunc((speed * drag) / 1000);

    const glideLift = Math.trunc((input.disc.glide * 40 * speed) / launch);
    const noseGlideCut = Math.trunc((glideLift * Math.max(0, -noseMilli)) / 1000);
    const stall = Math.trunc((Math.max(0, noseMilli) * 28 * late) / (launch * 1000));
    vz -= 70 - Math.min(55, glideLift - noseGlideCut) + stall;
    z += vz;

    if (z <= 0) {
      z = 0;
      push();
      // A shallow strike retains forward momentum. Wet ground ends the flight
      // at first contact, before a skip can carry the disc out of the pond.
      if (!insideWater(samples.at(-1)!, input.field?.water ?? [])) {
        skipOnGrass(samples, speed / FP, -vz / FP, hyzerMilli / 1000);
      }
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

function skipOnGrass(samples: FlightSample[], speed: number, fallSpeed: number, hyzer: number) {
  const touch = samples.at(-1)!, prev = samples.at(-2)!;
  const dx = touch.x - prev.x, dy = touch.y - prev.y;
  const distance = Math.hypot(dx, dy);
  if (!distance || speed < 9) return;
  // Glancing impact skips; a steep descent or an edge digging in loses energy.
  const retention = clamp(1 - 2.8 * fallSpeed / speed, 0, 1) * (1 - 0.45 * Math.abs(hyzer));
  const rebound = Math.min(55, speed * 1.8 * retention);
  if (rebound < 3) return;
  const ticks = Math.round(2 * Math.sqrt(2 * rebound / 0.273));
  const carry = speed * retention * 0.52 * ticks;
  for (let tick = 1; tick <= ticks; tick++) {
    const t = tick / ticks;
    const run = carry * t * (1.2 - 0.2 * t);
    samples.push({
      x: touch.x + Math.round(run * dx / distance),
      y: touch.y + Math.round(run * dy / distance),
      z: Math.round(4 * rebound * t * (1 - t)),
    });
  }
}

/** Klipp segmentet till kedjornas höjd före test i planet, även vid hög fart. */
function basketContact(a: FlightSample, b: FlightSample, basket: NonNullable<ThrowField["basket"]>) {
  // En disc som redan ligger intill korgen måste faktiskt släppas mot kedjorna.
  const approach = (basket.x - a.x) * (b.x - a.x) + (basket.y - a.y) * (b.y - a.y);
  if (a.z <= basket.maxZ && approach <= 0) {
    const dropIn = a.x === basket.x && a.y === basket.y && (a.x !== b.x || a.y !== b.y);
    if (!dropIn) return null;
  }
  const minZ = 70;
  if (Math.max(a.z, b.z) < minZ || Math.min(a.z, b.z) > basket.maxZ) return null;
  const dz = b.z - a.z;
  const start = dz === 0 ? 0 : Math.max(0, ((dz > 0 ? minZ : basket.maxZ) - a.z) / dz);
  const end = dz === 0 ? 1 : Math.min(1, ((dz > 0 ? basket.maxZ : minZ) - a.z) / dz);
  const at = (t: number) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
  // Kursens gamla tvåmeterszon är större än kedjorna, även med discens radie.
  const entry = segmentCircleEntry(at(start), at(end), { ...basket, r: Math.min(60, basket.r) });
  if (!entry) return null;
  const t = start + entry.t * (end - start);
  const point = at(t);
  return { t, sample: { x: Math.round(point.x), y: Math.round(point.y), z: Math.round(a.z + dz * t) } };
}

function resolveField(field: ThrowField | undefined, samples: FlightSample[]): Flight {
  let obCrossing: { x: number; y: number } | undefined;
  if (field?.obLineX !== undefined) {
    obCrossing = findObCrossing(samples, field.obLineX);
  }

  let outcome: FlightOutcome = obCrossing ? "ob" : "ground";
  let kept = samples;

  const volumes = flightTreeVolumes(field?.trees ?? []);
  const hit = findTreeHit(samples, volumes);
  if (field?.basket) {
    const basket = field.basket;
    for (let i = 1; i <= (hit?.sampleIndex ?? samples.length - 1); i++) {
      const contact = basketContact(samples[i - 1]!, samples[i]!, basket);
      if (!contact || (hit && i === hit.sampleIndex && contact.t >= hit.t)) continue;
      const { sample } = contact;
      kept = [...samples.slice(0, i), sample];
      // Kedjorna bromsar discen mot mitten, sedan sjunker den ned i korgen.
      for (let tick = 1; tick <= 8; tick++) {
        const remaining = ((8 - tick) / 8) ** 2;
        kept.push({
          x: basket.x + Math.round((sample.x - basket.x) * remaining),
          y: basket.y + Math.round((sample.y - basket.y) * remaining),
          z: Math.round(sample.z + (Math.min(90, sample.z) - sample.z) * tick / 8),
        });
      }
      outcome = "basket";
      break;
    }
  }

  let treeLanding: { x: number; y: number } | undefined;
  if (outcome !== "basket" && hit) {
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
    const lie = treeBounceLie(hit.point, hit.tree, volumes.filter(v => !v.minZ));
    const bounce: FlightSample = { x: lie.x, y: lie.y, z: 0 };
    kept = [...kept.slice(0, hit.sampleIndex), contact, bounce];
    outcome = "tree";
    treeLanding = lie;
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
  trunks: ReadonlyArray<TreeCircle>,
): { x: number; y: number } {
  const bounced = lieOutsideTree(hit, tree, 18);
  const freed = pushOutOfTrees(bounced, trunks.map((c) => ({ ...c, r: c.r + 1 })));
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

export function insideWater(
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
