import type { Part, Prim, Subject, Vec3 } from './types';

/**
 * A carbon-12 atom as nested shells you can pull apart: electron clouds, electrons, nucleus, nucleons, quarks.
 * Original generated geometry, wildly not to scale (the nucleus is drawn ~1,000x too big to be visible).
 */
const A = {
  orbital1s: 1.3, orbital2s: 3.1, lobe: { r: 1.0, stretch: 1.7, offset: 1.75 },
  electronR: 0.14, nucleonR: 0.32, quarkR: 0.16,
};

/** 12 nucleon positions packed in a small cluster (alternating protons and neutrons). */
const NUCLEONS: Vec3[] = [
  [0, 0, 0], [0.55, 0.2, 0.1], [-0.5, 0.25, -0.15], [0.1, 0.6, -0.3], [-0.15, -0.55, 0.25], [0.35, -0.35, -0.4],
  [-0.4, -0.1, 0.5], [0.2, 0.15, 0.6], [-0.2, 0.45, 0.45], [0.5, -0.2, 0.5], [-0.55, -0.45, -0.3], [0.05, -0.05, -0.62],
];

const ballAt = (at: Vec3, r: number, mat: Prim['mat']): Prim => ({ type: 'sphere', r, at, mat });

/** An orbiting electron: a group that spins about `axis`, carrying one small sphere at `radius`. */
const electron = (radius: number, axis: 'x' | 'y' | 'z', tilt: Vec3, rate: number, start: number): Prim => ({
  type: 'group', rot: tilt,
  children: [{
    type: 'group', rot: axis === 'y' ? [0, start, 0] : axis === 'x' ? [start, 0, 0] : [0, 0, start],
    motion: { spin: { axis, rate } },
    children: [ballAt(axis === 'y' ? [radius, 0, 0] : axis === 'x' ? [0, radius, 0] : [radius, 0, 0], A.electronR, 'blue_paint')],
  }],
});

const lobePair = (axis: 0 | 1 | 2): Prim[] => [1, -1].map((s): Prim => {
  const at: Vec3 = [0, 0, 0];
  at[axis] = s * A.lobe.offset;
  const scale: Vec3 = [1, 1, 1];
  scale[axis] = A.lobe.stretch;
  return { type: 'sphere', r: A.lobe.r, scale, at, mat: 'glass' };
});

const quarks: { at: Vec3; flavor: 'up' | 'down' }[] = [
  { at: [-0.32, -0.2, 0], flavor: 'up' },
  { at: [0.32, -0.2, 0], flavor: 'up' },
  { at: [0, 0.35, 0], flavor: 'down' },
];

const parts: Part[] = [
  { id: 'cloud_2', name: 'Electron cloud (2s & 2p)', center: [0, 0, 0], pull: [0, 1.6, 0], color: '#9fd8ff', mat: 'vitreous',
    shape: { kind: 'assembly', prims: [{ type: 'sphere', r: A.orbital2s, mat: 'vitreous' }, ...lobePair(0), ...lobePair(1), ...lobePair(2)] },
    does: 'The outer region where carbon\'s four outer electrons are most likely to be found.',
    facts: ['Electrons aren\'t tiny planets: orbitals are probability clouds showing where they\'re likely to be.', 'The 2p orbitals are dumbbell-shaped lobes along three axes.', 'These outer electrons form carbon\'s four chemical bonds.'] },
  { id: 'cloud_1', name: 'Electron cloud (1s)', center: [0, 0, 0], pull: [0, 0.9, 0], color: '#c7e3ff', mat: 'cornea',
    shape: { kind: 'assembly', prims: [{ type: 'sphere', r: A.orbital1s, mat: 'cornea' }] },
    does: 'The innermost, spherical orbital, holding two electrons close to the nucleus.',
    facts: ['It\'s the lowest-energy orbital, so it fills first.', 'It holds at most two electrons, with opposite spins.', 'Its electrons are held most tightly and rarely take part in chemistry.'] },
  { id: 'electrons', name: 'Electrons', center: [0, 0, 0], pull: [-1, 0.5, 0], color: '#6fa8ff', mat: 'blue_paint',
    shape: { kind: 'assembly', prims: [
      electron(A.orbital1s * 0.85, 'y', [20, 0, 0], 2.2, 0),
      electron(A.orbital1s * 0.85, 'y', [20, 0, 0], 2.2, 180),
      electron(A.orbital2s * 0.8, 'y', [60, 0, 15], 1, 0),
      electron(A.orbital2s * 0.8, 'y', [-50, 0, -20], 1, 90),
      electron(A.orbital2s * 0.8, 'x', [0, 30, 0], 1, 180),
      electron(A.orbital2s * 0.8, 'z', [0, 0, 0], 1, 270),
    ] },
    does: 'Six negatively charged particles that surround the nucleus.',
    facts: ['A neutral carbon atom has six electrons to balance its six protons.', 'Each electron has about 1/1836 the mass of a proton.', 'Because the nucleus is tiny, an atom is almost entirely empty space.'] },
  { id: 'nucleus', name: 'Nucleus', center: [0, 0, 0], pull: [0, 0, 0], color: '#ffd23f', mat: 'glass',
    shape: { kind: 'assembly', prims: [{ type: 'sphere', r: 1.05, mat: 'glass' }] },
    does: 'The dense core holding the atom\'s protons and neutrons.',
    facts: ['It holds about 99.9% of the atom\'s mass.', 'It\'s roughly 100,000 times smaller across than the whole atom.', 'The strong nuclear force holds it together against the protons\' repulsion.'] },
  { id: 'protons', name: 'Protons', center: [0, 0, 0], pull: [-1.1, -0.3, 0], color: '#ff7a7a', mat: 'red_paint',
    shape: { kind: 'assembly', prims: NUCLEONS.filter((_, i) => i % 2 === 0).map((p) => ballAt(p, A.nucleonR, 'red_paint')) },
    does: 'Positively charged particles; their number decides which element an atom is.',
    facts: ['Carbon always has six protons: that\'s what makes it carbon.', 'Each proton is made of two up quarks and one down quark.', 'A proton is about 1,836 times heavier than an electron.'] },
  { id: 'neutrons', name: 'Neutrons', center: [0, 0, 0], pull: [1.1, -0.3, 0], color: '#cfd4dc', mat: 'steel',
    shape: { kind: 'assembly', prims: NUCLEONS.filter((_, i) => i % 2 === 1).map((p) => ballAt(p, A.nucleonR, 'steel')) },
    does: 'Neutral particles that add mass and help hold the nucleus together.',
    facts: ['Carbon-12 has six neutrons; carbon-14 has eight.', 'Each neutron is one up quark and two down quarks.', 'Outside a nucleus, a free neutron decays in about 15 minutes.'] },
  { id: 'quarks', name: 'Quarks (one proton)', center: [0, 0, 0], pull: [0, -0.4, 1.2], color: '#ffd23f', mat: 'brass',
    shape: { kind: 'assembly', prims: quarks.map((q) => ballAt(q.at, A.quarkR, q.flavor === 'up' ? 'brass' : 'blue_paint')) },
    does: 'The building blocks inside a proton: two up quarks (gold) and one down quark (blue).',
    facts: ['Up quarks carry +2/3 charge and down quarks -1/3, adding up to the proton\'s +1.', 'Quarks are never found alone; they\'re always bound together.', 'Most of a proton\'s mass comes from the energy binding its quarks, not the quarks themselves.'] },
  { id: 'gluons', name: 'Gluons', center: [0, 0, 0], pull: [0, -0.4, 1.6], color: '#9be3c3', mat: 'chrome',
    shape: { kind: 'assembly', prims: [0, 1, 2].map((i): Prim => {
      const a = quarks[i]!.at, b = quarks[(i + 1) % 3]!.at;
      const mid: Vec3 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 0.06, 0.08];
      return { type: 'tube', r: 0.035, pts: [a, mid, b], mat: 'chrome' };
    }) },
    does: 'Carriers of the strong force that bind quarks together.',
    facts: ['The strong force is the strongest of the four fundamental forces.', 'Unlike gravity, it gets stronger as quarks are pulled apart.', 'Gluons themselves have no mass.'] },
];

export const atom: Subject = {
  id: 'atom',
  title: 'The Atom',
  tagline: 'From electron cloud to quarks',
  blurb: 'Pull it apart, tap a part, or set the electrons orbiting.',
  origin: [0, 0, 0],
  explode: { min: 0, max: 6 },
  look: { base: '#cccccc', tint: 0, sulcusDarken: 0, opacity: 1 },
  view: { dir: [0.6, 0.4, 1], run: { label: 'Orbit', speed: 2 } },
  credit: 'Original generated model; not to scale (a real nucleus is ~100,000 times smaller than the atom).',
  parts,
};
