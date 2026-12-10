import { brain } from './brain';
import { engine } from './engine';
import { eye } from './eye';
import { heart } from './heart';
import { turbofan } from './turbofan';
import { watch } from './watch';
import type { Subject } from './types';
export type { Part, Subject } from './types';

/** Every subject the app offers, in library order. Add a file, add it here. */
export const SUBJECTS: Subject[] = [brain, heart, eye, engine, turbofan, watch];
