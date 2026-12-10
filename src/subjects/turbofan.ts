import type { MaterialKey, Part, Prim, Subject, Vec3 } from './types';

/**
 * A generic two-spool, high-bypass turbofan, built entirely from primitives (original geometry).
 * Axis runs along z with the fan at the front (+z). Scale model, about 30 in long. Units are inches.
 */
const T = {
  fan: { blades: 18, radius: 3.95, length: 4.3, twist: 35 },
  lpc: { blades: 24, radius: 2.55, length: 1.1, rows: [-0.8, 0, 0.8] },
  hpc: { blades: 28, stages: 6, tipFront: 2.1, tipBack: 1.5, hubFront: 1.55, hubBack: 1.25, pitch: 0.75 },
  hpt: { blades: 36, radius: 1.85, length: 0.8, rows: [0.25, -0.25] },
  lpt: { blades: 36, stages: 4, hub: 1.9, tipFront: 2.6, tipBack: 3.1, pitch: 0.8 },
  lpRate: 1, hpRate: 1.8,
};

/** Drum or disc along the engine axis. */
const axial = (r: number, h: number, at: Vec3 = [0, 0, 0], extra: Partial<Prim> = {}): Prim =>
  ({ type: 'cyl', r, h, at, rot: [90, 0, 0], ...extra } as Prim);

/** A row of n blades at mid-radius `radius`, each a twisted box pointing outward. */
const row = (n: number, radius: number, size: Vec3, twist: number, z = 0, mat?: MaterialKey): Prim[] =>
  Array.from({ length: n }, (_, i): Prim => ({
    type: 'group', at: [0, 0, z], rot: [0, 0, (i / n) * 360],
    children: [{ type: 'box', size, at: [0, radius, 0], rot: [0, twist, 0], ...(mat ? { mat } : {}) }],
  }));

const spin = (rate: number, children: Prim[], at: Vec3 = [0, 0, 0]): Prim => ({ type: 'group', at, motion: { spin: { axis: 'z', rate } }, children });

const fan: Prim[] = [spin(T.lpRate, [
  axial(1.7, 2.4, [0, 0, 1.6], { r2: 0.08, mat: 'chrome' }),
  axial(1.8, 1.0),
  ...row(T.fan.blades, T.fan.radius, [1.0, T.fan.length, 0.12], T.fan.twist),
])];

const lpc: Prim[] = [spin(T.lpRate, [
  axial(2.0, 2.6),
  ...T.lpc.rows.flatMap((z) => row(T.lpc.blades, T.lpc.radius, [0.35, T.lpc.length, 0.08], 30, z)),
])];

const hpc: Prim[] = [spin(T.hpRate, [
  axial(T.hpc.hubBack, T.hpc.stages * T.hpc.pitch + 0.4, [0, 0, 0], { r2: T.hpc.hubFront }),
  ...Array.from({ length: T.hpc.stages }, (_, k) => {
    const f = k / (T.hpc.stages - 1);
    const tip = T.hpc.tipFront + (T.hpc.tipBack - T.hpc.tipFront) * f;
    const hub = T.hpc.hubFront + (T.hpc.hubBack - T.hpc.hubFront) * f;
    return row(T.hpc.blades, (tip + hub) / 2, [0.25, tip - hub, 0.07], 35, 1.9 - k * T.hpc.pitch);
  }).flat(),
])];

const combustor: Prim[] = [
  { type: 'torus', r: 1.9, tube: 0.5 },
  axial(2.5, 1.8, [0, 0, 0], { open: true, mat: 'steel' }),
  ...Array.from({ length: 12 }, (_, i): Prim => ({
    type: 'group', rot: [0, 0, (i / 12) * 360],
    children: [axial(0.08, 0.6, [0, 1.9, 0.8], { mat: 'chrome' })],
  })),
];

const hpt: Prim[] = [spin(T.hpRate, [
  axial(1.4, 1.0),
  ...T.hpt.rows.flatMap((z) => row(T.hpt.blades, T.hpt.radius, [0.28, T.hpt.length, 0.1], -40, z)),
])];

const lpt: Prim[] = [spin(T.lpRate, [
  axial(T.lpt.hub, T.lpt.stages * T.lpt.pitch, [0, 0, 0], { mat: 'steel' }),
  ...Array.from({ length: T.lpt.stages }, (_, k) => {
    const tip = T.lpt.tipFront + ((T.lpt.tipBack - T.lpt.tipFront) * k) / (T.lpt.stages - 1);
    return row(T.lpt.blades, (T.lpt.hub + tip) / 2, [0.28, tip - T.lpt.hub, 0.08], -35, 1.2 - k * T.lpt.pitch);
  }).flat(),
])];

const shafts: Prim[] = [
  spin(T.lpRate, [axial(0.35, 18, [0, 0, 0], { mat: 'chrome' })], [0, 0, 2]),
  spin(T.hpRate, [axial(0.7, 6.5, [0, 0, 0], { open: true, mat: 'steel' })], [0, 0, 0.1]),
];

const nozzle: Prim[] = [
  axial(2.4, 3.2, [0, 0, 0], { r2: 3.3, open: true, mat: 'titanium' }),
  axial(0.05, 3.0, [0, 0, -1.2], { r2: 1.5, mat: 'heat_iron' }),
];

const nacelle: Prim[] = [
  axial(7.2, 14, [0, 0, 0], { open: true }),
  { type: 'torus', r: 7.05, tube: 0.4, at: [0, 0, 7] },
  { type: 'torus', r: 6.9, tube: 0.12, at: [0, 0, 5.4], mat: 'black' },
];

const parts: Part[] = [
  { id: 'nacelle', name: 'Nacelle (fan cowl)', center: [0, 0, 5], pull: [0, 1.3, 0], shape: { kind: 'assembly', prims: nacelle }, color: '#9fc4ff', mat: 'aluminum',
    does: 'The streamlined housing that guides air into the fan and around the engine.',
    facts: ['Its lip is shaped to feed the fan smooth air even at low speed.', 'Thrust reversers in it redirect air forward to help slow the plane after landing.', 'Sound-absorbing liners inside cut fan noise.'] },
  { id: 'fan', name: 'Fan', center: [0, 0, 11], pull: [0, 0, 1.6], shape: { kind: 'assembly', prims: fan }, color: '#7fd1ff', mat: 'titanium',
    does: 'Pushes the huge stream of "bypass" air that flows around the core.',
    facts: ['On big airliners, most of the thrust comes from bypass air, not the core.', 'Blade tips can move faster than the speed of sound.', 'Modern fan blades are often carbon-fiber composite or hollow titanium.'] },
  { id: 'lpc', name: 'Low-pressure compressor', center: [0, 0, 8.2], pull: [0, 0, 1.1], shape: { kind: 'assembly', prims: lpc }, color: '#c9b8ff', mat: 'titanium',
    does: 'Gives the air headed into the core its first squeeze.',
    facts: ['It spins on the same shaft as the fan.', 'It\'s also called the booster.', 'Only a small share of the incoming air goes into the core.'] },
  { id: 'hpc', name: 'High-pressure compressor', center: [0, 0, 4.6], pull: [0, 0, 0.6], shape: { kind: 'assembly', prims: hpc }, color: '#ffd23f', mat: 'titanium',
    does: 'Squeezes the core air to dozens of times outside pressure.',
    facts: ['Each stage of spinning blades and fixed vanes adds a little more pressure.', 'Overall pressure ratios on modern engines exceed 40 to 1.', 'Squeezing heats the air to several hundred degrees before any fuel burns.'] },
  { id: 'combustor', name: 'Combustor', center: [0, 0, 1.3], pull: [0, 0, 0], shape: { kind: 'assembly', prims: combustor }, color: '#ff9f6b', mat: 'heat_iron',
    does: 'Burns fuel continuously in the compressed air.',
    facts: ['The flame is hotter than the melting point of the metal around it.', 'A ring of fuel nozzles sprays a fine mist.', 'Films of cooling air keep the liner walls from melting.'] },
  { id: 'hpt', name: 'High-pressure turbine', center: [0, 0, -0.4], pull: [0, 0, -0.6], shape: { kind: 'assembly', prims: hpt }, color: '#ffb36b', mat: 'nickel',
    does: 'Takes energy from the hot gas to drive the high-pressure compressor.',
    facts: ['Its blades run in gas hotter than their own melting point, cooled by air channels inside them.', 'Many are grown as single crystals of nickel alloy.', 'It shares the inner, faster shaft with the high-pressure compressor.'] },
  { id: 'lpt', name: 'Low-pressure turbine', center: [0, 0, -3.0], pull: [0, 0, -1.1], shape: { kind: 'assembly', prims: lpt }, color: '#e8d27a', mat: 'nickel',
    does: 'Takes more energy from the gas to drive the fan.',
    facts: ['It\'s linked to the fan by the long inner shaft.', 'It has more stages because the gas has cooled and slowed.', 'Geared turbofans add a gearbox so fan and turbine can each spin at their best speed.'] },
  { id: 'shafts', name: 'Shafts', center: [0, 0, 2], pull: [0, -1, 0], shape: { kind: 'assembly', prims: shafts }, color: '#e0e0e0', mat: 'steel',
    does: 'Connect each turbine to the compressor it drives.',
    facts: ['The low-pressure shaft runs inside the high-pressure one.', 'The two spin at different speeds.', 'That layout is why it\'s called a "two-spool" engine.'] },
  { id: 'nozzle', name: 'Exhaust nozzle & cone', center: [0, 0, -6.4], pull: [0, 0, -1.6], shape: { kind: 'assembly', prims: nozzle }, color: '#ffa07a', mat: 'titanium',
    does: 'Shapes the hot core exhaust into a jet as it leaves the engine.',
    facts: ['The core exhaust adds the rest of the thrust.', 'The cone in the middle is the exhaust plug, or tail cone.', 'Its shape is tuned for efficient, quieter flow.'] },
];

export const turbofan: Subject = {
  id: 'turbofan',
  title: 'Jet Engine',
  tagline: 'Turbofan, fan to exhaust cone',
  blurb: 'Pull it apart, tap a part, or spin it up.',
  origin: [0, 0, 0],
  explode: { min: 0, max: 8 },
  look: { base: '#cccccc', tint: 0, sulcusDarken: 0, opacity: 1 },
  view: { dir: [1, 0.45, 0.6], run: { label: 'Spin up', speed: 6 } },
  credit: 'Original generated model of a generic two-spool turbofan; not any specific engine.',
  parts,
};
