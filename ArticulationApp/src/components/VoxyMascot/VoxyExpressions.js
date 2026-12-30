import { celebrating } from './expressions/celebrating';
import { correct } from './expressions/correct';
import { encouraging } from './expressions/encouraging';
import { happy } from './expressions/happy';
import { idle } from './expressions/idle';
import { incorrect } from './expressions/incorrect';
import { listening } from './expressions/listening';
import { shy } from './expressions/shy';
import { speaking } from './expressions/speaking';
import { thinking } from './expressions/thinking';
import { welcome } from './expressions/welcome';

export const EXPRESSIONS = { welcome, happy, correct, incorrect, thinking, listening, speaking, celebrating, encouraging, idle, shy };

/** Where each feature sits on the 100-unit picture of the head. */
export const PLACE = { leftEye: [34, 56.5], rightEye: [66, 56.5], leftBrow: [34, 46], rightBrow: [66, 46], mouth: [50, 67.5] };

const n = v => v.toFixed(2);
/** A closed shape between two curves that share their end points. Every feature uses it, so any two can morph. */
const lens = (x, y, w, top, bottom, round) => {
  const h = w * round;
  const t = y + top * 1.33;
  const b = y + bottom * 1.33;
  return `M ${n(x - w)} ${n(y)} C ${n(x - h)} ${n(t)} ${n(x + h)} ${n(t)} ${n(x + w)} ${n(y)} C ${n(x + h)} ${n(b)} ${n(x - h)} ${n(b)} ${n(x - w)} ${n(y)} Z`;
};
const brow = (f, side) => {
  const y = f.browY - (side > 0 ? f.browLift : 0);
  const inner = y + f.browTilt;
  const outer = y - f.browTilt * 0.6 + 1;
  return `M ${n(-6 * side)} ${n(inner)} Q ${n(0)} ${n(y - 3)} ${n(6 * side)} ${n(outer)}`;
};

/** Everything that is drawn, as numbers and paths that Animated can blend. */
export const shapesOf = f => ({
  eye: lens(f.look[0], f.look[1] + f.eye.y, f.eye.w, f.eye.top, f.eye.bottom, 1),
  leftBrow: brow(f, -1),
  rightBrow: brow(f, 1),
  mouth: lens(f.mouth.x, 0, f.mouth.w, f.mouth.top, f.mouth.bottom, f.mouth.round),
  brows: f.brows,
});

export const SHAPES = Object.fromEntries(Object.entries(EXPRESSIONS).map(([name, f]) => [name, shapesOf(f)]));

const NUMBER = /-?\d+\.\d+/g;
/** The shapes part-way between two expressions, so a change can start in the middle of another. */
export const blend = (from, to, t) =>
  Object.fromEntries(
    Object.entries(from).map(([key, a]) => {
      const mix = (x, y) => x + (y - x) * t;
      if (typeof a === 'number') {
        return [key, mix(a, to[key])];
      }
      const ends = to[key].match(NUMBER);
      let i = 0;
      return [key, a.replace(NUMBER, v => n(mix(Number(v), Number(ends[i++]))))];
    }),
  );
