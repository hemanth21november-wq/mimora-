import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { FadeIn } from '../../components/FadeIn';
import { Icon } from '../../components/Icon';
import { Segments } from '../../components/Inputs';
import { Card } from '../../components/LearningCard';
import { ProgressCard, ProgressRing, WeekChart } from '../../components/ProgressCard';
import { VoxySays } from '../../components/VoxyMascot';
import { Screen } from '../../components/Screen';
import { T } from '../../components/Text';
import { WeeklyCard } from '../../components/WeeklyCard';
import { useProgress } from '../../context/ProgressContext';
import { colors, spacing } from '../../theme';
import { achievements, quizzesDone, speakingSessions } from '../../utils/achievements';
import { lastDays } from '../../utils/dates';
import { CHALLENGE_DAYS, challengeDays, learnedOn, longestStreak, streak } from '../../utils/learning';
import { weeklyChallenge } from '../../utils/weekly';

/** A percentage from only a few answers would be unfair and discouraging. */
const FAIR_SAMPLE = 10;
const VIEWS = [
  { id: 'activity', label: 'Activities' },
  { id: 'words', label: 'New words' },
];
const plural = (n, one) => (n === 1 ? one : `${one}s`);

const Badge = ({ badge }) => (
  <View
    accessible
    accessibilityLabel={`${badge.title}: ${badge.earned ? 'earned' : `${badge.have} of ${badge.need}`}`}
    style={styles.badge}>
    <FadeIn key={String(badge.earned)} from="small" delay={300} still={!badge.earned} style={[styles.medal, badge.earned && styles.earned]}>
      <Icon name={badge.icon} size={26} color={badge.earned ? colors.white : colors.textSecondary} />
    </FadeIn>
    <T variant="small" center color={colors.text}>{badge.title}</T>
    <T variant="small" center color={badge.earned ? colors.primary : colors.textSecondary}>
      {badge.earned ? 'Earned' : `${badge.have} of ${badge.need}`}
    </T>
  </View>
);

export function Progress({ navigation }) {
  const { state } = useProgress();
  const [view, setView] = useState('activity');
  const { activity, cards, quiz, today } = state;
  const words = Object.keys(cards).length;
  const days = challengeDays(activity);
  const speaking = speakingSessions(state);
  const quizzes = quizzesDone(state);
  const accuracy = quiz.asked >= FAIR_SAMPLE ? quiz.correct / quiz.asked : undefined;
  const badges = achievements(state);
  const earned = badges.filter(b => b.earned).length;
  const week = lastDays(today, 7).map(day => ({ day, value: view === 'words' ? learnedOn(cards, day) : activity[day] ?? 0 }));

  return (
    <Screen
      tab
      title="Progress"
      hero={
        <VoxySays mood={days ? 'celebrating' : 'welcome'} size={124}>
          {days ? `You've practised on ${days} ${plural(days, 'day')}. ${days === 1 ? 'What a start!' : 'They all count!'}` : 'Your story starts with one word.'}
        </VoxySays>
      }>
      <Card>
        <View style={styles.challenge}>
          <ProgressRing value={days} total={CHALLENGE_DAYS} size={104} width={10} label="30-day challenge">
            <T variant="heading">{days}</T>
            <T variant="small" color={colors.textSecondary}>of {CHALLENGE_DAYS}</T>
          </ProgressRing>
          <View style={styles.flex}>
            <T variant="subheading">30-day challenge</T>
            <T variant="secondary">Each day you practise moves the ring. Missed days never take any away.</T>
          </View>
        </View>
      </Card>

      <WeeklyCard challenge={weeklyChallenge(state)} onOpen={screen => navigation.navigate(screen)} />

      <View style={styles.stats}>
        <ProgressCard icon="words" value={words} label={`${plural(words, 'word')} learned`} />
        <ProgressCard icon="flame" value={streak(activity, today)} label="current streak" />
        <ProgressCard icon="check" value={accuracy === undefined ? undefined : Math.round(accuracy * 100)} suffix="%" share={accuracy} label="quiz accuracy" />
        <ProgressCard icon="mic" value={speaking} label={`speaking ${plural(speaking, 'session')}`} />
        <ProgressCard icon="quiz" value={quizzes} label={quizzes === 1 ? 'quiz completed' : 'quizzes completed'} />
        <ProgressCard icon="star" value={longestStreak(activity)} label="longest streak" />
      </View>

      <Card>
        <T variant="subheading">Weekly activity</T>
        <Segments options={VIEWS} value={view} onChange={setView} />
        <WeekChart key={view} days={week} today={today} unit={view === 'words' ? 'New words' : 'Activities'} />
        {week.every(d => !d.value) ? <T variant="secondary" center>Your first bar will appear after today's practice.</T> : null}
      </Card>

      <Card>
        <View style={styles.between}>
          <T variant="subheading">Achievements</T>
          <T variant="subheading" color={colors.primary}>{earned} of {badges.length}</T>
        </View>
        <View style={styles.badges}>
          {badges.map(b => (
            <Badge key={b.id} badge={b} />
          ))}
        </View>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  between: { flexDirection: 'row', justifyContent: 'space-between' },
  challenge: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  stats: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  badges: { flexDirection: 'row', flexWrap: 'wrap', rowGap: spacing.lg },
  badge: { width: '33.33%', alignItems: 'center', paddingHorizontal: spacing.xs },
  medal: { width: 58, height: 58, marginBottom: spacing.xs, borderRadius: 29, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.disabled },
  earned: { backgroundColor: colors.primary },
});
