/** One learnable subject: a set of parts that pull apart. Units are inches. */
export interface Part {
  id: string;
  name: string;
  /** Centre of the part when assembled, [x, y, z]. */
  center: [number, number, number];
  /** Ellipsoid radii, [x, y, z]. */
  size: [number, number, number];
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
  parts: Part[];
}
