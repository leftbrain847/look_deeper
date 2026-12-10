import { describe, expect, it } from 'vitest';
import { explodedCenter } from '../src/explode';
import { SUBJECTS } from '../src/subjects';
import type { Prim } from '../src/subjects/types';

const count = (ps: Prim[]): number => ps.reduce((n, p) => n + (p.type === 'group' ? count(p.children) : 1), 0);

describe('subjects', () => {
  it('every subject is complete, with unique ids and filled-in text', () => {
    expect(new Set(SUBJECTS.map((s) => s.id)).size).toBe(SUBJECTS.length);
    for (const s of SUBJECTS) {
      expect(s.title && s.tagline && s.credit).toBeTruthy();
      expect(new Set(s.parts.map((p) => p.id)).size).toBe(s.parts.length);
      for (const p of s.parts) { expect(p.does.length).toBeGreaterThan(10); expect(p.facts.length).toBe(3); }
    }
  });
  it('engine parts explode along their pull axis, and the block stays put', () => {
    const engine = SUBJECTS.find((s) => s.id === 'engine')!;
    const block = engine.parts.find((p) => p.id === 'block')!;
    expect(explodedCenter(engine, block, 10)).toEqual(block.center);
    const cover = engine.parts.find((p) => p.id === 'valve_cover')!;
    const c = explodedCenter(engine, cover, 10);
    expect(c[1] - cover.center[1]).toBeCloseTo(26, 6);
    expect(c[0]).toBe(cover.center[0]);
  });
  it('engine assemblies stay light enough for phones', () => {
    const engine = SUBJECTS.find((s) => s.id === 'engine')!;
    const prims = engine.parts.reduce((n, p) => n + (p.shape.kind === 'assembly' ? count(p.shape.prims) : 0), 0);
    expect(prims).toBeLessThan(600);
  });
});
