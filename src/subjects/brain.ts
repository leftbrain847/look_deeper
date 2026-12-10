import { BRAIN_MESH } from './brain_mesh';
import type { Part, Subject } from './types';

/** Adult brain from FreeSurfer's fsaverage5 cortex (lobes split by landmark planes) plus a generated cerebellum and brainstem. */
const LOBES = {
  frontal: { label: 'frontal lobe', color: '#4f8cff', does: 'Planning, decisions, self-control and personality.',
    facts: ['Home of the motor cortex, which drives voluntary movement.', 'Broca\'s area (usually left side) helps produce speech.', 'One of the last regions to fully mature, into the mid-20s.'] },
  parietal: { label: 'parietal lobe', color: '#ffd23f', does: 'Touch, body position and spatial sense.',
    facts: ['The somatosensory cortex maps touch across the body.', 'Helps you judge where things are in space.', 'Damage can cause neglect of one side of space.'] },
  temporal: { label: 'temporal lobe', color: '#7fd1ff', does: 'Hearing, language understanding and memory.',
    facts: ['Contains the primary auditory cortex.', 'Wernicke\'s area (usually left side) supports understanding speech.', 'Sits next to the hippocampus, key for new memories.'] },
  occipital: { label: 'occipital lobe', color: '#f5a623', does: 'Vision: turning light signals into images.',
    facts: ['The primary visual cortex sits at the very back.', 'Each side sees the opposite half of the visual field.', 'Damage here can cause blindness with healthy eyes.'] },
} as const;
const SIDES = { l: 'Left', r: 'Right' } as const;

const cortex: Part[] = Object.entries(LOBES).flatMap(([key, l]) =>
  (Object.keys(SIDES) as (keyof typeof SIDES)[]).map((s) => ({
    id: `${key}_${s}`, name: `${SIDES[s]} ${l.label}`, center: BRAIN_MESH[`${key}_${s}`]!.center,
    shape: { kind: 'mesh' as const, key: `${key}_${s}` }, color: l.color, does: l.does, facts: [...l.facts],
  })));

export const brain: Subject = {
  id: 'brain',
  title: 'The Brain',
  tagline: 'Lobes, cerebellum and brainstem',
  blurb: 'Pull it apart, then tap a part to learn what it does.',
  origin: [0, 0, 0],
  explode: { min: 0, max: 8 },
  look: { base: '#e9b9b1', tint: 0.26, sulcusDarken: 0.45, opacity: 0.92 },
  view: { dir: [1, 0.3, 0.2] },
  credit: 'Cortex: FreeSurfer fsaverage5 surface (Fischl et al., 1999), lobes approximated. Cerebellum and brainstem generated.',
  parts: [
    ...cortex,
    { id: 'cerebellum', name: 'Cerebellum', center: [0, -1.72, -1.85], shape: { kind: 'folia', size: [1.95, 0.88, 1.0], ridges: 70 }, color: '#c9b8ff',
      does: 'Balance, coordination and fine-tuning movement.',
      facts: ['Holds more than half of the brain\'s neurons.', 'Helps you learn motor skills like riding a bike.', 'Its name means "little brain" in Latin.'] },
    { id: 'brainstem', name: 'Brainstem', center: [0, -1.9, -0.3], shape: { kind: 'stem', length: 2.1, radiusTop: 0.5, radiusBottom: 0.32 }, color: '#e8e8e8',
      does: 'Breathing, heart rate, sleep and wakefulness.',
      facts: ['Links the brain to the spinal cord.', 'Made of the midbrain, pons and medulla.', 'Most cranial nerves start here.'] },
  ],
};
