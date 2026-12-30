import { face } from './face';

/** Looks up and to the side, one eyebrow higher. */
export const thinking = face({ look: [2, -3], browY: -1, browLift: 2.2, mouth: { x: 2, w: 4.5, top: 1, bottom: 2.6 }, head: { tilt: 5, x: 1 }, brows: 1, arms: [0, 36] });
