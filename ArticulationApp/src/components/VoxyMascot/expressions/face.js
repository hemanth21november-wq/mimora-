const REST = {
  // Upper and lower edges of the eye, measured from its centre. Both on one side make a closed or laughing eye.
  eye: { w: 7.2, top: -9.2, bottom: 9.2, y: 0 },
  look: [0, 0], // Where the eyes sit away from the centre.
  brows: 0, // 1 shows the eyebrows. Most feelings are clear without them.
  browY: 0,
  browTilt: 0, // Positive lowers the inner ends, negative raises them for a caring look.
  browLift: 0, // Extra height for one eyebrow.
  mouth: { x: 0, w: 7, top: 2.6, bottom: 5.4, round: 0.55 },
  head: { tilt: 0, x: 0, y: 0 },
  arms: [0, 0], // How far the left and right arms are raised, in degrees. 0 hangs down.
};

/** Describes one expression as changes from the resting face, in units of a 100-wide picture. */
export const face = changes => ({
  ...REST,
  ...changes,
  eye: { ...REST.eye, ...changes.eye },
  mouth: { ...REST.mouth, ...changes.mouth },
  head: { ...REST.head, ...changes.head },
});
