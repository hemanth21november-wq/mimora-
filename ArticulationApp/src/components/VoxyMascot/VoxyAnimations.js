import { useEffect, useRef, useState } from 'react';
import { Animated, Easing } from 'react-native';
import { voxy } from './VoxyController';
import { blend, EXPRESSIONS, SHAPES } from './VoxyExpressions';
import { GESTURES, TICKLE } from './VoxyGestures';

const MORPH_MS = 150;
const BURST_MS = 900;
const native = (value, toValue, duration, easing = Easing.inOut(Easing.quad)) => Animated.timing(value, { toValue, duration, easing, useNativeDriver: true });
const useValue = start => useRef(new Animated.Value(start)).current;

/** Blends the drawn shapes from the current face, even mid-change, to the new expression. */
export function useMorph(expression, animated, onDone) {
  const [move, setMove] = useState(() => ({ from: SHAPES[expression], to: SHAPES[expression], t: new Animated.Value(1), at: { now: 1 } }));
  const done = useRef(onDone);
  done.current = onDone;

  useEffect(() => {
    setMove(m =>
      m.to === SHAPES[expression]
        ? m
        : { from: blend(m.from, m.to, m.at.now), to: SHAPES[expression], t: new Animated.Value(animated ? 0 : 1), at: { now: animated ? 0 : 1 } },
    );
  }, [animated, expression]);

  useEffect(() => {
    if (move.at.now === 1) {
      return;
    }
    const id = move.t.addListener(e => {
      move.at.now = e.value;
    });
    const run = Animated.timing(move.t, { toValue: 1, duration: MORPH_MS, easing: Easing.out(Easing.cubic), useNativeDriver: false });
    run.start(({ finished }) => finished && move.to !== SHAPES.celebrating && done.current?.());
    return () => {
      run.stop();
      move.t.removeListener(id);
    };
  }, [move]);

  return key => move.t.interpolate({ inputRange: [0, 1], outputRange: [move.from[key], move.to[key]] });
}

/** Blinks at uneven intervals, sometimes twice. Closed and laughing eyes do not blink. */
export function useBlink(expression, animated) {
  const open = useValue(1);
  const { eye } = EXPRESSIONS[expression];
  const canBlink = animated && eye.top < 0 && eye.bottom > 0;
  useEffect(() => {
    if (!canBlink) {
      return;
    }
    let timer;
    const once = [native(open, 0.06, 55), native(open, 1, 90)];
    const plan = () => {
      timer = setTimeout(() => {
        Animated.sequence(Math.random() < 0.3 ? [...once, ...once] : once).start(({ finished }) => finished && plan());
      }, 1300 + Math.random() * 2200);
    };
    plan();
    return () => {
      clearTimeout(timer);
      open.stopAnimation();
      open.setValue(1);
    };
  }, [canBlink, open]);
  return open;
}

const between = ([least, most]) => least + Math.random() * (most - least);
const mirrored = steps => steps.map(({ tilt = 0, x = 0, lookX = 0, ...step }) => ({ ...step, tilt: -tilt, x: -x, lookX: -lookX }));

/** Where everything rests in an expression. */
const homeOf = expression => {
  const { head, arms } = EXPRESSIONS[expression];
  return { grow: 1, squash: 1, lookX: 0, lookY: 0, brow: 0, ...head, armL: arms[0], armR: arms[1] };
};

/** Moves the body, head, arms, eyes and eyebrows: a gesture when the expression appears, then more after short rests. */
export function useGestures(expression, animated, pokes) {
  const [move] = useState(() => {
    const from = { ...homeOf(expression), grow: animated ? 0.7 : 1 };
    return Object.fromEntries(Object.entries(from).map(([key, v]) => [key, new Animated.Value(v)]));
  });
  const play = useRef();
  const lastPoke = useRef(pokes);

  useEffect(() => {
    const home = homeOf(expression);
    if (!animated) {
      Object.keys(home).forEach(key => move[key].setValue(home[key]));
      return;
    }
    const { start, then, rest } = GESTURES[expression];
    let running;
    let timer;
    play.current = steps => {
      clearTimeout(timer);
      running?.stop();
      const used = new Set(steps.flatMap(Object.keys));
      const settle = keys => Animated.parallel(keys.map(key => Animated.spring(move[key], { toValue: home[key], friction: 6, tension: 160, useNativeDriver: true })));
      const all = Object.keys(home);
      // Whatever the gesture leaves alone goes home at once instead of waiting for it to finish.
      running = Animated.parallel([
        settle(all.filter(key => !used.has(key))),
        Animated.sequence([
          ...steps.map(({ ms, ...to }) => Animated.parallel(Object.keys(to).map(key => native(move[key], home[key] + to[key], ms)))),
          settle(all.filter(key => used.has(key))),
        ]),
      ]);
      running.start(({ finished }) => {
        if (finished) {
          timer = setTimeout(() => {
            const next = then[Math.floor(Math.random() * then.length)];
            play.current(Math.random() < 0.5 ? next : mirrored(next));
          }, between(rest));
        }
      });
    };
    play.current(start);
    return () => {
      clearTimeout(timer);
      running.stop();
      play.current = undefined;
    };
  }, [animated, expression, move]);

  useEffect(() => {
    if (pokes !== lastPoke.current) {
      lastPoke.current = pokes;
      play.current?.(TICKLE);
    }
  }, [pokes]);
  return move;
}

const SIGNALS = { listening: [900, 500], thinking: [1100, 400], idle: [2200, 700] };
/** Runs from 0 to 1 again and again, with a rest, for the rings, dots and Zs around the head. */
export function useSignal(expression, animated) {
  const signal = useValue(0);
  const timing = animated ? SIGNALS[expression] : undefined;
  useEffect(() => {
    if (!timing) {
      return;
    }
    let timer;
    const run = () => {
      signal.setValue(0);
      native(signal, 1, timing[0], Easing.linear).start(({ finished }) => {
        if (finished) {
          timer = setTimeout(run, timing[1]);
        }
      });
    };
    run();
    return () => {
      clearTimeout(timer);
      signal.stopAnimation();
      signal.setValue(0);
    };
  }, [signal, timing]);
  return signal;
}

/** The mouth while speaking or listening. Speech opens it once per spoken word, and between long words. */
export function useMouth(expression, animated) {
  const open = useValue(1);
  useEffect(() => {
    if (!animated || (expression !== 'speaking' && expression !== 'listening')) {
      open.setValue(1);
      return;
    }
    if (expression === 'listening') {
      // Small breaths with rests between them, so the screen is not redrawn all the time.
      const breathe = () => Animated.sequence([native(open, 0.65, 180), native(open, 1.15, 200), native(open, 1, 140)]).start();
      breathe();
      const timer = setInterval(breathe, 1500);
      return () => {
        clearInterval(timer);
        open.stopAnimation();
      };
    }
    let next;
    const syllable = () => {
      clearTimeout(next);
      Animated.sequence([native(open, 0.8 + Math.random() * 0.35, 65), native(open, 0.18, 95)]).start();
      next = setTimeout(syllable, 170 + Math.random() * 80);
    };
    syllable();
    const off = voxy.onWord(syllable);
    return () => {
      off();
      clearTimeout(next);
      open.stopAnimation();
    };
  }, [animated, expression, open]);
  return open;
}

/** Runs once from 0 to 1 when a celebration starts. */
export function useBurst(expression, animated, onDone) {
  const burst = useValue(1);
  const done = useRef(onDone);
  done.current = onDone;
  useEffect(() => {
    if (!animated || expression !== 'celebrating') {
      return;
    }
    burst.setValue(0);
    const run = native(burst, 1, BURST_MS, Easing.out(Easing.cubic));
    run.start(({ finished }) => finished && done.current?.());
    return () => {
      run.stop();
      burst.setValue(1);
    };
  }, [animated, burst, expression]);
  return burst;
}
