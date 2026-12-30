/** The looks a learner can choose for Voxy. Every robot shares the same face, movements and layout. New learners meet the first, which is also on the app icon. */
export const ROBOTS = [
  {
    id: 'space',
    name: 'Space Voxy',
    head: require('../../assets/voxy/space-head.png'),
    body: require('../../assets/voxy/space-body.png'),
    arm: require('../../assets/voxy/space-arm.png'),
  },
  {
    id: 'coach',
    name: 'Coach Voxy',
    head: require('../../assets/voxy/coach-head.png'),
    body: require('../../assets/voxy/coach-body.png'),
    arm: require('../../assets/voxy/coach-arm.png'),
  },
  {
    id: 'street',
    name: 'Street Voxy',
    head: require('../../assets/voxy/street-head.png'),
    body: require('../../assets/voxy/street-body.png'),
    arm: require('../../assets/voxy/street-arm.png'),
  },
];
export const DEFAULT_ROBOT = ROBOTS[0].id;
export const SHADOW = require('../../assets/voxy/shadow.png');

/** Settings saved by another version of the app may name a robot this one does not have. */
export const robotOf = id => ROBOTS.find(r => r.id === id) ?? ROBOTS[0];

/** Where the pictures belong on the full figure, which is drawn on a square of 420 units. */
export const FIGURE = {
  size: 420,
  head: { x: 70, y: -25, w: 280, h: 280 },
  body: { x: 130, y: 195, w: 160, h: 215 },
  leftArm: { x: 85, y: 215, w: 100, h: 135 },
  rightArm: { x: 235, y: 215, w: 100, h: 135 },
  shadow: { x: 110, y: 385, w: 200, h: 28 },
  neck: { x: 140, y: 240 }, // Inside the head picture.
  shoulder: { x: 73, y: 31 }, // Inside the left arm picture.
};
