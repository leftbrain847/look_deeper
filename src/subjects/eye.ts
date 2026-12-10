import type { Part, Prim, Subject, Vec3 } from './types';

/**
 * The human eye at real size (inches), built entirely from primitives (original geometry).
 * Viewing axis is +z (the front of the eye faces the viewer); y is up.
 */
const EYE = { r: 0.47, retinaR: 0.455, vesselR: 0.006 };

/** A point on the inside of the retina, by angle from the back pole (deg) and around the axis (deg). */
const onRetina = (fromBack: number, around: number, r = EYE.retinaR - 0.004): Vec3 => {
  const a = (fromBack * Math.PI) / 180, b = (around * Math.PI) / 180;
  return [r * Math.sin(a) * Math.cos(b), r * Math.sin(a) * Math.sin(b), -r * Math.cos(a)];
};
/** Thin vessels fanning out from the optic disc across the back of the retina. */
const vessels: Prim[] = [20, 160, -25, -155].map((around): Prim => ({
  type: 'tube', r: EYE.vesselR, mat: 'vessel_red',
  pts: [onRetina(6, 0), onRetina(20, around * 0.6), onRetina(38, around), onRetina(58, around * 1.05)],
}));

/** The four straight (rectus) muscles that steer the eye, lying on the sclera. */
const muscles: Prim[] = [
  { at: [0, EYE.r + 0.01, -0.06], size: [0.13, 0.02, 0.36] },
  { at: [0, -EYE.r - 0.01, -0.06], size: [0.13, 0.02, 0.36] },
  { at: [EYE.r + 0.01, 0, -0.06], size: [0.02, 0.13, 0.36] },
  { at: [-EYE.r - 0.01, 0, -0.06], size: [0.02, 0.13, 0.36] },
].map(({ at, size }): Prim => ({ type: 'box', size: size as Vec3, at: at as Vec3, mat: 'muscle' }));

const parts: Part[] = [
  { id: 'cornea', name: 'Cornea', center: [0, 0, 0.17], pull: [0, 0, 2], color: '#9fd8ff', mat: 'cornea',
    shape: { kind: 'assembly', prims: [{ type: 'sphere', r: 0.31, rot: [90, 0, 0], cap: [0, 52] }] },
    does: 'The clear front window of the eye; it bends incoming light and does most of the focusing.',
    facts: ['It provides about two-thirds of the eye\'s focusing power.', 'It has no blood vessels; it gets oxygen mostly from the air and tears.', 'LASIK corrects vision by reshaping it with a laser.'] },
  { id: 'iris', name: 'Iris & pupil', center: [0, 0, 0.2], pull: [0, 0, 1.4], color: '#d9a35b', mat: 'iris',
    shape: { kind: 'assembly', prims: [{ type: 'disc', r: 0.21, inner: 0.07 }, { type: 'disc', r: 0.07, at: [0, 0, -0.006], mat: 'black' }] },
    does: 'The coloured ring that widens or narrows the pupil to control how much light gets in.',
    facts: ['Its muscles shrink the pupil in bright light and open it in the dark.', 'Its pattern is detailed and stable enough to identify a person.', 'Eye colour comes from pigment plus the way the iris scatters light.'] },
  { id: 'lens', name: 'Lens', center: [0, 0, 0.12], pull: [0, 0, 0.9], color: '#ffe9a8', mat: 'lens',
    shape: { kind: 'assembly', prims: [{ type: 'sphere', r: 0.18, scale: [1, 1, 0.45], motion: { pulse: { amp: 0.2, rate: 1, phase: 0, axis: 'z' } } }] },
    does: 'Fine-tunes focus by changing shape for near and far objects.',
    facts: ['It rounds up for close focus and flattens for distance (accommodation).', 'It stiffens with age, which is why reading glasses usually arrive in the 40s.', 'A clouded lens is a cataract, fixed by swapping in an artificial lens.'] },
  { id: 'ciliary', name: 'Ciliary body', center: [0, 0, 0.12], pull: [0, 0.6, 0.8], color: '#ff8f8f', mat: 'muscle',
    shape: { kind: 'assembly', prims: [{ type: 'torus', r: 0.21, tube: 0.04, motion: { pulse: { amp: 0.05, rate: 1, phase: Math.PI } } }] },
    does: 'A ring of muscle around the lens that changes its shape to focus.',
    facts: ['When it contracts, the lens relaxes into a rounder shape for near vision.', 'It also makes the watery aqueous humor that fills the front of the eye.', 'Tiny fibers called zonules connect it to the lens.'] },
  { id: 'vitreous', name: 'Vitreous humor', center: [0, 0, -0.03], pull: [0, 0, 0.35], color: '#bfe3ff', mat: 'vitreous',
    shape: { kind: 'assembly', prims: [{ type: 'sphere', r: 0.43 }] },
    does: 'The clear gel that fills the eye and holds its round shape.',
    facts: ['It makes up most of the eye\'s volume.', 'Floaters are clumps or strands drifting in it that cast shadows on the retina.', 'It slowly liquefies with age.'] },
  { id: 'sclera', name: 'Sclera & eye muscles', center: [0, 0, 0], pull: [0, 0, 0], color: '#ffffff', mat: 'sclera',
    shape: { kind: 'assembly', prims: [{ type: 'sphere', r: EYE.r, rot: [90, 0, 0], cap: [28, 152] }, ...muscles] },
    does: 'The tough white outer wall that protects the eye and anchors the muscles that move it.',
    facts: ['It\'s the "white of the eye".', 'Six muscles attach to it to aim the eye; four straight ones are shown here.', 'At the front it merges seamlessly into the cornea.'] },
  { id: 'retina', name: 'Retina', center: [0, 0, 0], pull: [0, 0, -0.7], color: '#ff9b7a', mat: 'retina',
    shape: { kind: 'assembly', prims: [{ type: 'sphere', r: EYE.retinaR, rot: [90, 0, 0], cap: [70, 110] }, ...vessels] },
    does: 'The light-sensitive lining at the back of the eye that turns light into nerve signals.',
    facts: ['Rods handle dim light; cones handle colour and fine detail.', 'The image lands on it upside down, and the brain flips it.', 'The macula at its centre gives sharp central vision.'] },
  { id: 'optic_nerve', name: 'Optic nerve', center: [0.05, 0, -0.7], pull: [0, 0, -1.3], color: '#ffe3a8', mat: 'nerve',
    shape: { kind: 'assembly', prims: [{ type: 'cyl', r: 0.08, h: 0.5, rot: [90, 0, 0] }] },
    does: 'Carries the retina\'s signals to the brain.',
    facts: ['It contains about a million nerve fibers.', 'Where it leaves the eye there are no photoreceptors: that\'s your blind spot.', 'Glaucoma damages it, often linked to high pressure inside the eye.'] },
];

export const eye: Subject = {
  id: 'eye',
  title: 'The Eye',
  tagline: 'Cornea to optic nerve',
  blurb: 'Pull it apart, tap a part, or focus the lens.',
  origin: [0, 0, 0],
  explode: { min: 0, max: 1.5 },
  look: { base: '#e9b9b1', tint: 0, sulcusDarken: 0, opacity: 1 },
  view: { dir: [0.9, 0.3, 0.7], run: { label: 'Focus', speed: 2 } },
  credit: 'Original generated, simplified model; proportions approximate.',
  parts,
};
