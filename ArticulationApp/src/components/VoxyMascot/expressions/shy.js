import { face } from './face';

/** Eyes politely closed while the learner types a password. */
export const shy = face({ eye: { w: 8, top: 3.5, bottom: 5.5, y: -1 }, mouth: { w: 6, top: 2.4, bottom: 4.8 }, head: { tilt: -7, x: -1.5 }, arms: [10, 10] });
