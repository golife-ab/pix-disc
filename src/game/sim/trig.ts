const SCALE = 1024;
const COS = new Int16Array(360);

function mod(value: number, span: number): number {
  const remainder = value % span;
  return remainder < 0 ? remainder + span : remainder;
}

function cosQuarter(deg: number): number {
  const piQ16 = 205887;
  const x = Math.trunc((deg * piQ16) / 180);
  const x2 = Math.trunc((x * x) / 65536);
  let term = 65536;
  let sum = term;
  term = -Math.trunc(Math.trunc((term * x2) / 65536) / 2);
  sum += term;
  term = -Math.trunc(Math.trunc((term * x2) / 65536) / 12);
  sum += term;
  term = -Math.trunc(Math.trunc((term * x2) / 65536) / 30);
  sum += term;
  term = -Math.trunc(Math.trunc((term * x2) / 65536) / 56);
  sum += term;
  return Math.trunc(sum / 64);
}

function cosUnscaled(deg: number): number {
  const wrapped = mod(deg, 360);
  if (wrapped === 0) return SCALE;
  if (wrapped === 90 || wrapped === 270) return 0;
  if (wrapped === 180) return -SCALE;

  let angle = wrapped;
  let sign = 1;
  if (angle > 180) angle = 360 - angle;
  if (angle > 90) {
    angle = 180 - angle;
    sign = -1;
  }
  return sign * cosQuarter(angle);
}

for (let deg = 0; deg < 360; deg += 1) {
  COS[deg] = cosUnscaled(deg);
}

export function cos1024(deg: number): number {
  return COS[mod(Math.trunc(deg), 360)] ?? 0;
}

export function sin1024(deg: number): number {
  return cos1024(deg - 90);
}
