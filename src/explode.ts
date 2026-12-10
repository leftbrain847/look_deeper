import type { Part, Subject, Vec3 } from './subjects/types';

export type { Vec3 };

/** Inches to push parts out for a slider value t in [0, 1]. */
export const explodeDistance = (s: Subject, t: number): number => {
  const c = Math.min(1, Math.max(0, t));
  return s.explode.min + (s.explode.max - s.explode.min) * c;
};

/**
 * Where a part sits when pushed `dist` inches out. A part with `pull` moves along that vector (its length scales
 * the distance, so outer layers travel further, as in a workshop-manual exploded view); otherwise it moves
 * straight out from the subject's origin.
 */
export function explodedCenter(s: Subject, p: Part, dist: number): Vec3 {
  if (p.pull) return [p.center[0] + p.pull[0] * dist, p.center[1] + p.pull[1] * dist, p.center[2] + p.pull[2] * dist];
  const d: Vec3 = [p.center[0] - s.origin[0], p.center[1] - s.origin[1], p.center[2] - s.origin[2]];
  const len = Math.hypot(d[0], d[1], d[2]);
  const u: Vec3 = len > 1e-6 ? [d[0] / len, d[1] / len, d[2] / len] : [0, 1, 0];
  return [p.center[0] + u[0] * dist, p.center[1] + u[1] * dist, p.center[2] + u[2] * dist];
}
