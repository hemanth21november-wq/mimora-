/**
 * Voxy's movements as short steps. Each step names what moves, by how much from the expression's own
 * position, and for how long: `tilt`, `armL` and `armR` in degrees; `x`, `y`, `lookX`, `lookY` and `brow` in units of a
 * 100-wide picture; `grow` and `squash` as a share of the size. Afterwards everything springs back.
 */
const wiggle = [{ tilt: -9, ms: 90 }, { tilt: 9, ms: 140 }, { tilt: -6, ms: 120 }, { tilt: 5, ms: 110 }];
const bounce = [{ squash: -0.08, y: 2, ms: 70 }, { squash: 0.06, y: -6, ms: 120 }, { squash: -0.05, y: 1, ms: 110 }];
const jump = side => [
  { squash: -0.1, y: 3, ms: 70 },
  { squash: 0.08, y: -9, tilt: 11 * side, ms: 130 },
  { squash: -0.07, y: 2, tilt: 4 * side, ms: 120 },
];
const nod = [{ y: 4, lookY: 0.8, ms: 110 }, { y: -2, lookY: 0, ms: 110 }];
const glance = [{ lookX: 2.4, x: 1.4, tilt: 2, ms: 90 }, { lookX: 2.4, ms: 420 }, { lookX: -2.2, x: -1.4, tilt: -2, ms: 130 }, { lookX: -2.2, ms: 320 }];
const sway = [{ tilt: 6, x: 2, armL: 14, armR: -4, ms: 190 }, { tilt: -6, x: -2, armL: -4, armR: 14, ms: 260 }];
const wave = [{ armR: 16, tilt: 3, ms: 130 }, { armR: -18, ms: 150 }, { armR: 16, ms: 150 }, { armR: -18, ms: 150 }, { armR: 10, ms: 120 }];
const cheer = [{ armL: 14, armR: 14, y: -4, ms: 120 }, { armL: -20, armR: -20, y: 1, ms: 130 }, { armL: 14, armR: 14, y: -4, ms: 120 }, { armL: -20, armR: -20, y: 1, ms: 130 }];
const brows = [{ brow: -2.4, ms: 80 }, { brow: 0, ms: 80 }, { brow: -2.4, ms: 80 }];
const peek = [{ grow: 0.07, brow: -1.6, ms: 130 }, { grow: 0.07, ms: 260 }];
const ponder = [{ lookX: -4, lookY: 0.4, tilt: -8, ms: 170 }, { lookX: -4, ms: 380 }, { lookX: 0.4, lookY: -0.5, tilt: 2, ms: 170 }];
const breath = [{ squash: 0.035, y: -0.8, ms: 900 }, { squash: 0, y: 0.6, ms: 900 }];
const talk = [{ y: 1.8, tilt: 2.5, armL: 16, armR: -10, ms: 130 }, { y: -1, tilt: -1, armL: -8, armR: 18, ms: 150 }];

/** `start` plays when the expression appears; one of `then` follows after each rest of `rest` milliseconds. */
export const GESTURES = {
  welcome: { start: [...bounce, ...wave], then: [wave, bounce, glance, sway], rest: [1000, 1900] },
  happy: { start: bounce, then: [bounce, sway, glance, nod], rest: [1000, 2000] },
  correct: { start: [...jump(1), ...nod], then: [bounce, [...nod, ...nod]], rest: [500, 900] },
  incorrect: { start: nod, then: [sway, nod, brows], rest: [1200, 2200] },
  thinking: { start: ponder, then: [ponder, brows, glance], rest: [700, 1500] },
  listening: { start: peek, then: [peek, nod], rest: [900, 1700] },
  speaking: { start: talk, then: [talk, nod, sway], rest: [250, 600] },
  celebrating: { start: [...jump(1), ...jump(-1), ...jump(1)], then: [cheer, wiggle, bounce], rest: [500, 1000] },
  encouraging: { start: [...nod, ...nod], then: [nod, sway, peek], rest: [1000, 1900] },
  shy: { start: nod, then: [sway, nod], rest: [1600, 2800] },
  idle: { start: breath, then: [breath], rest: [900, 1400] },
};
/** When the learner taps Voxy. */
export const TICKLE = [...wiggle, ...bounce];
