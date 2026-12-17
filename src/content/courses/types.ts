/** Hålgeometri i världspixlar. Field-hinder översätts till cm vid kast. */
export type HoleDef = {
  number: number;
  name: string;
  par: number;
  /** Ungefärlig längd tee→korg i meter (kort tee / Front9). */
  lengthM: number;
  tee: { x: number; y: number };
  basket: { x: number; y: number };
  trees: ReadonlyArray<{ x: number; y: number; rCm: number }>;
  /** Vertikal OB-linje i världspixlar, eller null. */
  obX: number | null;
  water: ReadonlyArray<{ x: number; y: number; w: number; h: number }>;
  /** Gångstig till nästa tee (världspixlar). Tom på sista hålet. */
  pathToNext: ReadonlyArray<{ x: number; y: number }>;
  notes: string;
};

export type CourseDef = {
  id: string;
  name: string;
  source: string;
  pxPerMeter: number;
  world: { w: number; h: number };
  holes: readonly HoleDef[];
};
