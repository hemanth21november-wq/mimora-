import React, { useState } from 'react';
import { KeyboardAvoidingView, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, gradients, spacing } from '../../theme';
import { FadeIn } from '../FadeIn';
import { useLayout } from '../../hooks/useLayout';
import { useAuth } from '../../context/AuthContext';
import { isConfigured } from '../../services/firebase';
import { IconButton, TextLink } from '../PrimaryButton';
import { T } from '../Text';
import { Voxy } from '../VoxyMascot';

const VOXY = 208;

/** Voxy closes its eyes while a password is typed. Spread `private` on password fields. */
export function useVoxyManners(mood) {
  const [typing, setTyping] = useState(false);
  return { mood: typing ? 'shy' : mood, private: { onFocus: () => setTyping(true), onBlur: () => setTyping(false) } };
}

/** The pages before login: Voxy looks over the top of a white sheet that holds the form. */
export function AuthPage({ title, detail, mood, onBack, children }) {
  const insets = useSafeAreaInsets();
  const { sideways, voxy } = useLayout();
  const top = (
    <View style={[styles.top, sideways && [styles.topBeside, { paddingLeft: insets.left + spacing.xl }]]}>
      <View style={styles.words}>
        {onBack ? (
          <View style={styles.back}>
            <IconButton icon="left" label="Back" onPress={onBack} color={colors.white} tint="rgba(255, 255, 255, 0.14)" size={44} />
          </View>
        ) : (
          <T variant="button" color={colors.sky}>Mimora</T>
        )}
        <T variant="display" color={colors.onHeader} accessibilityRole="header">{title}</T>
        <T color={colors.onHeaderSecondary}>{detail}</T>
      </View>
      {/* The figure is narrower than its square, and its legs are behind the sheet. */}
      <Voxy mood={mood} size={VOXY} style={{ marginHorizontal: -26 * voxy, marginBottom: sideways ? 0 : -48 * voxy }} />
    </View>
  );
  return (
    <KeyboardAvoidingView behavior="padding" style={styles.page}>
      {/* Stays put while the page scrolls, so the light status bar icons are always on blue. */}
      <View style={[styles.status, { height: insets.top }]} />
      <View style={[styles.fill, sideways && styles.row]}>
        {/* Beside the form on a phone held sideways. The form keeps its place, so nothing typed is lost. */}
        {sideways ? top : null}
        <ScrollView style={styles.fill} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={styles.grow}>
          {sideways ? null : top}
          <View style={[styles.sheet, sideways && [styles.sheetBeside, { paddingRight: insets.right + spacing.xl }], { paddingBottom: spacing.lg + insets.bottom }]}>
            <FadeIn style={styles.form}>{children}</FadeIn>
          </View>
        </ScrollView>
      </View>
    </KeyboardAvoidingView>
  );
}

/** Learners need an account. Only a copy of the app without Firebase settings lets them in without one. */
export function GuestLink() {
  const { continueAsGuest } = useAuth();
  return isConfigured ? null : <TextLink label="Continue without an account" onPress={continueAsGuest} />;
}

/** A line with "or" in the middle, between two ways to do the same thing. */
export const Or = () => (
  <View style={styles.or}>
    <View style={styles.line} />
    <T variant="secondary">or</T>
    <View style={styles.line} />
  </View>
);

// Keeps lines a comfortable length on tablets.
const column = { width: '100%', maxWidth: 560, alignSelf: 'center' };

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.primary, ...gradients.header },
  status: { backgroundColor: colors.navy },
  grow: { flexGrow: 1 },
  top: { ...column, flexDirection: 'row', alignItems: 'flex-end', paddingLeft: spacing.xl, paddingTop: spacing.lg, overflow: 'hidden' },
  words: { flex: 1, alignSelf: 'center', gap: spacing.xs, paddingBottom: spacing.xl },
  back: { alignSelf: 'flex-start', marginLeft: -spacing.xs, marginBottom: spacing.xs },
  fill: { flex: 1 },
  row: { flexDirection: 'row' },
  topBeside: { width: '42%', alignItems: 'center', paddingRight: spacing.lg },
  sheetBeside: { borderTopRightRadius: 0, borderBottomLeftRadius: 28, justifyContent: 'center' },
  sheet: {
    flexGrow: 1,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xl,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    backgroundColor: colors.white,
  },
  form: { ...column, gap: spacing.lg },
  or: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  line: { flex: 1, height: 1, backgroundColor: colors.border },
});
