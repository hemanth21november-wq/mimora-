import React, { useId } from 'react';
import { Animated, Image, StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { fonts } from '../../theme';
import { useBlink, useBurst, useGestures, useMorph, useMouth, useSignal } from './VoxyAnimations';
import { useVoxyRobot } from './VoxyController';
import { EXPRESSIONS, PLACE } from './VoxyExpressions';
import { FIGURE, robotOf, SHADOW } from './VoxyRobots';

const AnimatedPath = Animated.createAnimatedComponent(Path);
const SKY = '#A9C6FF';
const LIGHT = '#F3F7FF';
/** From this size there is room for the whole figure. Smaller pictures show the head, so the face stays clear. */
export const FULL_FROM = 140;
const FACE = 0.84; // The features are drawn a little smaller than the expressions describe, to fit the visor.
const EYE = 32;
const SPARKS = [
  [-44, -26, 3.4, SKY],
  [-30, -42, 2.4, '#C3CCCE'],
  [-8, -47, 2.8, SKY],
  [16, -46, 2.2, LIGHT],
  [35, -38, 3.2, '#5679F3'],
  [46, -22, 2.4, SKY],
  [-50, -4, 2, '#5679F3'],
  [-20, -36, 1.8, LIGHT],
  [5, -38, 1.7, '#5679F3'],
  [26, -30, 2, SKY],
  [50, -2, 2.2, '#C3CCCE'],
];

/** A drawing centred on one feature, so scaling it keeps the feature in place. */
const Feature = ({ at, box, unit: scale, glow, style, children }) => {
  const side = box * FACE;
  return (
  <Animated.View
    pointerEvents="none"
    style={[styles.feature, { left: (at[0] - side / 2) * scale, top: (at[1] - side / 2) * scale, width: side * scale, height: side * scale }, style]}>
    <Svg width="100%" height="100%" viewBox={`${-box / 2} ${-box / 2} ${box} ${box}`}>
      {glow ? (
        <Defs>
          <LinearGradient id={glow} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={LIGHT} />
            <Stop offset="1" stopColor={SKY} />
          </LinearGradient>
        </Defs>
      ) : null}
      {children}
    </Svg>
  </Animated.View>
  );
};

/** Solid shape with a soft halo, like light on a screen. */
const Lit = ({ d, glow }) => (
  <>
    <AnimatedPath d={d} fill="none" stroke={SKY} strokeOpacity={0.2} strokeWidth={4.5} strokeLinejoin="round" />
    <AnimatedPath d={d} fill={`url(#${glow})`} stroke={LIGHT} strokeWidth={1.3} strokeLinejoin="round" />
  </>
);

/** Small signs around the head: sound rings while listening, dots while thinking, Zs while asleep. */
const Signal = ({ name, at, unit }) => {
  const show = (from, to) => at.interpolate({ inputRange: [0, from, (from + to) / 2, to, 1.01], outputRange: [0, 0, 1, 0, 0] });
  if (name === 'listening') {
    return [4, 96].map(x => (
      <Animated.View
        key={x}
        pointerEvents="none"
        style={[
          styles.feature,
          styles.ring,
          { left: (x - 9) * unit, top: 49 * unit, width: 18 * unit, height: 18 * unit, borderRadius: 9 * unit, borderWidth: 1.4 * unit },
          { opacity: show(0.02, 1), transform: [{ scale: at.interpolate({ inputRange: [0, 1], outputRange: [0.5, 1.5] }) }] },
        ]}
      />
    ));
  }
  if (name === 'thinking') {
    return [0, 1, 2].map(i => (
      <Animated.View
        key={i}
        pointerEvents="none"
        style={[
          styles.feature,
          styles.dot,
          { left: (80 + i * 6) * unit, top: (18 - i * 4) * unit, width: (3 + i) * unit, height: (3 + i) * unit, borderRadius: 3 * unit },
          { opacity: show(0.05 + i * 0.15, 0.65 + i * 0.17) },
        ]}
      />
    ));
  }
  if (name === 'idle') {
    return [0, 1, 2].map(i => (
      <Animated.Text
        key={i}
        allowFontScaling={false}
        style={[
          styles.feature,
          styles.sleep,
          { left: (78 + i * 7) * unit, top: (14 - i * 6) * unit, fontSize: (8 + i * 2) * unit },
          { opacity: show(0.02 + i * 0.18, 0.6 + i * 0.19), transform: [{ translateY: at.interpolate({ inputRange: [0, 1], outputRange: [2 * unit, -3 * unit] }) }] },
        ]}>
        z
      </Animated.Text>
    ));
  }
  return null;
};

const place = ({ x, y, w, h }, k) => ({ position: 'absolute', left: x * k, top: y * k, width: w * k, height: h * k });
const degrees = { inputRange: [-180, 180], outputRange: ['-180deg', '180deg'] };

/** Body, arms and shadow behind the head. The right arm is the left one mirrored. */
const Figure = ({ robot, move, k, children }) => {
  const arm = (side, raised) => (
    <View style={[place(FIGURE[side], k), side === 'rightArm' && styles.mirrored]}>
      <Animated.Image
        source={robot.arm}
        fadeDuration={0}
        style={[
          styles.whole,
          { transformOrigin: [FIGURE.shoulder.x * k, FIGURE.shoulder.y * k, 0], transform: [{ rotate: raised.interpolate(degrees) }] },
        ]}
      />
    </View>
  );
  return (
    <>
      {arm('leftArm', move.armL)}
      {arm('rightArm', move.armR)}
      <Image source={robot.body} fadeDuration={0} style={place(FIGURE.body, k)} />
      {children}
    </>
  );
};

/**
 * Voxy, the AI companion: a robot whose eyes and mouth are drawn live on its visor.
 * Shows exactly the `expression` it is given; use `Voxy` for one that follows the learner.
 * It wears the look chosen in Settings unless `robot` names one. Large pictures show the whole figure.
 * Raise `pokes` by one to make it wiggle, as when the learner taps it.
 * `onAnimationComplete(expression)` runs when the change, including a celebration, has finished.
 */
export function VoxyMascot({ expression = 'happy', size = 120, animated = true, pokes = 0, robot: look, full = size >= FULL_FROM, onAnimationComplete, style }) {
  const reduced = useReducedMotion();
  const chosen = useVoxyRobot();
  const robot = robotOf(look ?? chosen);
  const alive = animated && !reduced;
  const name = EXPRESSIONS[expression] ? expression : 'happy';
  const finished = () => onAnimationComplete?.(name);
  const shape = useMorph(name, alive, finished);
  const blink = useBlink(name, alive);
  const move = useGestures(name, alive, pokes);
  const signal = useSignal(name, alive);
  const mouth = useMouth(name, alive);
  const burst = useBurst(name, alive, finished);
  const k = size / FIGURE.size;
  const head = full ? place(FIGURE.head, k) : { position: 'absolute', left: 0, top: 0, width: size, height: size };
  const unit = head.width / 100;
  // Screens stay open behind each other, so each Voxy names its own gradient.
  const glow = `glow${useId().replace(/\W/g, '')}`;
  const units = (value, by = 1) => Animated.multiply(value, unit * by);
  const stretch = [{ scaleX: Animated.multiply(move.grow, Animated.subtract(2, move.squash)) }, { scaleY: Animated.multiply(move.grow, move.squash) }];
  const eyeRow = EYE * FACE;

  const drawEye = at => (
    <Animated.View
      key={at[0]}
      pointerEvents="none"
      style={[styles.feature, styles.eye, { top: (at[1] - eyeRow / 2) * unit, width: head.width, height: eyeRow * unit, transform: [{ scaleY: blink }] }]}>
      {/* On its own layer, so the eyes can look around without redrawing. */}
      <Feature at={[at[0], eyeRow / 2]} box={EYE} unit={unit} glow={glow} style={{ transform: [{ translateX: units(move.lookX) }, { translateY: units(move.lookY) }] }}>
        <Lit d={shape('eye')} glow={glow} />
      </Feature>
    </Animated.View>
  );

  const drawHead = (
    <Animated.View
      style={[
        head,
        // The whole figure nods from the neck; a head on its own turns around its middle.
        full && { transformOrigin: [FIGURE.neck.x * k, FIGURE.neck.y * k, 0] },
        {
          transform: [{ translateX: units(move.x) }, { rotate: move.tilt.interpolate(degrees) }],
        },
      ]}>
      <Image source={robot.head} fadeDuration={0} style={styles.whole} />
      {/* The face moves a little further than the head, which makes the head seem to turn. */}
      <Animated.View style={[StyleSheet.absoluteFill, { transform: [{ translateX: units(move.x, 0.9) }, { translateY: units(move.y, 0.35) }] }]}>
        {drawEye(PLACE.leftEye)}
        {drawEye(PLACE.rightEye)}
        <Animated.View style={[StyleSheet.absoluteFill, { transform: [{ translateY: units(move.brow) }] }]}>
          {['leftBrow', 'rightBrow'].map(side => (
            <Feature key={side} at={PLACE[side]} box={18} unit={unit}>
              <AnimatedPath d={shape(side)} fill="none" stroke={SKY} strokeOpacity={shape('brows')} strokeWidth={2} strokeLinecap="round" />
            </Feature>
          ))}
        </Animated.View>
        <Feature at={PLACE.mouth} box={36} unit={unit} glow={glow} style={{ transform: [{ scaleY: mouth }] }}>
          <Lit d={shape('mouth')} glow={glow} />
        </Feature>
      </Animated.View>
    </Animated.View>
  );

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={`Voxy, ${name}`}
      style={[{ width: size, height: size }, style]}>
      {full ? <Image source={SHADOW} fadeDuration={0} style={place(FIGURE.shadow, k)} /> : null}
      {/* The figure stretches from its feet, so it never leaves the ground by itself. */}
      <Animated.View
        style={[StyleSheet.absoluteFill, full && styles.standing, { transform: [{ translateY: units(move.y) }, ...stretch] }]}>
        {full ? (
          <Figure robot={robot} move={move} k={k}>
            {drawHead}
          </Figure>
        ) : (
          drawHead
        )}
      </Animated.View>
      <View pointerEvents="none" style={head}>
        {alive ? <Signal name={name} at={signal} unit={unit} /> : null}
        {name === 'celebrating' && alive
          ? SPARKS.map(([dx, dy, r, color]) => (
              <Animated.View
                key={dx}
                style={[
                  styles.feature,
                  {
                    left: (50 - r) * unit,
                    top: (52 - r) * unit,
                    width: r * 2 * unit,
                    height: r * 2 * unit,
                    borderRadius: r * unit,
                    backgroundColor: color,
                    opacity: burst.interpolate({ inputRange: [0, 0.35, 0.7, 1], outputRange: [0, 1, 1, 0] }),
                    transform: [
                      { translateX: burst.interpolate({ inputRange: [0, 1], outputRange: [dx * unit * 0.5, dx * unit * 1.08] }) },
                      { translateY: burst.interpolate({ inputRange: [0, 1], outputRange: [dy * unit * 0.5, dy * unit * 1.08] }) },
                    ],
                  },
                ]}
              />
            ))
          : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  feature: { position: 'absolute' },
  standing: { transformOrigin: 'bottom' },
  whole: { width: '100%', height: '100%' },
  mirrored: { transform: [{ scaleX: -1 }] },
  eye: { left: 0 },
  ring: { borderColor: '#5679F3' },
  dot: { backgroundColor: '#5679F3' },
  sleep: { color: '#5679F3', fontFamily: fonts.extraBold },
});
