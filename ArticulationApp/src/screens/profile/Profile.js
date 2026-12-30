import React, { useState } from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';
import { Notice } from '../../components/FeedbackCard';
import { Card, LearningCard } from '../../components/LearningCard';
import { PrimaryButton, TextLink } from '../../components/PrimaryButton';
import { VoxyMascot } from '../../components/VoxyMascot';
import { Screen } from '../../components/Screen';
import { T } from '../../components/Text';
import { useAuth } from '../../context/AuthContext';
import { useProgress } from '../../context/ProgressContext';
import { LEVELS } from '../../data/content';
import { LANGUAGES } from '../../data/translations';
import { colors, radius, spacing } from '../../theme';

const AVATARS = [
  { id: 'happy', back: colors.primarySoft },
  { id: 'welcome', back: colors.primary },
  { id: 'thinking', back: colors.sky },
  { id: 'celebrating', back: colors.accent },
  { id: 'idle', back: colors.text },
];
const SYNC = { saving: 'Saving to your account…', saved: 'Saved to your account', offline: 'Saved on this phone. It will sync when you are online.' };

const Row = ({ label, value }) => (
  <View style={styles.row}>
    <T variant="secondary">{label}</T>
    <T variant="subheading" style={styles.value}>{value}</T>
  </View>
);

/** Shown until the learner has opened the link in their confirmation email. */
function ConfirmEmail() {
  const { refreshUser, resendVerification } = useAuth();
  const [note, setNote] = useState();
  const [busy, setBusy] = useState(false);
  const run = work => async () => {
    setBusy(true);
    try {
      setNote(await work());
    } catch (e) {
      setNote(e.message);
    }
    setBusy(false);
  };
  const check = run(async () => ((await refreshUser()).verified ? undefined : 'Not confirmed yet. Please open the link in the email first.'));
  const resend = run(async () => {
    await resendVerification();
    return 'Sent. It can take a minute, and may land in spam.';
  });
  return (
    <Card>
      <T variant="subheading">Confirm your email</T>
      <T variant="secondary">Open the link we emailed you, so you can always get back into your account.</T>
      {note ? <Notice tone="blue">{note}</Notice> : null}
      <PrimaryButton kind="secondary" label="I've confirmed it" disabled={busy} onPress={check} />
      <TextLink label="Send the email again" onPress={busy ? undefined : resend} />
    </Card>
  );
}

export function Profile({ navigation }) {
  const { user, logout } = useAuth();
  const { state, dispatch, sync } = useProgress();
  const [choosing, setChoosing] = useState(false);
  const [problem, setProblem] = useState();
  const avatar = AVATARS.find(a => a.id === state.avatar) ?? AVATARS[0];
  const { level, language, target } = state.prefs;

  const leave = () => logout().catch(e => setProblem(e.message));
  const askToLeave = () =>
    Alert.alert('Log out?', 'Your progress is saved in your account.', [
      { text: 'Stay', style: 'cancel' },
      { text: 'Log out', onPress: leave },
    ]);

  return (
    <Screen tab title="Profile">
      <Card style={styles.top}>
        <Pressable accessibilityRole="button" accessibilityLabel="Change profile picture" onPress={() => setChoosing(!choosing)}>
          <View style={[styles.avatar, { backgroundColor: avatar.back }]}>
            <VoxyMascot expression={avatar.id} size={112} />
          </View>
          <T variant="button" center color={colors.primary}>{choosing ? 'Close' : 'Change picture'}</T>
        </Pressable>
        {choosing ? (
          <View style={styles.choices}>
            {AVATARS.map(a => (
              <Pressable
                key={a.id}
                accessibilityRole="button"
                accessibilityLabel={`Picture: ${a.id} Voxy`}
                accessibilityState={{ selected: a.id === avatar.id }}
                onPress={() => {
                  dispatch({ type: 'avatar', avatar: a.id });
                  setChoosing(false);
                }}
                style={[styles.choice, { backgroundColor: a.back }, a.id === avatar.id && styles.chosen]}>
                <VoxyMascot animated={false} expression={a.id} size={46} />
              </Pressable>
            ))}
          </View>
        ) : null}
        <T variant="heading" center>{user?.name || (user ? 'Learner' : 'Guest learner')}</T>
        <T variant="secondary" center>{user ? user.email : 'Your progress is saved on this phone only.'}</T>
        {user && SYNC[sync] ? <T variant="small" center>{SYNC[sync]}</T> : null}
      </Card>
      {user && !user.verified ? <ConfirmEmail /> : null}
      <Card>
        <Row label="English level" value={LEVELS[level - 1].label} />
        <Row label="Native language" value={LANGUAGES.find(l => l.id === language)?.label ?? 'Another language'} />
        <Row label="Daily target" value={`${target} words`} />
      </Card>
      <LearningCard icon="settings" title="Settings" detail="Your Voxy, level, language and daily target" onPress={() => navigation.navigate('Settings')} />
      {problem ? <Notice>{problem}</Notice> : null}
      {user ? (
        <PrimaryButton kind="danger" label="Log out" onPress={askToLeave} />
      ) : (
        <PrimaryButton kind="quiet" label="Log in or create an account" onPress={leave} />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: { alignItems: 'center' },
  avatar: { width: 120, height: 120, borderRadius: 60, alignSelf: 'center', alignItems: 'center', justifyContent: 'center' },
  choices: { flexDirection: 'row', gap: spacing.sm },
  choice: { width: 54, height: 54, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: colors.white },
  chosen: { borderColor: colors.primary },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md },
  value: { flexShrink: 1, textAlign: 'right' },
});
