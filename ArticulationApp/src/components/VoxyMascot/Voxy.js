import { NavigationContext } from '@react-navigation/native';
import React, { useContext, useEffect, useState } from 'react';
import { AppState, Pressable, StyleSheet, View } from 'react-native';
import { useLayout } from '../../hooks/useLayout';
import { loadLook } from '../../services/progressService';
import { colors, radius, shadows, spacing } from '../../theme';
import { FadeIn } from '../FadeIn';
import { T } from '../Text';
import { useVoxyExpression, voxy } from './VoxyController';
import { FULL_FROM, VoxyMascot } from './VoxyMascot';

/** True while this screen is the one in front. Also works outside navigation. */
function useOnScreen() {
  const navigation = useContext(NavigationContext);
  const [front, setFront] = useState(() => navigation?.isFocused() ?? true);
  useEffect(() => {
    if (!navigation) {
      return;
    }
    const offs = [navigation.addListener('focus', () => setFront(true)), navigation.addListener('blur', () => setFront(false))];
    return () => offs.forEach(off => off());
  }, [navigation]);
  return front;
}

/**
 * Voxy following the learner across the app. `mood` is what it shows when nothing special is happening.
 * `size` is for an ordinary phone; it adapts to smaller and larger screens.
 */
export function Voxy({ mood = 'happy', size = 120, ...props }) {
  const layout = useLayout();
  const front = useOnScreen();
  const live = useVoxyExpression(mood);
  // Screens left behind rest quietly instead of animating unseen.
  const [pokes, setPokes] = useState(0);
  const poke = () => {
    setPokes(pokes + 1);
    voxy.react('tapped');
  };
  // Only for fun, so screen readers skip the button and read the picture.
  return (
    <Pressable accessible={false} onPress={poke}>
      <VoxyMascot {...props} size={Math.round(size * layout.voxy)} full={size >= FULL_FROM} pokes={pokes} animated={front} expression={front ? live : mood} />
    </Pressable>
  );
}

/** Voxy beside a speech balloon. */
export const VoxySays = ({ mood, size = 104, children }) => (
  <View style={styles.row}>
    <Voxy mood={mood} size={size} />
    {/* A new sentence pops in as a new balloon. */}
    <FadeIn key={String(children)} from="small" style={styles.balloon}>
      <View style={styles.tail} />
      <T variant="subheading">{children}</T>
    </FadeIn>
  </View>
);

/** Wraps the app: greets when it opens and notices touches, so Voxy sleeps only when nobody is there. */
export function VoxyPresence({ children }) {
  useEffect(() => {
    voxy.react('appOpened');
    loadLook().then(id => id && voxy.wear(id));
    const sub = AppState.addEventListener('change', s => s === 'active' && voxy.react('appOpened'));
    return () => {
      sub.remove();
      voxy.stop();
    };
  }, []);
  const notice = () => {
    voxy.touch();
    return false;
  };
  return (
    <View style={styles.fill} onStartShouldSetResponderCapture={notice}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  balloon: { flex: 1, padding: spacing.lg, borderRadius: radius.lg, backgroundColor: colors.white, ...shadows.soft },
  tail: { position: 'absolute', left: -6, top: '50%', width: 14, height: 14, backgroundColor: colors.white, transform: [{ rotate: '45deg' }] },
});
