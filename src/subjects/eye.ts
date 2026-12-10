import type { Part, Prim, Subject, Vec3 } from './types';

/**
 * A right human eye as in a medical cutaway: original generated geometry, real size in inches.
 * Visual axis is +z (front). Nasal (toward the nose) is +x, so the optic nerve and disc sit slightly to +x.
 * Shells: sphere `cap` measured from +y, rotated [90,0,0] so 0° faces front (+z) and [-90,0,0] faces back.
 */
const G = {
  sclera: 0.47, choroid: 0.455, retina: 0.445, vitreous: 0.43,
  cornea: { r: 0.3, half: 0.225 },               // radius of curvature, half-width
  irisZ: 0.37, iris: { r: 0.22, pupil: 0.06 },
  lens: { z: 0.3, half: 0.18, front: 0.065, back: 0.095 },
  ciliary: { z: 0.3, r: 0.31, processes: 60, zonules: 30 },
  disc: { x: 0.12, r: 0.03 },                     // optic disc, nasal of the posterior pole
};
const DEG = 180 / Math.PI;
const limbusZ = Math.sqrt(G.sclera ** 2 - G.cornea.half ** 2);
const corneaCap = Math.asin(G.cornea.half / G.cornea.r) * DEG;
const corneaZ = limbusZ - G.cornea.r * Math.cos(corneaCap / DEG);
const scleraCap = Math.asin(G.cornea.half / G.sclera) * DEG;
/** Sag-to-sphere: radius and cap angle of a lens surface with half-width h and depth s. */
const surface = (h: number, s: number) => { const r = (h * h + s * s) / (2 * s); return { r, cap: Math.asin(h / r) * DEG, offset: r - s }; };
const front = surface(G.lens.half, G.lens.front), back = surface(G.lens.half, G.lens.back);

/** Shift prims written in eye coordinates so they sit around the part's own centre. */
const at = (c: Vec3, prims: Prim[]): Prim[] => [{ type: 'group', at: [-c[0], -c[1], -c[2]], children: prims }];
/** A point on a sphere of radius r, in direction (x, y, z). */
const on = (r: number, x: number, y: number, z: number): Vec3 => { const n = Math.hypot(x, y, z); return [(x / n) * r, (y / n) * r, (z / n) * r]; };
/** A point on the inner retina at (x, y), on the back half. */
const fundus = (x: number, y: number): Vec3 => [x, y, -Math.sqrt(Math.max(0, (G.retina - 0.006) ** 2 - x * x - y * y))];
const radial = (n: number, make: (i: number) => Prim): Prim[] => Array.from({ length: n }, (_, i): Prim => ({ type: 'group', rot: [0, 0, (i * 360) / n], children: [make(i)] }));

/** Rectus muscle along unit direction (dx, dy): inserts ~0.25 in behind the limbus, then runs back toward the orbit. */
const rectus = (dx: number, dy: number): Prim => ({ type: 'tube', r: 0.028, mat: 'muscle',
  pts: [59, 85, 110, 132].map((t): Vec3 => { const a = t / DEG, R = G.sclera + 0.03; return [Math.sin(a) * dx * R, Math.sin(a) * dy * R, Math.cos(a) * R]; }).concat([[0.26 * dx, 0.26 * dy, -0.6]]) });
const obliques: Prim[] = [
  { type: 'tube', r: 0.022, mat: 'muscle', pts: [on(0.5, -0.45, 0.55, -0.4), on(0.5, 0, 0.85, -0.1), on(0.5, 0.45, 0.8, 0.25), [0.36, 0.42, 0.34]] },  // superior oblique, toward the trochlea
  { type: 'tube', r: 0.024, mat: 'muscle', pts: [on(0.5, -0.5, -0.55, -0.35), on(0.5, 0, -0.9, -0.05), on(0.5, 0.5, -0.75, 0.2), [0.38, -0.38, 0.22]] }, // inferior oblique
];

/** Retinal arcades leaving the optic disc: arteries (thin, bright) and veins (wider, darker). */
const arcade = (pts: [number, number][], vein: boolean): Prim => ({ type: 'tube', r: vein ? 0.0055 : 0.0038, mat: vein ? 'muscle' : 'vessel_red',
  pts: pts.map(([x, y]) => fundus(x + (vein ? 0.008 : 0), y + (vein ? 0.008 : 0))) });
const arcades: [number, number][][] = [
  [[G.disc.x, 0.01], [0.1, 0.07], [0, 0.11], [-0.12, 0.1], [-0.23, 0.05]],     // superotemporal, curving round the macula
  [[G.disc.x, -0.01], [0.1, -0.07], [0, -0.11], [-0.12, -0.1], [-0.23, -0.05]], // inferotemporal
  [[G.disc.x + 0.01, 0.01], [0.17, 0.07], [0.25, 0.13]],                          // superonasal
  [[G.disc.x + 0.01, -0.01], [0.17, -0.07], [0.25, -0.13]],                       // inferonasal
];
const discTilt = -Math.asin(G.disc.x / G.retina) * DEG;
const nervePath: Vec3[] = [[G.disc.x * 1.05, 0, -0.44], [0.15, 0, -0.62], [0.2, 0, -0.86]];

const C = {
  cornea: [0, 0, corneaZ] as Vec3, iris: [0, 0, G.irisZ] as Vec3, lens: [0, 0, G.lens.z] as Vec3, ciliary: [0, 0, G.ciliary.z] as Vec3,
  vitreous: [0, 0, -0.03] as Vec3, sclera: [0, 0, 0] as Vec3, choroid: [0, 0, -0.2] as Vec3, retina: [0, 0, -0.25] as Vec3, nerve: [0.16, 0, -0.66] as Vec3,
};

const parts: Part[] = [
  { id: 'cornea', name: 'Cornea', center: C.cornea, pull: [0, 0, 2], color: '#9fd8ff', mat: 'cornea',
    shape: { kind: 'assembly', prims: [{ type: 'sphere', r: G.cornea.r, cap: [0, corneaCap], rot: [90, 0, 0] }] },
    does: 'The clear front window, which does most of the eye\'s focusing.',
    facts: ['It provides about two-thirds of the eye\'s focusing power.', 'It has no blood vessels; it takes oxygen straight from the air and tears.', 'LASIK and similar surgeries reshape it to correct vision.'] },
  { id: 'iris', name: 'Iris & pupil', center: C.iris, pull: [0, 0, 1.4], color: '#c79a5b', mat: 'iris',
    shape: { kind: 'assembly', prims: [
      { type: 'disc', r: G.iris.r, inner: G.iris.pupil },
      ...radial(48, (i): Prim => ({ type: 'box', size: [0.004, 0.13, 0.004], at: [0, 0.15, 0.002], mat: i % 2 ? 'heat_iron' : 'valve' })),
      { type: 'torus', r: 0.095, tube: 0.006, at: [0, 0, 0.004], mat: 'heat_iron' },
      { type: 'torus', r: G.iris.pupil, tube: 0.004, at: [0, 0, 0.003], mat: 'black' }] },
    does: 'A coloured ring of muscle that sets the size of the pupil.',
    facts: ['Two muscles in it shrink or widen the pupil as the light changes.', 'Its pattern is unique enough to identify a person.', 'The pupil is just the hole in its centre; it looks black because the inside of the eye is dark.'] },
  { id: 'lens', name: 'Lens', center: C.lens, pull: [0, 0, 1], color: '#ffe9a8', mat: 'lens',
    shape: { kind: 'assembly', prims: [{ type: 'group', motion: { pulse: { amp: 0.15, rate: 1, phase: 0, axis: 'z' } }, children: [
      { type: 'sphere', r: front.r, cap: [0, front.cap], rot: [90, 0, 0], at: [0, 0, -front.offset] },
      { type: 'sphere', r: back.r, cap: [0, back.cap], rot: [-90, 0, 0], at: [0, 0, back.offset] },
      { type: 'torus', r: G.lens.half, tube: 0.004, mat: 'valve' }] }] },
    does: 'Fine-tunes the focus for near and far.',
    facts: ['It changes shape to focus: rounder for close-up, flatter for distance.', 'It stiffens with age, which is why reading glasses arrive in the 40s.', 'A clouded lens is a cataract, replaced with a plastic lens in surgery.'] },
  { id: 'ciliary_body', name: 'Ciliary body', center: C.ciliary, pull: [0, 0, 0.7], color: '#ff9b9b', mat: 'muscle',
    shape: { kind: 'assembly', prims: [{ type: 'group', motion: { pulse: { amp: 0.04, rate: 1, phase: Math.PI } }, children: [
      { type: 'torus', r: G.ciliary.r, tube: 0.03 },
      ...radial(G.ciliary.processes, (): Prim => ({ type: 'box', size: [0.012, 0.05, 0.03], at: [0, 0.285, 0] })),
      ...radial(G.ciliary.zonules, (): Prim => ({ type: 'cyl', r: 0.0015, h: 0.09, at: [0, 0.23, 0], mat: 'valve' }))] }] },
    does: 'A ring of muscle and tiny folds that holds the lens and changes its shape.',
    facts: ['When it contracts, the zonule fibres slacken and the lens rounds up for near focus.', 'Its folds (ciliary processes) make the watery fluid that fills the front of the eye.', 'Some glaucoma drops work by reducing how much fluid it makes.'] },
  { id: 'vitreous', name: 'Vitreous', center: C.vitreous, pull: [0, 0, 0.3], color: '#bfe0ff', mat: 'vitreous',
    shape: { kind: 'assembly', prims: [{ type: 'sphere', r: G.vitreous, scale: [1, 1, 0.98] }] },
    does: 'Clear gel that fills the back of the eye and holds its shape.',
    facts: ['It makes up about four-fifths of the eye\'s volume.', 'Floaters are clumps and strands drifting in it.', 'It slowly liquefies with age and can pull away from the retina.'] },
  { id: 'sclera', name: 'Sclera & eye muscles', center: C.sclera, pull: [0, 0, 0], color: '#ffffff', mat: 'sclera',
    shape: { kind: 'assembly', prims: [
      { type: 'sphere', r: G.sclera, cap: [scleraCap, 180 - scleraCap], rot: [90, 0, 0] },
      { type: 'torus', r: G.cornea.half, tube: 0.01, at: [0, 0, limbusZ] },
      rectus(0, 1), rectus(0, -1), rectus(1, 0), rectus(-1, 0), ...obliques] },
    does: 'The tough white outer wall that protects the eye; the muscles that move it attach here.',
    facts: ['It\'s the "white of the eye".', 'Six muscles attach to it: four straight (rectus) and two oblique.', 'It joins the clear cornea at a ring called the limbus.'] },
  { id: 'choroid', name: 'Choroid', center: C.choroid, pull: [0, 0, -0.45], color: '#ff9b9b', mat: 'muscle',
    shape: { kind: 'assembly', prims: at(C.choroid, [{ type: 'sphere', r: G.choroid, cap: [49, 131], rot: [90, 0, 0] }]) },
    does: 'A layer of blood vessels between the sclera and the retina.',
    facts: ['It feeds oxygen and nutrients to the outer retina, including the light-sensing cells.', 'Its blood flow is among the highest of any tissue in the body.', 'Its dark pigment absorbs stray light so it doesn\'t blur the image.'] },
  { id: 'retina', name: 'Retina', center: C.retina, pull: [0, 0, -0.9], color: '#ffb08a', mat: 'retina',
    shape: { kind: 'assembly', prims: at(C.retina, [
      { type: 'sphere', r: G.retina, cap: [55, 125], rot: [90, 0, 0] },
      { type: 'group', at: fundus(G.disc.x, 0), rot: [0, discTilt, 0], children: [
        { type: 'disc', r: G.disc.r, at: [0, 0, 0.002], mat: 'nerve' }, { type: 'disc', r: 0.012, at: [0, 0, 0.003], mat: 'valve' }] },
      { type: 'group', at: fundus(-0.02, 0), children: [
        { type: 'disc', r: 0.028, at: [0, 0, 0.002], mat: 'muscle' }, { type: 'disc', r: 0.008, at: [0, 0, 0.003], mat: 'cast_iron' }] },
      ...arcades.flatMap((a) => [arcade(a, false), arcade(a, true)])]) },
    does: 'The light-sensing layer that turns the image into nerve signals.',
    facts: ['Rods handle dim light; cones handle colour and fine detail.', 'The macula, with the fovea at its centre, gives sharp central vision.', 'The optic disc has no light sensors, which creates your blind spot.'] },
  { id: 'optic_nerve', name: 'Optic nerve', center: C.nerve, pull: [0, 0, -1.4], color: '#fff1c4', mat: 'nerve',
    shape: { kind: 'assembly', prims: at(C.nerve, [
      { type: 'tube', r: 0.085, pts: nervePath, mat: 'sclera' },
      { type: 'tube', r: 0.07, pts: [...nervePath.slice(1), [0.205, 0, -0.9]] },
      { type: 'group', at: [0.205, 0, -0.9], rot: [0, 180 + Math.atan2(0.005, 0.04) * DEG, 0], children: [
        { type: 'disc', r: 0.07 }, { type: 'disc', r: 0.012, at: [0, 0, 0.001], mat: 'vessel_red' }] }]) },
    does: 'Carries signals from the retina to the brain.',
    facts: ['It holds about a million nerve fibres.', 'It leaves the eye slightly toward the nose, not dead centre.', 'Glaucoma damages it, often linked to high pressure inside the eye.'] },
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
  credit: 'Original generated model of a right eye; proportions approximate.',
  parts,
};
