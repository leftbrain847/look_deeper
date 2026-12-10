import type { Part, Prim, Subject, Vec3 } from './types';

/**
 * A generic mechanical wristwatch built from primitives (original geometry, no outside assets).
 * Real size in inches (case about 1.6 in across); the dial faces +z.
 */
const W = { caseR: 0.8, dialR: 0.7, movementZ: -0.05 };

/** Points around a circle in the XY plane (the dial plane). */
const ring = (n: number, r: number, make: (x: number, y: number, deg: number) => Prim): Prim[] =>
  Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return make(Math.cos(a) * r, Math.sin(a) * r, (a * 180) / Math.PI); });

/** A toothed wheel lying in the dial plane: thin disc, teeth around the rim, an arbor and a ruby jewel. */
const wheel = (r: number, teeth: number, mat: Prim['mat'] = 'brass', jewel = true): Prim[] => [
  { type: 'cyl', r, h: 0.02, rot: [90, 0, 0], mat },
  ...ring(teeth, r + 0.012, (x, y, deg): Prim => ({ type: 'box', size: [0.024, Math.min(0.03, (2 * Math.PI * r) / teeth * 0.5), 0.02], at: [x, y, 0], rot: [0, 0, deg], mat })),
  { type: 'cyl', r: 0.025, h: 0.08, rot: [90, 0, 0], mat: 'steel' },
  ...(jewel ? [{ type: 'sphere', r: 0.022, at: [0, 0, 0.045], mat: 'ruby' } as Prim] : []),
];

const spinning = (at: Vec3, rate: number, children: Prim[]): Prim => ({ type: 'group', at, motion: { spin: { axis: 'z', rate } }, children });

const hand = (len: number, width: number, z: number, rate: number, mat: Prim['mat']): Prim =>
  spinning([0, 0, z], rate, [{ type: 'box', size: [width, len, 0.008], at: [0, len / 2 - 0.06, 0], mat }]);

const hairspring: Vec3[] = Array.from({ length: 40 }, (_, i) => {
  const t = i / 39, a = t * Math.PI * 7;
  const r = 0.03 + 0.11 * t;
  return [Math.cos(a) * r, Math.sin(a) * r, 0.02];
});

const parts: Part[] = [
  { id: 'crystal', name: 'Crystal', center: [0, 0, 0.26], pull: [0, 0, 2.2], color: '#cfe8ff', mat: 'glass',
    shape: { kind: 'assembly', prims: [{ type: 'cyl', r: 0.72, h: 0.04, rot: [90, 0, 0] }] },
    does: 'Protects the dial and hands; on good watches it is synthetic sapphire.',
    facts: ['Sapphire crystal is second only to diamond in scratch resistance.', 'It is often anti-reflective coated so the dial reads clearly.', 'Older watches used acrylic, which scratches but can be polished out.'] },
  { id: 'hands', name: 'Hands', center: [0, 0, 0.18], pull: [0, 0, 1.6], color: '#ffffff', mat: 'chrome',
    shape: { kind: 'assembly', prims: [
      hand(0.36, 0.04, 0, -1 / 144, 'chrome'),
      hand(0.52, 0.03, 0.012, -1 / 12, 'chrome'),
      hand(0.62, 0.012, 0.024, -1, 'red_paint'),
      { type: 'cyl', r: 0.04, h: 0.04, at: [0, 0, 0.03], rot: [90, 0, 0], mat: 'chrome' },
    ] },
    does: 'Show the hours, minutes and seconds, driven by the gear train through the dial.',
    facts: ['The minute hand turns 12 times for every turn of the hour hand.', 'A small set of "motion works" gears under the dial links them.', 'Luminous paint on the hands makes them readable in the dark.'] },
  { id: 'dial', name: 'Dial', center: [0, 0, 0.14], pull: [0, 0, 1.1], color: '#fff6d8', mat: 'dial',
    shape: { kind: 'assembly', prims: [
      { type: 'cyl', r: W.dialR, h: 0.02, rot: [90, 0, 0] },
      ...ring(12, 0.6, (x, y, deg): Prim => ({ type: 'box', size: [0.12, 0.03, 0.015], at: [x, y, 0.015], rot: [0, 0, deg], mat: 'chrome' })),
    ] },
    does: 'The face of the watch, carrying the hour markers.',
    facts: ['Hour markers are often made separately and applied by hand.', 'A hole in the centre lets the hand arbors pass through.', 'Some dials are enamel, fired in a kiln like pottery.'] },
  { id: 'case', name: 'Case', center: [0, 0, 0], pull: [0, 0, 0], color: '#b4b9c2', mat: 'steel',
    shape: { kind: 'assembly', prims: [
      { type: 'cyl', r: W.caseR, h: 0.34, rot: [90, 0, 0], open: true },
      { type: 'torus', r: 0.76, tube: 0.05, at: [0, 0, 0.2] },
      ...[1, -1].flatMap((sx) => [1, -1].map((sy): Prim => ({ type: 'box', size: [0.16, 0.32, 0.12], round: 0.04, at: [sx * 0.42, sy * 0.86, -0.02] }))),
    ] },
    does: 'Houses and seals the movement, and holds the strap.',
    facts: ['Gaskets at the crystal, back and crown keep water out.', 'The lugs hold the strap or bracelet.', 'Most are stainless steel; some are titanium or gold.'] },
  { id: 'crown', name: 'Crown & stem', center: [0.88, 0, 0], pull: [1.3, 0, 0], color: '#e0e0e0', mat: 'steel',
    shape: { kind: 'assembly', prims: [
      { type: 'cyl', r: 0.1, h: 0.12, rot: [0, 0, 90] },
      ...ring(16, 0.1, (y, z): Prim => ({ type: 'box', size: [0.12, 0.012, 0.012], at: [0, y, z] })),
      { type: 'cyl', r: 0.018, h: 0.45, at: [-0.28, 0, 0], rot: [0, 0, 90] },
    ] },
    does: 'Winds the mainspring and sets the time.',
    facts: ['Turning it winds; pulling it out switches to setting the hands.', 'The stem passes through the case into the movement.', 'Dive watches use screw-down crowns to keep water out.'] },
  { id: 'barrel', name: 'Mainspring barrel', center: [-0.3, 0.2, W.movementZ], pull: [-0.8, 0.6, -0.5], color: '#ffd23f', mat: 'brass',
    shape: { kind: 'assembly', prims: [spinning([0, 0, 0], -0.02, [...wheel(0.32, 60), { type: 'torus', r: 0.2, tube: 0.01, at: [0, 0, 0.015], mat: 'blued_steel' }])] },
    does: 'Holds the coiled mainspring: the watch\'s power store.',
    facts: ['A full wind typically runs the watch for about two days.', 'Its teeth drive the whole gear train.', 'Automatic watches wind it with a swinging weight called a rotor.'] },
  { id: 'gear_train', name: 'Gear train', center: [0.2, 0.15, W.movementZ], pull: [0.6, 0.6, -0.5], color: '#ffb36b', mat: 'brass',
    shape: { kind: 'assembly', prims: [
      spinning([-0.2, -0.15, 0], 0.1, wheel(0.24, 48)),
      spinning([0.12, -0.2, -0.02], 0.6, wheel(0.17, 40)),
      spinning([0.2, 0.18, 0], 1, wheel(0.15, 36)),
    ] },
    does: 'Passes the mainspring\'s power along at fixed ratios to the hands.',
    facts: ['The centre wheel turns once an hour and carries the minute hand.', 'Each wheel drives the next through a small gear called a pinion.', 'Ruby jewels act as low-friction bearings for the wheels.'] },
  { id: 'escapement', name: 'Escapement', center: [0.15, -0.4, W.movementZ], pull: [0.6, -0.8, -0.5], color: '#ff7a9a', mat: 'steel',
    shape: { kind: 'assembly', prims: [
      spinning([0.08, 0.02, 0], 3, [
        { type: 'cyl', r: 0.11, h: 0.015, rot: [90, 0, 0] },
        ...ring(15, 0.125, (x, y, deg): Prim => ({ type: 'box', size: [0.035, 0.015, 0.015], at: [x, y, 0], rot: [0, 0, deg + 30] })),
        { type: 'cyl', r: 0.02, h: 0.07, rot: [90, 0, 0] },
      ]),
      { type: 'group', at: [-0.12, -0.04, 0.02], motion: { swing: { axis: 'z', amp: 0.18, rate: 8, phase: 0 } }, children: [
        { type: 'box', size: [0.26, 0.03, 0.015], at: [0.05, 0, 0] },
        { type: 'box', size: [0.03, 0.1, 0.015], at: [0.14, 0.04, 0] },
        { type: 'sphere', r: 0.018, at: [0.16, 0.08, 0], mat: 'ruby' },
        { type: 'sphere', r: 0.018, at: [0.1, 0.06, 0], mat: 'ruby' },
      ] },
    ] },
    does: 'Lets the gear train advance in tiny, even steps.',
    facts: ['The pallet fork locks and releases the escape wheel one tooth at a time.', 'Each release gives the balance wheel a small push.', 'That lock-and-release is the watch\'s "tick".'] },
  { id: 'balance', name: 'Balance wheel', center: [-0.32, -0.32, W.movementZ], pull: [-0.8, -0.8, -0.5], color: '#9fd8ff', mat: 'brass',
    shape: { kind: 'assembly', prims: [
      { type: 'group', motion: { swing: { axis: 'z', amp: 1.6, rate: 8, phase: 0 } }, children: [
        { type: 'torus', r: 0.2, tube: 0.018 },
        ...[0, 60, 120].map((deg): Prim => ({ type: 'box', size: [0.4, 0.02, 0.012], rot: [0, 0, deg] })),
        ...ring(8, 0.2, (x, y): Prim => ({ type: 'sphere', r: 0.014, at: [x, y, 0.012], mat: 'chrome' })),
        { type: 'cyl', r: 0.02, h: 0.09, rot: [90, 0, 0], mat: 'steel' },
      ] },
      { type: 'tube', pts: hairspring, r: 0.004, mat: 'blued_steel' },
    ] },
    does: 'Swings back and forth at a steady rate: the watch\'s timekeeper.',
    facts: ['Many beat 28,800 times an hour, which is 4 swings each way per second.', 'The hairspring pulls it back to centre on every swing.', 'Temperature, magnetism and position can change its rate slightly.'] },
  { id: 'case_back', name: 'Case back', center: [0, 0, -0.2], pull: [0, 0, -1.8], color: '#b4b9c2', mat: 'steel',
    shape: { kind: 'assembly', prims: [
      { type: 'cyl', r: 0.76, h: 0.04, rot: [90, 0, 0] },
      { type: 'torus', r: 0.6, tube: 0.008, at: [0, 0, -0.022] },
      ...ring(6, 0.68, (x, y): Prim => ({ type: 'box', size: [0.06, 0.03, 0.02], at: [x, y, -0.025] })),
    ] },
    does: 'Seals the back of the case over the movement.',
    facts: ['Some are clear sapphire so you can watch the movement run.', 'Screw-down backs help keep water out.', 'It is often engraved with the model and serial number.'] },
];

export const watch: Subject = {
  id: 'watch',
  title: 'Mechanical Watch',
  tagline: 'From mainspring to hands',
  blurb: 'Pull it apart, tap a part, or let it tick.',
  origin: [0, 0, 0],
  explode: { min: 0, max: 1.5 },
  look: { base: '#cccccc', tint: 0, sulcusDarken: 0, opacity: 1 },
  view: { dir: [0.5, 0.35, 1], run: { label: 'Tick', speed: 1 } },
  credit: 'Original generated model of a generic mechanical watch; not any specific brand.',
  parts,
};
