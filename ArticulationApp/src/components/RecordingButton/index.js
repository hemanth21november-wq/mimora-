import React, { useEffect, useRef } from 'react';
import { Animated, Pressable, StyleSheet, View } from 'react-native';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { colors, spacing } from '../../theme';
import { Icon } from '../Icon';
import { T } from '../Text';

const SIZE = 96;

/** Large microphone. While `active`, rings spread from it and it becomes a stop button. */
export function RecordingButton({ active, busy, label, onPress }) {
  const reduced = useReducedMotion();
  const pulse = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    pulse.setValue(0);
    if (!active || reduced) {
      return;
    }
    const loop = Animated.loop(Animated.timing(pulse, { toValue: 1, duration: 1800, useNativeDriver: true }));
    loop.start();
    return () => loop.stop();
  }, [active, pulse, reduced]);
  const ring = grow => ({
    opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [active ? 0.5 : 0, 0] }),
    transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, grow] }) }],
  });
  return (
    <View style={styles.wrap}>
      <View style={styles.space}>
        <Animated.View style={[styles.ring, ring(1.7)]} />
        <Animated.View style={[styles.ring, ring(1.35)]} />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={label}
          accessibilityState={{ busy: !!busy, disabled: !!busy }}
          disabled={busy}
          onPress={onPress}
          style={({ pressed }) => [pressed && styles.pressed, busy && styles.busy]}>
          {/* Keyed so it remounts: Android drops the rounded corners if a background only appears later. */}
          <View key={String(!!active)} style={[styles.face, active ? styles.active : styles.ready]}>
            <Icon name={active ? 'stop' : 'mic'} filled={active} size={42} color={colors.white} />
          </View>
        </Pressable>
      </View>
      <T variant="subheading" center>{label}</T>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', gap: spacing.xs },
  space: { width: SIZE * 1.7, height: SIZE * 1.35, alignItems: 'center', justifyContent: 'center' },
  ring: { position: 'absolute', width: SIZE, height: SIZE, borderRadius: SIZE / 2, backgroundColor: colors.accent },
  face: { width: SIZE, height: SIZE, borderRadius: SIZE / 2, alignItems: 'center', justifyContent: 'center' },
  ready: { backgroundColor: colors.primary },
  active: { backgroundColor: colors.text },
  pressed: { transform: [{ scale: 0.95 }] },
  busy: { opacity: 0.55 },
});
