import type { Part, Prim, Subject, Vec3 } from './types';

/**
 * A generic skateboard-style EV battery pack, built from primitives (original geometry, no outside assets).
 * x runs along the car (front at -x), y is up, z is across. Scale model, units are inches.
 */
const B = {
  modCols: [-15, -9, -3, 3, 9, 15], modRows: [6, -6],
  mod: [5.6, 2.2, 11] as Vec3, modY: 0.6,
  cellsPerModule: 10, detailed: 2,
  tray: [42, 28] as [number, number],
};

/** Rebase world-space prims so they sit around a part's own centre. */
const rel = (center: Vec3, prims: Prim[]): Prim[] => [{ type: 'group', at: [-center[0], -center[1], -center[2]], children: prims }];

const modules: Prim[] = B.modCols.flatMap((x, ci) => B.modRows.map((z, ri): Prim => {
  const detailed = ci * B.modRows.length + ri < B.detailed;
  const cellPitch = B.mod[2] / B.cellsPerModule;
  return {
    type: 'group', at: [x, B.modY, z], children: [
      { type: 'box', size: B.mod, round: 0.12, mat: 'black' },
      { type: 'box', size: [B.mod[0] - 0.3, 0.06, B.mod[2] - 0.3], at: [0, B.mod[1] / 2 + 0.01, 0], mat: 'aluminum' },
      ...(detailed
        ? Array.from({ length: B.cellsPerModule }, (_, k): Prim[] => {
            const cz = -B.mod[2] / 2 + cellPitch * (k + 0.5);
            return [
              { type: 'box', size: [B.mod[0] - 0.5, 0.25, cellPitch - 0.12], round: 0.04, at: [0, B.mod[1] / 2 + 0.16, cz], mat: 'blue_paint' },
              { type: 'cyl', r: 0.18, h: 0.2, at: [-1.6, B.mod[1] / 2 + 0.38, cz], mat: 'chrome' },
              { type: 'cyl', r: 0.18, h: 0.2, at: [1.6, B.mod[1] / 2 + 0.38, cz], mat: 'copper' },
            ];
          }).flat()
        : []),
    ],
  };
}));

const busbarY = B.modY + B.mod[1] / 2 + 0.55;
const busbars: Prim[] = [
  ...B.modRows.flatMap((z) => B.modCols.slice(0, -1).map((x): Prim => ({ type: 'box', size: [6.2, 0.12, 0.9], round: 0.03, at: [x + 3, busbarY, z + (z > 0 ? -3.5 : 3.5)] }))),
  { type: 'box', size: [0.9, 0.12, 12.9], round: 0.03, at: [15, busbarY, 0] },
  ...B.modRows.map((z): Prim => ({ type: 'box', size: [5, 0.12, 0.9], round: 0.03, at: [-17.5, busbarY, z + (z > 0 ? -3.5 : 3.5)] })),
];

const coolY = -0.95;
const cooling: Prim[] = [
  { type: 'box', size: [37, 0.3, 24.5], round: 0.08, mat: 'aluminum', at: [0, coolY, 0] },
  ...B.modRows.map((z): Prim => ({
    type: 'tube', r: 0.22, mat: 'blue_paint',
    pts: [[-18.6, coolY + 0.25, z + 4], [16, coolY + 0.25, z + 4], [17.5, coolY + 0.25, z + 2], [16, coolY + 0.25, z], [-16, coolY + 0.25, z],
      [-17.5, coolY + 0.25, z - 2], [-16, coolY + 0.25, z - 4], [16, coolY + 0.25, z - 4]],
  })),
  { type: 'cyl', r: 0.35, h: 2.5, at: [-19.6, coolY + 0.2, 2], rot: [0, 0, 90], mat: 'blue_paint' },
  { type: 'cyl', r: 0.35, h: 2.5, at: [-19.6, coolY + 0.2, -2], rot: [0, 0, 90], mat: 'blue_paint' },
];

const tray: Prim[] = [
  { type: 'box', size: [B.tray[0], 0.4, B.tray[1]], round: 0.1, at: [0, -1.5, 0] },
  ...[1, -1].map((s): Prim => ({ type: 'box', size: [B.tray[0], 2.8, 1.0], round: 0.15, at: [0, -0.3, s * (B.tray[1] / 2 - 0.5)] })),
  ...[1, -1].map((s): Prim => ({ type: 'box', size: [1.0, 2.8, B.tray[1]], round: 0.15, at: [s * (B.tray[0] / 2 - 0.5), -0.3, 0] })),
  ...[-12, -6, 0, 6, 12].map((x): Prim => ({ type: 'box', size: [0.35, 1.6, B.tray[1] - 2], at: [x, -0.5, 0] })),
  ...Array.from({ length: 8 }, (_, i): Prim => ({ type: 'cyl', r: 0.35, h: 0.3, at: [-18 + i * 5.15, 1.2, B.tray[1] / 2 + 0.1], rot: [90, 0, 0], mat: 'steel' })),
];

const lidY = 2.5;
const lid: Prim[] = [
  { type: 'box', size: [B.tray[0], 0.25, B.tray[1]], round: 0.1, at: [0, lidY, 0] },
  ...[-14, -7, 0, 7, 14].map((x): Prim => ({ type: 'box', size: [0.6, 0.18, B.tray[1] - 3], round: 0.06, at: [x, lidY + 0.2, 0] })),
  { type: 'box', size: [4, 0.04, 2], at: [12, lidY + 0.14, 8], mat: 'red_paint' },
];

const bmsC: Vec3 = [-19.3, 0.9, 7];
const bms: Prim[] = [
  { type: 'box', size: [2.2, 0.12, 6], at: bmsC, mat: 'black' },
  ...Array.from({ length: 6 }, (_, i): Prim => ({ type: 'box', size: [0.5, 0.12, 0.5], at: [bmsC[0] + (i % 2 ? 0.45 : -0.45), bmsC[1] + 0.12, bmsC[2] - 2 + Math.floor(i / 2) * 1.6], mat: 'cast_iron' })),
  { type: 'box', size: [0.8, 0.4, 1.2], at: [bmsC[0], bmsC[1] + 0.25, bmsC[2] + 2.4], mat: 'ceramic' },
  { type: 'tube', r: 0.06, mat: 'ceramic', pts: [[bmsC[0], bmsC[1] + 0.1, bmsC[2] - 3], [-17.5, 2.0, 4], [-15, 2.0, 2]] },
];

const jbC: Vec3 = [-19.3, 0.6, -6.5];
const junction: Prim[] = [
  { type: 'box', size: [2.4, 2.2, 6], round: 0.15, at: jbC, mat: 'black' },
  ...[-1.5, 0, 1.5].map((dz): Prim => ({ type: 'cyl', r: 0.45, h: 1.0, at: [jbC[0], jbC[1] + 1.4, jbC[2] + dz], mat: 'red_paint' })),
  { type: 'box', size: [1.6, 0.15, 4.6], at: [jbC[0] + 0.6, jbC[1] + 1.15, jbC[2]], mat: 'copper' },
];

const hvC: Vec3 = [-21.6, 0.2, 0];
const hv: Prim[] = [
  { type: 'cyl', r: 0.8, h: 1.6, at: [hvC[0], hvC[1], hvC[2] + 1.6], rot: [0, 0, 90], mat: 'red_paint' },
  { type: 'cyl', r: 0.8, h: 1.6, at: [hvC[0], hvC[1], hvC[2] - 1.6], rot: [0, 0, 90], mat: 'red_paint' },
  { type: 'box', size: [1.4, 1.6, 2.4], round: 0.15, at: [hvC[0], hvC[1] + 1.8, hvC[2] + 4.6], mat: 'red_paint' },
  { type: 'box', size: [0.4, 0.4, 1.8], round: 0.1, at: [hvC[0] - 0.7, hvC[1] + 2.7, hvC[2] + 4.6], mat: 'black' },
];

const parts: Part[] = [
  { id: 'lid', name: 'Top cover', center: [0, lidY, 0], pull: [0, 2.2, 0], shape: { kind: 'assembly', prims: rel([0, lidY, 0], lid) }, color: '#9fc4ff', mat: 'aluminum',
    does: 'Seals the pack against water, dust and road debris.',
    facts: ['Pack enclosures are typically sealed to IP67 so they survive water and dust.', 'Stamped ribs stiffen the thin cover without adding much weight.', 'In many EVs the cabin floor sits directly on top of it.'] },
  { id: 'barrier', name: 'Thermal barrier', center: [0, 2.05, 0], pull: [0, 1.5, 0], shape: { kind: 'assembly', prims: [{ type: 'box', size: [38, 0.08, 26], mat: 'ceramic' }] }, color: '#fff1c4', mat: 'ceramic',
    does: 'Slows heat and flame from a failing cell reaching the cabin.',
    facts: ['Mica and ceramic sheets are common barrier materials.', 'It buys occupants time if a cell goes into thermal runaway.', 'Many regions require warning time before smoke reaches the cabin.'] },
  { id: 'busbars', name: 'Busbars', center: [0, busbarY, 0], pull: [0, 0.9, 0], shape: { kind: 'assembly', prims: rel([0, busbarY, 0], busbars) }, color: '#ffb36b', mat: 'copper',
    does: 'Thick copper or aluminum strips that carry current between modules.',
    facts: ['Linking modules in series adds up their voltages.', 'They carry hundreds of amps during fast charging and hard acceleration.', 'Their joints are welded or bolted to keep resistance (and heat) low.'] },
  { id: 'modules', name: 'Battery modules', center: [0, B.modY, 0], pull: [0, 0, 0], shape: { kind: 'assembly', prims: rel([0, B.modY, 0], modules) }, color: '#7fb0ff', mat: 'black',
    does: 'Groups of lithium-ion cells: where the energy is actually stored.',
    facts: ['Each module holds many cells wired in series and parallel.', 'Cells come as cylinders, flat pouches or rigid prismatic cans.', 'Packs are commonly built for about 400 V or 800 V.'] },
  { id: 'bms', name: 'Battery management system', center: bmsC, pull: [-0.8, 0.7, 0.3], shape: { kind: 'assembly', prims: rel(bmsC, bms) }, color: '#9be3c3', mat: 'black',
    does: 'The pack\'s brain: monitors every cell and keeps them safe.',
    facts: ['It watches each cell group\'s voltage and temperature.', 'It balances cells so none overcharge or run flat first.', 'It estimates state of charge, the percentage on the dashboard.'] },
  { id: 'junction', name: 'High-voltage junction box', center: jbC, pull: [-1, 0.4, -0.3], shape: { kind: 'assembly', prims: rel(jbC, junction) }, color: '#ff9f6b', mat: 'black',
    does: 'Switches the pack\'s high voltage on and off and routes it out.',
    facts: ['Contactors (heavy-duty relays) connect the pack only when the car is on.', 'Fuses here protect against short circuits.', 'A pre-charge circuit eases current in to avoid a spark at switch-on.'] },
  { id: 'hv_connector', name: 'HV connector & service disconnect', center: hvC, pull: [-1.4, 0, 0], shape: { kind: 'assembly', prims: rel(hvC, hv) }, color: '#ff7a5c', mat: 'red_paint',
    does: 'Carries power to the motor and lets technicians cut it for repairs.',
    facts: ['High-voltage cabling is coloured orange by industry convention.', 'Pulling the service disconnect isolates the pack\'s high voltage.', 'Technicians wear insulated gloves when working near it.'] },
  { id: 'cooling', name: 'Cooling plate', center: [0, coolY, 0], pull: [0, -1, 0], shape: { kind: 'assembly', prims: rel([0, coolY, 0], cooling) }, color: '#7fd1ff', mat: 'aluminum',
    does: 'Liquid coolant flows through it to keep cells at a healthy temperature.',
    facts: ['Cells last longest near room temperature.', 'Cooling lets the pack accept fast charging without overheating.', 'In cold weather the same loop can warm the cells.'] },
  { id: 'tray', name: 'Enclosure tray', center: [0, -1.2, 0], pull: [0, -1.8, 0], shape: { kind: 'assembly', prims: rel([0, -1.2, 0], tray) }, color: '#c9d4e6', mat: 'aluminum',
    does: 'The strong box that holds and protects everything.',
    facts: ['Side rails and crossmembers absorb crash energy before it reaches the cells.', 'In many EVs the pack is part of the car\'s structural floor.', 'Its underside also shields against road debris.'] },
];

export const evBattery: Subject = {
  id: 'ev_battery',
  title: 'EV Battery Pack',
  tagline: 'Pack, modules, cells',
  blurb: 'Pull it apart, then tap a part to learn what it does.',
  origin: [0, 0, 0],
  explode: { min: 0, max: 10 },
  look: { base: '#cccccc', tint: 0, sulcusDarken: 0, opacity: 1 },
  view: { dir: [0.8, 0.7, 1] },
  credit: 'Original generated model of a generic EV battery pack; not any specific make.',
  parts,
};
