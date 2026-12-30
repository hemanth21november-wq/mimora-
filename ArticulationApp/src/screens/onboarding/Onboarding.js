import React, { useEffect, useState } from 'react';
import { BackHandler, StyleSheet, View } from 'react-native';
import { FadeIn } from '../../components/FadeIn';
import { ChoiceList, LanguageChoice } from '../../components/Inputs';
import { IconButton, PrimaryButton, TextLink } from '../../components/PrimaryButton';
import { ProgressBar } from '../../components/ProgressBar';
import { Voxy, VoxySays } from '../../components/VoxyMascot';
import { Screen } from '../../components/Screen';
import { T } from '../../components/Text';
import { useProgress } from '../../context/ProgressContext';
import { LEVELS, REASONS, TIMES } from '../../data/content';
import { colors, spacing } from '../../theme';
import { LevelTest } from './LevelTest';

const STEPS = ['welcome', 'level', 'language', 'reason', 'minutes', 'ready'];

export function Onboarding() {
  const { state, dispatch } = useProgress();
  const [i, setI] = useState(0);
  const [checking, setChecking] = useState(false);
  const [found, setFound] = useState(false);
  // Answers start empty so each question is a real choice; the language may be known from before.
  const [answers, setAnswers] = useState(state.activity && Object.keys(state.activity).length ? { language: state.prefs.language } : {});
  const step = STEPS[i];
  const set = key => value => {
    setFound(false);
    setAnswers({ ...answers, [key]: value });
  };

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (checking) {
        setChecking(false);
      } else if (i > 0) {
        setI(i - 1);
      } else {
        return false;
      }
      return true;
    });
    return () => sub.remove();
  }, [checking, i]);

  if (checking) {
    return (
      <LevelTest
        backLabel="Choose my level myself"
        onBack={() => setChecking(false)}
        onDone={level => {
          setAnswers({ ...answers, level });
          setFound(true);
          setChecking(false);
        }}
      />
    );
  }

  const time = TIMES.find(t => t.id === answers.minutes);
  const finish = () => dispatch({ type: 'onboard', prefs: { ...answers, target: time.target } });
  const questions = {
    level: {
      mood: found ? 'celebrating' : 'thinking',
      ask: found ? `${LEVELS[answers.level - 1].label} looks like a good fit. You can change it.` : 'What is your current English level?',
      body: (
        <>
          <ChoiceList options={LEVELS} value={answers.level} onChange={set('level')} />
          <TextLink label="Not sure? Take a 2-minute test" onPress={() => setChecking(true)} />
        </>
      ),
    },
    language: {
      mood: 'happy',
      ask: "What is your native language? I'll show meanings in it.",
      body: <LanguageChoice value={answers.language} onChange={set('language')} />,
    },
    reason: {
      mood: 'encouraging',
      ask: 'Why do you want to improve your English?',
      body: <ChoiceList options={REASONS} value={answers.reason} onChange={set('reason')} />,
    },
    minutes: {
      mood: 'encouraging',
      ask: 'How much time can you practise daily? Small is great.',
      body: <ChoiceList options={TIMES} value={answers.minutes} onChange={set('minutes')} />,
    },
  };
  const q = questions[step];

  if (!q) {
    const first = step === 'welcome';
    return (
      <Screen
        full
        hero={
          <View style={styles.center}>
            <Voxy mood={first ? 'welcome' : 'celebrating'} size={260} />
            <T variant="display" center color={colors.onHeader}>{first ? "Hi, I'm Voxy!" : "You're all set!"}</T>
          </View>
        }
        footer={<PrimaryButton label={first ? 'Get started' : 'Start learning'} onPress={first ? () => setI(1) : finish} />}>
        <T center style={styles.lead}>
          {first
            ? "I'll help you learn new words and say them with confidence. Four quick questions first."
            : `Your goal is ${time.target} words a day. Mistakes are welcome here; they are how we learn.`}
        </T>
      </Screen>
    );
  }
  return (
    <Screen
      full
      hero={
        <>
          <View style={styles.top}>
            <IconButton icon="left" label="Back" size={44} tint={colors.white} onPress={() => setI(i - 1)} />
            <View style={styles.flex}>
              <ProgressBar value={i} total={STEPS.length - 1} label="Setup" />
            </View>
          </View>
          <VoxySays mood={q.mood} size={120}>{q.ask}</VoxySays>
        </>
      }
      footer={<PrimaryButton label="Continue" disabled={answers[step] === undefined} onPress={() => setI(i + 1)} />}>
      <FadeIn key={step} from="right" style={styles.body}>{q.body}</FadeIn>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  body: { gap: spacing.md },
  center: { alignItems: 'center', gap: spacing.sm, paddingTop: spacing.xl, paddingBottom: spacing.sm },
  lead: { fontSize: 18, lineHeight: 27, paddingTop: spacing.md },
  top: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
});
