import { HEART_MESH } from './heart_mesh';
import type { Part, Subject } from './types';

/** Real anatomy from the BodyParts3D atlas; the heart wall is split into chambers by the valve and septal planes. */
const P = (id: keyof typeof HEART_MESH & string, name: string, color: string, does: string, facts: string[]): Part =>
  ({ id, name, center: HEART_MESH[id]!.center, shape: { kind: 'mesh', key: id }, color, does, facts });

const parts: Part[] = [
  P('right_atrium', 'Right atrium', '#b44a48', 'Collects oxygen-poor blood returning from the body.',
    ['It holds the sinoatrial (SA) node, the heart\'s natural pacemaker.', 'Blood arrives through the superior and inferior venae cavae.', 'It passes blood to the right ventricle through the tricuspid valve.']),
  P('right_ventricle', 'Right ventricle', '#a8403f', 'Pumps oxygen-poor blood to the lungs.',
    ['Its wall is thinner than the left side\'s: the lungs are a low-pressure circuit.', 'It pushes blood out through the pulmonary valve.', 'It sits at the front of the chest, just behind the breastbone.']),
  P('left_atrium', 'Left atrium', '#b8504a', 'Receives oxygen-rich blood coming back from the lungs.',
    ['Four pulmonary veins bring blood in from the lungs.', 'It passes blood to the left ventricle through the mitral valve.', 'Atrial fibrillation often starts where those veins join it.']),
  P('left_ventricle', 'Left ventricle', '#9c3634', 'Pumps oxygen-rich blood out to the whole body.',
    ['Its wall is the thickest in the heart, about half an inch.', 'It forms the heart\'s tip (apex), the beat you can feel on the left.', 'Each beat pushes out about 70 ml (a third of a cup) of blood.']),
  P('aorta', 'Aorta', '#d2463f', 'Carries oxygen-rich blood from the left ventricle to the body.',
    ['It\'s the body\'s largest artery, about an inch wide at its base.', 'The first branches off its arch feed the head and arms.', 'Coronary arteries branch from its root to feed the heart muscle itself.']),
  P('pulmonary_artery', 'Pulmonary artery', '#4f6fb3', 'Carries oxygen-poor blood from the right ventricle to the lungs.',
    ['Together with its branches, it\'s the only artery carrying oxygen-poor blood.', 'It splits into left and right branches, one per lung.', 'Blue here is a convention: real blood is always red, just darker when low in oxygen.']),
  P('pulmonary_veins', 'Pulmonary veins', '#d2463f', 'Bring oxygen-rich blood back from the lungs to the left atrium.',
    ['There are usually four, two from each lung.', 'They\'re the only veins carrying oxygen-rich blood.', 'Their openings are a common target in atrial fibrillation treatment.']),
  P('venae_cavae', 'Venae cavae', '#4f6fb3', 'Return oxygen-poor blood from the body to the right atrium.',
    ['The superior vena cava drains the head, neck and arms.', 'The inferior vena cava drains everything below the diaphragm.', 'The inferior one is the largest vein in the body.']),
  P('valves', 'Heart valves', '#efe2cf', 'One-way valves that keep blood moving forward.',
    ['Their closing makes the "lub-dub" sound of a heartbeat.', 'Tricuspid and mitral sit between atria and ventricles; the pulmonary valve guards the right exit.', 'Thin cords (chordae tendineae) stop the mitral and tricuspid from flipping backward.']),
  P('coronaries', 'Coronary vessels', '#e0b347', 'Arteries and veins that feed the heart muscle itself.',
    ['The left anterior descending artery supplies much of the left ventricle.', 'A blockage here causes a heart attack.', 'The coronary sinus collects the heart\'s own used blood.']),
];

export const heart: Subject = {
  id: 'heart',
  title: 'The Heart',
  tagline: 'Four chambers, valves and vessels',
  blurb: 'Pull it apart, then tap a part to learn what it does.',
  origin: [0, 0, 0],
  explode: { min: 0, max: 4 },
  look: { base: '#9c3634', tint: 0.85, sulcusDarken: 0, opacity: 1 },
  view: { dir: [0.15, 0.15, 1] },
  credit: 'Anatomy: BodyParts3D, (c) The Database Center for Life Science, licensed under CC BY 4.0. Chambers split approximately.',
  parts,
};
