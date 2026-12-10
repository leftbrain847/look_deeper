import type { Subject } from './types';

/** Stylized adult brain (~6.5 in long). Shapes are approximate, not an anatomy mesh. */
const side = (x: number) => (x < 0 ? 'Left' : 'Right');
const lobe = (
  key: string, label: string, x: number, center: [number, number, number], size: [number, number, number],
  color: string, does: string, facts: string[],
) => ({ id: `${key}_${x < 0 ? 'l' : 'r'}`, name: `${side(x)} ${label}`, center: [x, center[1], center[2]] as [number, number, number], size, color, does, facts });

const L = -1.3, R = 1.3;
const frontal = ['Planning, decisions, self-control and personality.', ['Home of the motor cortex, which drives voluntary movement.', 'Broca\'s area (usually left side) helps produce speech.', 'One of the last regions to fully mature, into the mid-20s.']] as const;
const parietal = ['Touch, body position and spatial sense.', ['The somatosensory cortex maps touch across the body.', 'Helps you judge where things are in space.', 'Damage can cause neglect of one side of space.']] as const;
const temporal = ['Hearing, language understanding and memory.', ['Contains the primary auditory cortex.', 'Wernicke\'s area (usually left side) supports understanding speech.', 'Sits next to the hippocampus, key for new memories.']] as const;
const occipital = ['Vision: turning light signals into images.', ['The primary visual cortex sits at the very back.', 'Each side sees the opposite half of the visual field.', 'Damage here can cause blindness with healthy eyes.']] as const;

export const brain: Subject = {
  id: 'brain',
  title: 'The Brain',
  blurb: 'Pull it apart, then tap a part to learn what it does.',
  origin: [0, 0.2, 0],
  explode: { min: 0, max: 8 },
  parts: [
    ...[L, R].map((x) => lobe('frontal', 'frontal lobe', x, [0, 0.6, 1.7], [1.25, 1.6, 1.7], '#4f8cff', frontal[0], [...frontal[1]])),
    ...[L, R].map((x) => lobe('parietal', 'parietal lobe', x, [0, 1.4, -0.6], [1.2, 1.0, 1.4], '#ffd23f', parietal[0], [...parietal[1]])),
    ...[L, R].map((x) => lobe('temporal', 'temporal lobe', x * 1.35, [0, -0.6, 0.4], [0.75, 0.8, 1.6], '#9bdcff', temporal[0], [...temporal[1]])),
    ...[L, R].map((x) => lobe('occipital', 'occipital lobe', x * 0.8, [0, 0.4, -2.4], [0.9, 1.0, 0.9], '#f5a623', occipital[0], [...occipital[1]])),
    { id: 'cerebellum', name: 'Cerebellum', center: [0, -1.2, -2.2], size: [1.8, 0.7, 0.9], color: '#c9b8ff',
      does: 'Balance, coordination and fine-tuning movement.',
      facts: ['Holds more than half of the brain\'s neurons.', 'Helps you learn motor skills like riding a bike.', 'Its name means "little brain" in Latin.'] },
    { id: 'brainstem', name: 'Brainstem', center: [0, -1.9, -0.9], size: [0.45, 1.3, 0.45], color: '#e8e8e8',
      does: 'Breathing, heart rate, sleep and wakefulness.',
      facts: ['Links the brain to the spinal cord.', 'Made of the midbrain, pons and medulla.', 'Most cranial nerves start here.'] },
  ],
};
