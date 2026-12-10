import type { Part, Prim, Subject, Vec3 } from './types';

/**
 * A generic inline-4, DOHC, built entirely from primitives (original geometry, no outside assets).
 * Crank axis runs along x; y is up; intake on +z, exhaust on -z. Units are inches.
 */
const E = {
  cylinders: 4, pitch: 3.6, bore: 1.75, stroke: 1.1,
  /** Crank phase per cylinder (flat-plane I4: 1 and 4 together, 2 and 3 opposite). */
  phase: [0, Math.PI, Math.PI, 0],
  /** Cam lobe angle per cylinder, degrees, from firing order 1-3-4-2. */
  lobe: [0, 270, 90, 180],
  crankY: -3.5, deckY: 5, headY: 6.95, camY: 9.05, camZ: 1.9, rodLength: 4.9,
};
const X = Array.from({ length: E.cylinders }, (_, i) => (i - (E.cylinders - 1) / 2) * E.pitch);
const along = (r: number, h: number, at: Vec3, extra: Partial<Prim> = {}): Prim => ({ type: 'cyl', r, h, at, rot: [0, 0, 90], ...extra } as Prim);
const ring = (n: number, radius: number, make: (y: number, z: number, deg: number) => Prim): Prim[] =>
  Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return make(Math.cos(a) * radius, Math.sin(a) * radius, (a * 180) / Math.PI); });

const block: Prim[] = [
  { type: 'box', size: [18, 10, 9], round: 0.35 },
  ...X.map((x): Prim => ({ type: 'cyl', r: E.bore, h: 0.08, at: [x, 5.0, 0], mat: 'black' })),
  ...[-7.2, -3.6, 0, 3.6, 7.2].flatMap((x) => [1, -1].map((s): Prim => ({ type: 'box', size: [0.35, 8.5, 0.35], round: 0.1, at: [x, -0.4, s * 4.62] }))),
  ...X.flatMap((x) => [1, -1].map((s): Prim => ({ type: 'cyl', r: 0.55, h: 0.15, at: [x, -1, s * 4.55], rot: [90, 0, 0], mat: 'copper' }))),
  ...[-8.4, -5.4, -1.8, 1.8, 5.4, 8.4].flatMap((x) => [1, -1].map((s): Prim => ({ type: 'cyl', r: 0.22, h: 0.12, at: [x, 5.02, s * 3.95], mat: 'steel' }))),
];

const cam = (z: number, exhaustOffset: number): Prim => ({
  type: 'group', at: [0, 0, z], motion: { spin: { axis: 'x', rate: 0.5 } },
  children: [
    along(0.42, 18.4, [0, 0, 0]),
    ...X.flatMap((x, i) => [-0.7, 0.7].map((dx): Prim => ({
      type: 'group', at: [x + dx, 0, 0], rot: [E.lobe[i]! + exhaustOffset, 0, 0],
      children: [{ type: 'sphere', r: 0.62, scale: [0.32, 1.25, 0.9], at: [0, 0.18, 0] }],
    }))),
    ...[-7.2, -3.6, 0, 3.6, 7.2].map((x) => along(0.55, 0.5, [x, 0, 0], { mat: 'chrome' })),
  ],
});

const crank: Prim = {
  type: 'group', motion: { spin: { axis: 'x', rate: 1 } },
  children: [
    along(0.85, 17, [0, 0, 0]),
    along(0.6, 1.5, [-9.2, 0, 0]),
    along(1.8, 0.4, [8.8, 0, 0]),
    ...X.flatMap((x, i) => {
      const s = Math.cos(E.phase[i]!);
      return [
        along(0.75, 1.25, [x, s * E.stroke, 0], { mat: 'chrome' }),
        ...[-0.85, 0.85].flatMap((dx): Prim[] => [
          { type: 'box', size: [0.45, 2.6, 1.9], round: 0.2, at: [x + dx, s * 0.55, 0] },
          { type: 'box', size: [0.45, 2.1, 3.4], round: 0.35, at: [x + dx, -s * 1.25, 0] },
        ]),
      ];
    }),
  ],
};

const piston = (x: number, phase: number): Prim => ({
  type: 'group', at: [x, 0, 0], motion: { strokes: [{ axis: 'y', amp: E.stroke, rate: 1, phase }] },
  children: [
    { type: 'cyl', r: 1.7, h: 2.1 },
    { type: 'cyl', r: 1.3, h: 0.04, at: [0, 1.06, 0], mat: 'cast_iron' },
    ...[0.75, 0.55, 0.35].map((y): Prim => ({ type: 'torus', r: 1.7, tube: 0.045, at: [0, y, 0], rot: [90, 0, 0], mat: 'steel' })),
    { type: 'cyl', r: 0.32, h: 3.0, at: [0, -0.5, 0], rot: [90, 0, 0], mat: 'steel' },
  ],
});

const rodSwing = Math.asin(E.stroke / E.rodLength);
const rod = (x: number, phase: number): Prim => ({
  type: 'group', at: [x, 0, 0],
  motion: {
    strokes: [{ axis: 'y', amp: E.stroke, rate: 1, phase }, { axis: 'z', amp: E.stroke / 2, rate: 1, phase: phase - Math.PI / 2 }],
    swing: { axis: 'x', amp: -rodSwing, rate: 1, phase: phase - Math.PI / 2 },
  },
  children: [
    { type: 'box', size: [0.45, 4.0, 0.8], round: 0.15 },
    along(0.95, 0.8, [0, -E.rodLength / 2, 0]),
    along(0.5, 0.7, [0, E.rodLength / 2, 0]),
    ...[-0.6, 0.6].map((z): Prim => ({ type: 'cyl', r: 0.13, h: 2.4, at: [0, -E.rodLength / 2, z], mat: 'chrome' })),
  ],
});

const camRel = E.camY - 2.3, crankRel = E.crankY - 2.3;
const timing: Prim[] = [
  ...[1, -1].map((s): Prim => ({ type: 'group', at: [0, camRel, s * E.camZ], motion: { spin: { axis: 'x', rate: 0.5 } },
    children: [along(1.7, 0.6, [0, 0, 0], { mat: 'cast_iron' }), along(0.4, 0.8, [0, 0, 0], { mat: 'chrome' }),
      ...ring(5, 1.0, (y, z): Prim => ({ type: 'cyl', r: 0.3, h: 0.7, at: [0, y, z], rot: [0, 0, 90], mat: 'black' }))] })),
  { type: 'group', at: [0, crankRel, 0], motion: { spin: { axis: 'x', rate: 1 } }, children: [along(0.9, 0.6, [0, 0, 0], { mat: 'cast_iron' }), along(0.3, 0.8, [0, 0, 0], { mat: 'chrome' })] },
  { type: 'group', at: [0, 2.0, 2.6], children: [along(0.55, 0.6, [0, 0, 0], { mat: 'steel' })] },
  { type: 'tube', r: 0.11, closed: true, mat: 'rubber', pts: [
    [0, camRel + 1.75, -E.camZ], [0, camRel + 1.75, E.camZ], [0, camRel, E.camZ + 1.75], [0, 2.0, 2.6 + 0.6],
    [0, crankRel, 0.95], [0, crankRel - 0.95, 0], [0, crankRel, -0.95], [0, camRel, -E.camZ - 1.75]] },
];

const flywheel: Prim = {
  type: 'group', motion: { spin: { axis: 'x', rate: 1 } },
  children: [
    along(5.2, 0.7, [0, 0, 0], { mat: 'steel' }),
    along(4.0, 0.02, [0.36, 0, 0], { mat: 'chrome' }),
    { type: 'torus', r: 5.3, tube: 0.22, rot: [0, 90, 0], mat: 'cast_iron' },
    ...ring(60, 5.52, (y, z, deg): Prim => ({ type: 'box', size: [0.4, 0.3, 0.26], at: [0, y, z], rot: [deg, 0, 0], mat: 'cast_iron' })),
    ...ring(6, 1.2, (y, z): Prim => along(0.18, 0.2, [-0.42, y, z], { mat: 'chrome' })),
  ],
};

const intake: Prim[] = [
  along(1.55, 15, [0, 2.4, 1.4]),
  ...X.map((x): Prim => ({ type: 'tube', r: 0.62, pts: [[x, 2.4, 1.0], [x, 3.5, -0.6], [x, 2.5, -2.6], [x, 1.85, -4.0]] })),
  { type: 'box', size: [17, 1.6, 0.3], round: 0.08, at: [0, 1.85, -4.0] },
  along(1.2, 1.4, [-8.2, 2.4, 1.4]),
  along(1.25, 0.6, [-9.2, 2.4, 1.4], { mat: 'black' }),
  { type: 'box', size: [0.2, 1.0, 0.6], at: [-8.2, 2.4, 2.75], mat: 'black' },
];

const exhaust: Prim[] = [
  { type: 'box', size: [17, 1.5, 0.3], round: 0.08, at: [0, 2.45, 2.95] },
  ...X.map((x): Prim => ({ type: 'tube', r: 0.55, pts: [[x, 2.45, 2.85], [x, 2.1, 1.5], [x * 0.55 + 0.9, 0, 0.3], [2.0, -1.8, -0.2]] })),
  { type: 'cyl', r: 1.0, h: 2.2, at: [2, -2.9, -0.3] },
  { type: 'cyl', r: 0.8, h: 3.0, at: [2, -5.3, -0.3] },
  { type: 'cyl', r: 0.22, h: 1.0, at: [2.95, -2.7, -0.3], rot: [0, 0, 70], mat: 'steel' },
];

const parts: Part[] = [
  { id: 'block', name: 'Engine block', center: [0, 0, 0], pull: [0, 0, 0], shape: { kind: 'assembly', prims: block }, color: '#7fb0ff', mat: 'aluminum',
    does: 'The engine\'s backbone: holds the cylinders, the crankshaft and the coolant and oil passages.',
    facts: ['Coolant flows through water jackets cast around the cylinders.', 'The copper discs are core plugs ("freeze plugs") sealing holes left by casting.', 'Cylinder bores are machined round to within a few ten-thousandths of an inch.'] },
  { id: 'gasket', name: 'Head gasket', center: [0, 5.12, 0], pull: [0, 0.6, 0], shape: { kind: 'assembly', prims: [
    { type: 'box', size: [17.9, 0.12, 8.9] }, ...X.map((x): Prim => ({ type: 'torus', r: 1.85, tube: 0.07, at: [x, 0, 0], rot: [90, 0, 0], mat: 'copper' })),
    ...X.map((x): Prim => ({ type: 'cyl', r: E.bore, h: 0.13, at: [x, 0, 0], mat: 'black' }))] }, color: '#ffb36b', mat: 'steel',
    does: 'Seals the joint between block and head, keeping combustion pressure, coolant and oil apart.',
    facts: ['It must hold back combustion pressure, coolant and oil all at once.', 'A failed one can let coolant leak into the oil or cylinders.', 'Modern ones are usually multi-layer steel (MLS).'] },
  { id: 'head', name: 'Cylinder head', center: [0, E.headY, 0], pull: [0, 1.25, 0], shape: { kind: 'assembly', prims: [
    { type: 'box', size: [18, 3.5, 9], round: 0.3 },
    ...X.flatMap((x) => [1, -1].map((s): Prim => ({ type: 'box', size: [1.4, 1, 0.2], at: [x, 0.1, s * 4.55], mat: 'black' }))),
    ...X.map((x): Prim => ({ type: 'cyl', r: 0.55, h: 0.1, at: [x, 1.76, 0], mat: 'black' }))] }, color: '#7fd1ff', mat: 'aluminum',
    does: 'Caps the cylinders and holds the valves, ports and spark plugs: the top of each combustion chamber.',
    facts: ['Intake ports on one side, exhaust on the other: a "crossflow" head.', 'Valves open and close the ports, pushed by the camshafts.', 'Usually aluminum, which carries heat away quickly.'] },
  { id: 'camshafts', name: 'Camshafts', center: [0, E.camY, 0], pull: [0, 1.9, 0], shape: { kind: 'assembly', prims: [cam(E.camZ, 0), cam(-E.camZ, 100)] }, color: '#c9b8ff', mat: 'steel',
    does: 'Open each valve at exactly the right moment, and for exactly the right time.',
    facts: ['They turn at half the crankshaft\'s speed: one turn per four-stroke cycle.', 'Two cams (DOHC): one for the intake valves, one for the exhaust.', 'Lobe shape sets how far and how long each valve opens.'] },
  { id: 'valve_cover', name: 'Valve cover', center: [0, 10.55, 0], pull: [0, 2.6, 0], shape: { kind: 'assembly', prims: [
    { type: 'box', size: [17.6, 1.5, 8.2], round: 0.5 },
    ...[1, -1].map((s): Prim => ({ type: 'box', size: [15, 0.2, 0.5], round: 0.1, at: [0, 0.8, s * 3.3] })),
    { type: 'box', size: [3, 0.05, 1], round: 0.02, at: [0, 0.77, 2.1], mat: 'chrome' },
    { type: 'cyl', r: 0.85, h: 0.45, at: [-7.4, 0.95, 2.0], mat: 'black' },
    ...X.map((x): Prim => ({ type: 'cyl', r: 0.55, h: 0.1, at: [x, 0.76, 0], mat: 'black' }))] }, color: '#ff7a7a', mat: 'red_paint',
    does: 'Seals the top of the head, keeping oil in around the camshafts and valves.',
    facts: ['The oil filler cap usually sits here.', 'A leaking cover gasket is one of the most common oil leaks.', 'It\'s the most visible part of the engine, so it\'s often painted or branded.'] },
  { id: 'spark_plugs', name: 'Spark plugs', center: [0, 11.9, 0], pull: [0, 3.4, 0], shape: { kind: 'assembly', prims: X.map((x): Prim => ({ type: 'group', at: [x, 0, 0], children: [
    { type: 'cyl', r: 0.26, h: 1.5, mat: 'ceramic' }, { type: 'cyl', r: 0.1, h: 0.4, at: [0, 0.95, 0], mat: 'steel' },
    { type: 'cyl', r: 0.42, h: 0.35, seg: 6, at: [0, -0.9, 0], mat: 'steel' }, { type: 'cyl', r: 0.25, h: 0.6, at: [0, -1.4, 0], mat: 'steel' }] })) },
    color: '#fff1a8', mat: 'ceramic',
    does: 'Fire a spark that ignites the compressed air-fuel mixture.',
    facts: ['The spark jumps a gap of roughly a millimetre.', 'Each plug fires once every two crankshaft turns.', 'The ceramic insulator keeps tens of thousands of volts from shorting to the engine.'] },
  { id: 'pistons', name: 'Pistons', center: [0, 3.0, 0], pull: [0, 0.85, 0], shape: { kind: 'assembly', prims: X.map((x, i) => piston(x, E.phase[i]!)) }, color: '#9be3c3', mat: 'aluminum',
    does: 'Get pushed down by burning fuel, turning pressure into motion.',
    facts: ['Rings seal against the cylinder wall and scrape oil off it.', 'Four strokes: intake, compression, power, exhaust.', 'In an inline-4, pistons 1 and 4 move together, as do 2 and 3.'] },
  { id: 'rods', name: 'Connecting rods', center: [0, 0.05, 0], pull: [0, 0.4, 0], shape: { kind: 'assembly', prims: X.map((x, i) => rod(x, E.phase[i]!)) }, color: '#b0c4de', mat: 'steel',
    does: 'Link each piston to the crankshaft, turning up-and-down motion into rotation.',
    facts: ['The big end clamps around the crank pin on bearing shells.', 'The small end pivots on the piston\'s wrist pin.', 'They\'re stretched and squeezed thousands of times a minute.'] },
  { id: 'crankshaft', name: 'Crankshaft', center: [0, E.crankY, 0], pull: [0, -1.0, 0], shape: { kind: 'assembly', prims: [crank] }, color: '#ffd23f', mat: 'steel',
    does: 'Turns the pistons\' push into spinning torque that drives the car.',
    facts: ['Counterweights balance the throws so it spins smoothly.', 'A common inline-4 firing order is 1-3-4-2.', 'It spins on main bearings fed by pressurized oil.'] },
  { id: 'timing', name: 'Timing belt & pulleys', center: [-9.9, 2.3, 0], pull: [-1.2, 0, 0], shape: { kind: 'assembly', prims: timing }, color: '#9fd8ff', mat: 'steel',
    does: 'Keeps the camshafts in step with the crankshaft.',
    facts: ['Cam pulleys are twice the crank pulley\'s size, so the cams turn at half speed.', 'Some engines use a chain instead of a belt.', 'If the belt snaps on an "interference" engine, pistons can hit the valves.'] },
  { id: 'flywheel', name: 'Flywheel', center: [9.75, E.crankY, 0], pull: [1.4, 0, 0], shape: { kind: 'assembly', prims: [flywheel] }, color: '#e0e0e0', mat: 'steel',
    does: 'Smooths out the power pulses and connects the engine to the clutch.',
    facts: ['Its heavy rim stores energy between firing strokes.', 'The toothed ring gear is where the starter motor engages.', 'Automatics use a lighter "flexplate" instead.'] },
  { id: 'oil_pan', name: 'Oil pan', center: [0, -6.6, 0], pull: [0, -1.9, 0], shape: { kind: 'assembly', prims: [
    { type: 'box', size: [17, 3, 8.3], round: 0.5 }, { type: 'box', size: [18, 0.25, 9], round: 0.05, at: [0, 1.45, 0] },
    { type: 'box', size: [7, 1.5, 7], round: 0.4, at: [3, -1.9, 0] }, { type: 'cyl', r: 0.35, h: 0.4, at: [5.5, -2.75, 0], mat: 'steel' }] }, color: '#8fa3b8', mat: 'black',
    does: 'Holds the engine\'s oil under the crankshaft.',
    facts: ['The oil pump draws from it through a pickup screen.', 'The drain plug sits at the lowest point for oil changes.', 'Some race engines use a "dry sump" with a separate oil tank.'] },
  { id: 'intake', name: 'Intake manifold', center: [0, 5.2, 8.6], pull: [0, 0, 1.2], shape: { kind: 'assembly', prims: intake }, color: '#7fb0ff', mat: 'aluminum',
    does: 'Shares incoming air evenly between the cylinders.',
    facts: ['The throttle body at its inlet controls how much air gets in.', 'Runner length is tuned to boost airflow at certain engine speeds.', 'Fuel injectors often spray into the runners near the head.'] },
  { id: 'exhaust', name: 'Exhaust manifold', center: [0, 4.6, -7.4], pull: [0, 0, -1.3], shape: { kind: 'assembly', prims: exhaust }, color: '#ff9f6b', mat: 'heat_iron',
    does: 'Collects hot exhaust gas from each cylinder and sends it down the exhaust.',
    facts: ['Under hard load it can glow red hot.', 'The pipes merge into a collector, then the rest of the exhaust.', 'An oxygen sensor here tells the engine computer how rich the mixture is.'] },
  { id: 'oil_filter', name: 'Oil filter', center: [3.5, -2.2, 6.2], pull: [0.3, -0.6, 1.0], shape: { kind: 'assembly', prims: [
    { type: 'cyl', r: 1.45, h: 3.2, rot: [90, 0, 0] }, { type: 'cyl', r: 1.48, h: 0.25, at: [0, 0, -1.6], rot: [90, 0, 0], mat: 'steel' },
    ...[0.6, 0, -0.6].map((z): Prim => ({ type: 'torus', r: 1.47, tube: 0.04, at: [0, 0, z], mat: 'blue_paint' }))] }, color: '#7fb0ff', mat: 'blue_paint',
    does: 'Cleans the oil before it reaches the bearings.',
    facts: ['Pleated paper or synthetic media traps grit and metal.', 'It\'s usually replaced at every oil change.', 'An anti-drainback valve keeps it full when the engine is off.'] },
];

export const engine: Subject = {
  id: 'engine',
  title: 'Car Engine',
  tagline: 'Inline-4, from block to spark plugs',
  blurb: 'Pull it apart, tap a part, or run it to see it move.',
  origin: [0, 0, 0],
  explode: { min: 0, max: 10 },
  look: { base: '#cccccc', tint: 0, sulcusDarken: 0, opacity: 1 },
  view: { dir: [0.95, 0.6, 1.05], run: { label: 'Run', speed: 5 } },
  credit: 'Original generated model of a generic inline-4; not any specific make.',
  parts,
};
