/** How a part is drawn. Mesh parts come from a packed surface; the others are generated. Units are inches. */
export type Shape =
  | { kind: 'mesh'; key: string }
  | { kind: 'ellipsoid'; size: [number, number, number] }
  | { kind: 'folia'; size: [number, number, number]; ridges: number }
  | { kind: 'stem'; length: number; radiusTop: number; radiusBottom: number };

/** One learnable subject: a set of parts that pull apart. */
export interface Part {
  id: string;
  name: string;
  /** Centre of the part when assembled, [x, y, z]; also sets the direction it pulls out. */
  center: [number, number, number];
  shape: Shape;
  color: string;
  does: string;
  facts: string[];
}

export interface Subject {
  id: string;
  title: string;
  blurb: string;
  /** Point the parts move away from when exploded. */
  origin: [number, number, number];
  /** Explode distance range in inches (slider 0..1 maps onto it). */
  explode: { min: number; max: number };
  /** Base tissue colour and how strongly each part's colour tints it. */
  look: { base: string; tint: number; sulcusDarken: number };
  parts: Part[];
}
