import { describe, expect, it } from 'vitest';
import { explodeDistance, explodedCenter } from '../src/explode';
import { SUBJECTS } from '../src/subjects';

const brain = SUBJECTS.find((s) => s.id === 'brain')!;
const dist = (a: number[], b: number[]) => Math.hypot(a[0]! - b[0]!, a[1]! - b[1]!, a[2]! - b[2]!);

describe('explode', () => {
  it('maps the slider onto 0-8 inches and clamps', () => {
    expect(explodeDistance(brain, 0)).toBe(0);
    expect(explodeDistance(brain, 1)).toBe(8);
    expect(explodeDistance(brain, 2)).toBe(8);
  });
  it('moves every part exactly the requested distance', () => {
    for (const p of brain.parts) expect(dist(explodedCenter(brain, p, 7), p.center)).toBeCloseTo(7, 6);
  });
  it('subject data is complete with unique ids', () => {
    const ids = new Set(brain.parts.map((p) => p.id));
    expect(ids.size).toBe(brain.parts.length);
    for (const p of brain.parts) expect(p.facts.length).toBeGreaterThan(0);
  });
});
