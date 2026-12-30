import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, Easing, Linking, Modal, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { colors, radius, spacing } from '../../theme';
import { Icon } from '../Icon';
import { PrimaryButton } from '../PrimaryButton';
import { Voxy, VoxyMascot } from '../VoxyMascot';
import { T } from '../Text';

const PANELS = {
  good: { back: colors.successSoft, text: colors.successText, expression: 'correct' },
  gentle: { back: colors.primarySoft, text: colors.navy, expression: 'encouraging' },
};

/** Voxy's reaction to an answer. `good` pops in with a star; `gentle` never scolds. */
export function FeedbackCard({ tone, title, children, reward, expression, mascot = true }) {
  const reduced = useReducedMotion();
  const enter = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.spring(enter, { toValue: 1, friction: 6, tension: 90, useNativeDriver: true }).start();
  }, [enter]);
  const p = PANELS[tone];
  return (
    <Animated.View
      accessibilityLiveRegion="polite"
      style={[
        styles.panel,
        { backgroundColor: p.back },
        !reduced && { transform: [{ scale: enter.interpolate({ inputRange: [0, 1], outputRange: [0.92, 1] }) }] },
      ]}>
      {mascot ? <VoxyMascot expression={expression ?? p.expression} size={92} style={styles.mascot} /> : null}
      <View style={styles.flex}>
        <T variant="subheading" color={p.text}>{title}</T>
        {children}
        {reward ? (
          <View style={styles.reward}>
            <Icon name="star" filled size={18} color={p.text} />
            <T variant="subheading" color={p.text}>{reward}</T>
          </View>
        ) : null}
      </View>
    </Animated.View>
  );
}

export const Notice = ({ children, tone = 'yellow' }) => (
  <View style={[styles.notice, tone === 'blue' && styles.noticeBlue, tone === 'red' && styles.noticeRed]}>
    <T style={styles.noticeText} color={tone === 'red' ? colors.errorText : tone === 'blue' ? colors.navy : colors.amberText}>
      {children}
    </T>
  </View>
);

export const EmptyState = ({ mood = 'thinking', title, detail, action, onPress }) => (
  <View style={styles.empty}>
    <Voxy mood={mood} size={180} />
    <T variant="heading" center>{title}</T>
    <T variant="secondary" center>{detail}</T>
    {action ? <PrimaryButton label={action} onPress={onPress} style={styles.wide} /> : null}
  </View>
);

const PROBLEMS = {
  denied: 'I need the microphone to hear you. You can allow it whenever you are ready.',
  blocked: 'The microphone is turned off for this app. You can turn it on in your phone settings, under Permissions.',
  failed: 'That did not work. Another app may be using the microphone. Please try again.',
  quiet: 'I could not hear you clearly. Move a little closer to the phone and try again.',
  noise: 'I mostly heard background noise. If you did speak, play it back to check, or try closer to the phone.',
  short: 'That was very short. Tap start, say it, then tap stop.',
  nospeech: 'I did not catch any words that time. Take a breath and try again when you are ready.',
  offline: 'Turning speech into text needs an internet connection. You can still record and listen to yourself.',
  unavailable: 'This phone has no speech recognition service. You can still record and listen to yourself.',
};

export const MicProblem = ({ problem }) =>
  problem ? (
    <View accessibilityLiveRegion="polite" style={styles.problem}>
      <Notice>{PROBLEMS[problem] ?? PROBLEMS.failed}</Notice>
      {problem === 'blocked' ? <PrimaryButton kind="quiet" label="Open phone settings" onPress={() => Linking.openSettings()} /> : null}
    </View>
  ) : null;

const CONFETTI = [colors.primary, colors.accent, colors.sky, colors.white];

function Confetti() {
  const { height } = useWindowDimensions();
  const fall = useRef(new Animated.Value(0)).current;
  const bits = useMemo(
    () => Array.from({ length: 26 }, (_, i) => ({ left: `${(i * 37) % 100}%`, delay: (i % 7) / 14, color: CONFETTI[i % 4], turn: (i % 2 ? 1 : -1) * (180 + i * 20) })),
    [],
  );
  useEffect(() => {
    Animated.timing(fall, { toValue: 1, duration: 2600, easing: Easing.linear, useNativeDriver: true }).start();
  }, [fall]);
  return (
    <View style={[StyleSheet.absoluteFill, styles.noTouch]}>
      {bits.map((b, i) => (
        <Animated.View
          key={i}
          style={[
            styles.bit,
            { left: b.left, backgroundColor: b.color },
            {
              transform: [
                { translateY: fall.interpolate({ inputRange: [b.delay, 1], outputRange: [-30, height], extrapolate: 'clamp' }) },
                { rotate: fall.interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${b.turn}deg`] }) },
              ],
            },
          ]}
        />
      ))}
    </View>
  );
}

/** Full-screen applause for a milestone. */
export function Celebration({ visible, title, detail, onClose }) {
  const reduced = useReducedMotion();
  return (
    <Modal visible={visible} transparent animationType="fade" statusBarTranslucent navigationBarTranslucent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <ScrollView contentContainerStyle={styles.middle} showsVerticalScrollIndicator={false}>
        <View style={styles.sheet}>
          <Voxy mood="celebrating" size={200} />
          <T variant="heading" center>{title}</T>
          <T center>{detail}</T>
          <PrimaryButton label="Keep going" onPress={onClose} style={styles.wide} />
        </View>
        </ScrollView>
        {visible && !reduced ? <Confetti /> : null}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  mascot: { marginHorizontal: -spacing.sm },
  noTouch: { pointerEvents: 'none' },
  panel: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.lg, borderRadius: radius.lg },
  reward: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, marginTop: spacing.xs },
  notice: { padding: spacing.md, borderRadius: radius.sm, backgroundColor: colors.amberSoft },
  noticeBlue: { backgroundColor: colors.primarySoft },
  noticeRed: { backgroundColor: colors.errorSoft },
  noticeText: { fontSize: 15, lineHeight: 21 },
  problem: { gap: spacing.sm },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.md, paddingVertical: spacing.xl },
  wide: { alignSelf: 'stretch' },
  bit: { position: 'absolute', top: 0, width: 9, height: 14, borderRadius: 3 },
  middle: { flexGrow: 1, justifyContent: 'center', padding: spacing.xl },
  backdrop: { flex: 1, backgroundColor: 'rgba(8, 22, 88, 0.60)' },
  sheet: { width: '100%', maxWidth: 440, alignSelf: 'center', alignItems: 'center', gap: spacing.md, padding: spacing.xl, borderRadius: radius.xl, backgroundColor: colors.white },
});
