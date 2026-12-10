import type { Part, Prim, Subject, Vec3 } from './types';

/**
 * A simplified adult heart, front view (the patient's left is the viewer's right). Original generated geometry.
 * Units are inches; a real heart is about 5 in long. Atria squeeze, then ventricles (Run: Beat).
 */
const H = { beat: { atria: 0, ventricles: Math.PI * 0.75, amp: { atria: 0.06, ventricles: 0.08 } } };
/** Write prims in heart coordinates, then shift them so they sit around the part's own centre. */
const at = (center: Vec3, prims: Prim[]): Prim[] => [{ type: 'group', at: [-center[0], -center[1], -center[2]], children: prims }];
const chamber = (c: Vec3, r: number, scale: Vec3, rot: Vec3, phase: number, amp: number): Prim =>
  ({ type: 'group', at: c, rot, motion: { pulse: { amp, rate: 1, phase } }, children: [{ type: 'sphere', r, scale }] });

const C = { ra: [-1.55, 0.55, 0.1] as Vec3, rv: [-0.45, -0.65, 0.6] as Vec3, la: [0.65, 0.85, -1.0] as Vec3, lv: [0.9, -0.85, -0.2] as Vec3 };

const parts: Part[] = [
  { id: 'right_atrium', name: 'Right atrium', center: C.ra, color: '#7fa6ff', mat: 'muscle',
    shape: { kind: 'assembly', prims: at(C.ra, [chamber(C.ra, 1.05, [1, 1.05, 0.95], [0, 0, 0], H.beat.atria, H.beat.amp.atria),
      { type: 'sphere', r: 0.45, scale: [1, 0.7, 0.6], at: [-1.2, 1.2, 0.7] }]) },
    does: 'Collects oxygen-poor blood returning from the body.',
    facts: ['It holds the sinoatrial (SA) node, the heart\'s natural pacemaker.', 'Blood arrives through the superior and inferior venae cavae.', 'It passes blood to the right ventricle through the tricuspid valve.'] },
  { id: 'right_ventricle', name: 'Right ventricle', center: C.rv, color: '#7fa6ff', mat: 'muscle',
    shape: { kind: 'assembly', prims: at(C.rv, [chamber(C.rv, 1.4, [1.05, 1.2, 0.75], [0, 0, 22], H.beat.ventricles, H.beat.amp.ventricles)]) },
    does: 'Pumps oxygen-poor blood to the lungs.',
    facts: ['Its wall is thinner than the left side\'s: the lungs are a low-pressure circuit.', 'It pushes blood out through the pulmonary valve.', 'It sits at the front of the chest, just behind the breastbone.'] },
  { id: 'left_atrium', name: 'Left atrium', center: C.la, color: '#ff8a8a', mat: 'muscle',
    shape: { kind: 'assembly', prims: at(C.la, [chamber(C.la, 0.95, [1.15, 0.9, 0.9], [0, 0, 0], H.beat.atria, H.beat.amp.atria),
      ...([[1.6, 1.25], [1.7, 0.55], [-0.3, 1.25], [-0.4, 0.55]] as const).map(([x, y]): Prim => ({ type: 'cyl', r: 0.17, h: 1.1, at: [x, y, -1.15], rot: [0, 0, 90], mat: 'vessel_red' }))]) },
    does: 'Receives oxygen-rich blood coming back from the lungs.',
    facts: ['Four pulmonary veins bring blood in from the lungs.', 'It passes blood to the left ventricle through the mitral valve.', 'Atrial fibrillation often starts where those veins join it.'] },
  { id: 'left_ventricle', name: 'Left ventricle', center: C.lv, color: '#ff8a8a', mat: 'muscle',
    shape: { kind: 'assembly', prims: at(C.lv, [chamber(C.lv, 1.5, [1, 1.45, 1], [0, 0, 32], H.beat.ventricles, H.beat.amp.ventricles),
      { type: 'tube', r: 0.05, mat: 'vessel_red', pts: [[0.2, 0.6, 0.85], [0.6, -0.3, 1.05], [1.0, -1.3, 0.85], [1.3, -2.1, 0.4]] },
      { type: 'tube', r: 0.04, mat: 'vessel_red', pts: [[0.9, 0.4, 0.6], [1.7, -0.4, 0.5], [2.0, -1.2, 0.0]] }]) },
    does: 'Pumps oxygen-rich blood out to the whole body.',
    facts: ['Its wall is the thickest in the heart, about half an inch.', 'It forms the heart\'s tip (apex), the beat you can feel on the left.', 'Each beat pushes out about 70 ml (a third of a cup) of blood.'] },
  { id: 'aorta', name: 'Aorta', center: [0.8, 2.4, -0.6], color: '#ff6b6b', mat: 'vessel_red',
    shape: { kind: 'assembly', prims: at([0.8, 2.4, -0.6], [
      { type: 'tube', r: 0.45, pts: [[0.15, 0.3, -0.1], [0.05, 2.1, 0.15], [0.45, 3.2, -0.35], [1.4, 3.1, -1.0], [1.75, 1.7, -1.45], [1.75, -0.6, -1.55]] },
      ...([[-0.05, 0], [0.45, -0.25], [0.95, -0.55]] as const).map(([x, z]): Prim => ({ type: 'tube', r: 0.15, pts: [[x + 0.1, 3.2, z], [x, 3.8, z], [x - 0.05, 4.4, z]] }))]) },
    does: 'Carries oxygen-rich blood from the left ventricle to the body.',
    facts: ['It\'s the body\'s largest artery, about an inch wide at its base.', 'The first branches off its arch feed the head and arms.', 'Coronary arteries branch from its root to feed the heart muscle itself.'] },
  { id: 'pulmonary_artery', name: 'Pulmonary artery', center: [-0.2, 2.0, 0.45], color: '#7fa6ff', mat: 'vessel_blue',
    shape: { kind: 'assembly', prims: at([-0.2, 2.0, 0.45], [
      { type: 'tube', r: 0.4, pts: [[-0.25, 0.5, 0.95], [-0.15, 1.5, 0.85], [-0.05, 2.15, 0.55]] },
      { type: 'tube', r: 0.27, pts: [[-0.05, 2.15, 0.55], [0.6, 2.35, 0.1], [1.4, 2.3, -0.1]] },
      { type: 'tube', r: 0.27, pts: [[-0.05, 2.15, 0.55], [-0.8, 2.3, 0.0], [-1.5, 2.25, -0.3]] }]) },
    does: 'Carries oxygen-poor blood from the right ventricle to the lungs.',
    facts: ['Together with its branches, it\'s the only artery carrying oxygen-poor blood.', 'It splits into left and right branches, one per lung.', 'Blue here is a convention: real blood is always red, just darker when low in oxygen.'] },
  { id: 'venae_cavae', name: 'Venae cavae', center: [-1.7, 1.0, -0.1], color: '#7fa6ff', mat: 'vessel_blue',
    shape: { kind: 'assembly', prims: at([-1.7, 1.0, -0.1], [
      { type: 'cyl', r: 0.36, h: 2.2, at: [-1.75, 2.35, -0.05] },
      { type: 'cyl', r: 0.42, h: 1.9, at: [-1.6, -0.85, -0.35] }]) },
    does: 'Return oxygen-poor blood from the body to the right atrium.',
    facts: ['The superior vena cava drains the head, neck and arms.', 'The inferior vena cava drains everything below the diaphragm.', 'The inferior one is the largest vein in the body.'] },
  { id: 'valves', name: 'Heart valves', center: [-0.1, 0.35, 0.25], color: '#ffe08a', mat: 'valve', pull: [0, 0.15, 1],
    shape: { kind: 'assembly', prims: at([-0.1, 0.35, 0.25], ([[-1.0, -0.05, 0.4, 0, 3], [-0.25, 0.7, 0.85, -25, 3], [0.6, 0.2, -0.45, 10, 2], [0.15, 0.55, -0.05, -15, 3]] as const).map(([x, y, z, tilt, leaflets]): Prim => ({
      type: 'group', at: [x, y, z], rot: [90 + tilt, 0, 0], children: [
        { type: 'torus', r: 0.42, tube: 0.06 },
        ...Array.from({ length: leaflets }, (_, i): Prim => ({ type: 'group', rot: [0, 0, (i * 360) / leaflets], children: [{ type: 'sphere', r: 0.24, scale: [1, 1, 0.18], at: [0, 0.2, 0], mat: 'valve' }] })),
      ] }))) },
    does: 'Four one-way valves that keep blood moving forward.',
    facts: ['Their closing makes the "lub-dub" sound of a heartbeat.', 'Tricuspid and mitral sit between atria and ventricles; pulmonary and aortic guard the exits.', 'Thin cords (chordae tendineae) stop the mitral and tricuspid from flipping backward.'] },
];

export const heart: Subject = {
  id: 'heart',
  title: 'The Heart',
  tagline: 'Four chambers, four valves',
  blurb: 'Pull it apart, tap a part, or make it beat.',
  origin: [0, 0.2, 0],
  explode: { min: 0, max: 4 },
  look: { base: '#cccccc', tint: 0, sulcusDarken: 0, opacity: 1 },
  view: { dir: [0.25, 0.2, 1], run: { label: 'Beat', speed: 7 } },
  credit: 'Original generated, simplified model; sizes and positions approximate.',
  parts,
};
