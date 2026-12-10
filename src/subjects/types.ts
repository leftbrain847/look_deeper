export type Vec3 = [number, number, number];
export type Axis = 'x' | 'y' | 'z';

/** Named surface finishes. Tissue parts use the subject's `look`; everything else picks one of these. */
export type MaterialKey =
  | 'tissue' | 'aluminum' | 'cast_iron' | 'steel' | 'chrome' | 'black' | 'red_paint' | 'blue_paint'
  | 'copper' | 'ceramic' | 'rubber' | 'heat_iron'
  | 'muscle' | 'vessel_red' | 'vessel_blue' | 'valve' | 'sclera' | 'cornea' | 'iris' | 'lens' | 'vitreous' | 'retina' | 'nerve'
  | 'titanium' | 'nickel' | 'brass' | 'ruby' | 'blued_steel' | 'dial' | 'glass';

/** Repeating motion driven by one phase angle θ (Run mode): value = amp * cos(rate·θ + phase). */
export interface Motion {
  spin?: { axis: Axis; rate: number };
  strokes?: { axis: Axis; amp: number; rate: number; phase: number }[];
  swing?: { axis: Axis; amp: number; rate: number; phase: number };
  /** Scale pulse (all axes, or one): beats, focusing. */
  pulse?: { amp: number; rate: number; phase: number; axis?: Axis };
}

interface PrimBase { at?: Vec3; /** degrees */ rot?: Vec3; mat?: MaterialKey; motion?: Motion }
/** One primitive in an assembly, positioned relative to the part's centre. Cylinders run along y unless rotated. */
export type Prim = PrimBase & (
  | { type: 'box'; size: Vec3; round?: number }
  | { type: 'cyl'; r: number; h: number; r2?: number; seg?: number; open?: boolean }
  | { type: 'torus'; r: number; tube: number; arc?: number }
  | { type: 'sphere'; r: number; scale?: Vec3; /** partial shell: [start, length] degrees from +y */ cap?: [number, number] }
  | { type: 'disc'; r: number; inner?: number }
  | { type: 'tube'; pts: Vec3[]; r: number; closed?: boolean }
  | { type: 'group'; children: Prim[] }
);

/** How a part is drawn. Mesh parts come from a packed surface; the others are generated. Units are inches. */
export type Shape =
  | { kind: 'mesh'; key: string }
  | { kind: 'ellipsoid'; size: Vec3 }
  | { kind: 'folia'; size: Vec3; ridges: number }
  | { kind: 'stem'; length: number; radiusTop: number; radiusBottom: number }
  | { kind: 'assembly'; prims: Prim[] };

/** One learnable part. */
export interface Part {
  id: string;
  name: string;
  /** Centre of the part when assembled. */
  center: Vec3;
  shape: Shape;
  /** Tint for tissue parts, highlight colour for every part. */
  color: string;
  /** Default finish for the part's primitives. */
  mat?: MaterialKey;
  /** Explode direction (scaled). Omit to pull straight out from the subject's origin; [0,0,0] stays put. */
  pull?: Vec3;
  does: string;
  facts: string[];
}

export interface Subject {
  id: string;
  title: string;
  /** One line for the library card. */
  tagline: string;
  blurb: string;
  origin: Vec3;
  /** Explode distance range in inches (slider 0..1 maps onto it). */
  explode: { min: number; max: number };
  /** Tissue colouring, and how see-through parts are when nothing is selected (1 = solid). */
  look: { base: string; tint: number; sulcusDarken: number; opacity: number };
  /** Camera start direction and whether Run mode is offered. */
  view: { dir: Vec3; run?: { label: string; speed: number } };
  /** Where the content comes from, shown in the viewer's info sheet. */
  credit: string;
  parts: Part[];
}
