import { describe, expect, it } from 'vitest';
import { BRAIN_MESH } from '../src/subjects/brain_mesh';

const bytes = (s: string) => Buffer.from(s, 'base64');

describe('packed brain mesh', () => {
  it('has all eight lobes, each a closed slab with valid indices', () => {
    expect(Object.keys(BRAIN_MESH).sort()).toEqual(['frontal_l', 'frontal_r', 'occipital_l', 'occipital_r', 'parietal_l', 'parietal_r', 'temporal_l', 'temporal_r']);
    for (const m of Object.values(BRAIN_MESH)) {
      const verts = bytes(m.pos).length / 6;
      expect(verts).toBe(m.outer * 2);                       // cortex surface + white-matter surface
      expect(bytes(m.shade).length).toBe(m.outer);
      const idx = new Uint16Array(new Uint8Array(bytes(m.index)).buffer);
      expect(idx.length % 3).toBe(0);
      expect(Math.max(...idx)).toBeLessThan(verts);
    }
  });
});
