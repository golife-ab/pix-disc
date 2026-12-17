/** Punkt i världspixlar. */
export type WorldPoint = { x: number; y: number };

/** Träd på hålet. Mando = måste passera på angiven sida från tee sett. */
export type HoleTree = WorldPoint & {
  rCm: number;
  mando?: "left" | "right";
};

/** Hålgeometri i världspixlar. Field-hinder översätts till cm vid kast. */
export type HoleDef = {
  number: number;
  name: string;
  par: number;
  /** Ungefärlig längd tee→korg i meter (kort tee / Front9). */
  lengthM: number;
  tee: WorldPoint;
  basket: WorldPoint;
  /**
   * Fairway-mittenpunkter mellan tee och korg (dogleg).
   * Tom = rak fairway tee→korg.
   */
  fairway: ReadonlyArray<WorldPoint>;
  trees: ReadonlyArray<HoleTree>;
  /** Vertikal OB-linje i världspixlar, eller null. */
  obX: number | null;
  water: ReadonlyArray<{ x: number; y: number; w: number; h: number }>;
  /** Gångstig till nästa tee (världspixlar). Tom på sista hålet. */
  pathToNext: ReadonlyArray<WorldPoint>;
  notes: string;
};

/** Klubbhus / förråd — ritas i terrängtexturen (ingen kollision). */
export type SceneryBuilding = WorldPoint & {
  kind: "clubhouse" | "shed" | "cabin";
};

/** Staket eller häck längs axis. length i pixlar. */
export type SceneryFence = WorldPoint & {
  length: number;
  axis: "x" | "y";
  kind: "rail" | "hedge";
};

/** Extra dirtväg (utöver hole.pathToNext). */
export type SceneryPath = {
  ax: number;
  ay: number;
  bx: number;
  by: number;
};

/** Parksceneri för FireRed-läsbar banbild. Originalpixel, ingen kollision. */
export type CourseScenery = {
  buildings?: ReadonlyArray<SceneryBuilding>;
  fences?: ReadonlyArray<SceneryFence>;
  paths?: ReadonlyArray<SceneryPath>;
};

/** Banvind i samma enheter som `ThrowInput.wind` (−20…20). Saknas = stiltje. */
export type CourseWind = { x: number; y: number };

export type CourseDef = {
  id: string;
  name: string;
  source: string;
  pxPerMeter: number;
  world: { w: number; h: number };
  holes: readonly HoleDef[];
  scenery?: CourseScenery;
  wind?: CourseWind;
};
