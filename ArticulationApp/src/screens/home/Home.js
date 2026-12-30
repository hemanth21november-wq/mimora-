import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Celebration } from '../../components/FeedbackCard';
import { LearningCard } from '../../components/LearningCard';
import { PrimaryButton, TextLink } from '../../components/PrimaryButton';
import { ProgressRing } from '../../components/ProgressCard';
import { Voxy } from '../../components/VoxyMascot';
import { Screen } from '../../components/Screen';
import { StreakCard } from '../../components/StreakCard';
import { T } from '../../components/Text';
import { WeeklyCard } from '../../components/WeeklyCard';
import { MESSAGES } from '../../constants/messages';
import { useAuth } from '../../context/AuthContext';
import { useProgress } from '../../context/ProgressContext';
import { TOPICS } from '../../data/content';
import { colors, radius, spacing } from '../../theme';
import { topicOfDay } from '../../utils/daily';
import { greeting } from '../../utils/dates';
import { dailyTarget, dueIds, MILESTONE_SIZES, nextMilestone, streak, wasAway } from '../../utils/learning';
import { learnedToday } from '../../utils/progress';
import { weekBadge, weeklyChallenge } from '../../utils/weekly';

/** What Voxy says, from today's progress only. It never guesses how the learner feels. */
const messageFor = ({ state, done, target, easy }) => {
  if (target > 0 && done >= target) {
    return easy
      ? { mood: 'idle', text: "That's plenty for an easy day. Rest well!" }
      : { mood: 'celebrating', text: "You reached today's goal! Anything more is a bonus." };
  }
  if (easy) {
    return { mood: 'encouraging', text: MESSAGES.easyDay };
  }
  if (wasAway(state.activity, state.today)) {
    return { mood: 'welcome', text: "It's good to see you again! Let's start small today." };
  }
  return done ? { mood: 'happy', text: `${done} down, ${target - done} to go. You're doing well!` } : { mood: 'welcome', text: MESSAGES.welcome };
};

export function Home({ navigation }) {
  const { user } = useAuth();
  const { state, dispatch } = useProgress();
  const done = learnedToday(state);
  const target = dailyTarget(state);
  const reached = done >= target;
  const easy = state.easyDay === state.today;
  const due = dueIds(state.cards, state.today).length;
  const next = state.daily.find(id => !state.cards[id]);
  const milestone = nextMilestone(state);
  const weekly = weeklyChallenge(state);
  const weekWon = !milestone && weekly.done && !state.celebrated.includes(weekBadge(weekly.week));
  const topic = TOPICS[topicOfDay(state.today)];
  const first = user?.name.split(' ')[0];
  const says = messageFor({ state, done, target, easy });

  const celebrated = () => {
    // Smaller milestones of the same kind are covered by this one.
    const ids = MILESTONE_SIZES[milestone.kind].filter(n => n <= milestone.n).map(n => `${milestone.kind}-${n}`);
    dispatch({ type: 'celebrated', ids });
  };

  const hero = (
    <>
      <View style={styles.greeting}>
        <View style={styles.flex}>
          <T variant="display" color={colors.onHeader}>{greeting(new Date().getHours())}{first ? `, ${first}` : ''}!</T>
          <T color={colors.onHeaderSecondary} style={styles.says}>{says.text}</T>
        </View>
        <Voxy mood={says.mood} size={164} style={styles.mascot} />
      </View>
      <View style={styles.goal}>
        <View style={styles.row}>
          <ProgressRing value={done} total={target} size={84} label="Words learned today">
            <T variant="heading">{done}</T>
          </ProgressRing>
          <View style={styles.flex}>
            <T variant="subheading">Today's goal</T>
            <T variant="secondary">{done} of {target} words learned</T>
          </View>
        </View>
        {next ? (
          <PrimaryButton
            icon="play"
            label={reached ? 'Learn one more' : done ? 'Continue learning' : 'Start learning'}
            onPress={() => navigation.navigate('WordDetail', { id: next, lesson: true })}
          />
        ) : (
          <PrimaryButton icon="cards" label="Review my words" onPress={() => navigation.navigate('Flashcards')} />
        )}
      </View>
      {reached ? null : (
        <TextLink
          color={colors.onHeader}
          label={easy ? 'Go back to my usual goal' : 'Need an easier day?'}
          onPress={() => dispatch({ type: 'easyDay', on: !easy })}
        />
      )}
    </>
  );

  return (
    <Screen tab hero={hero}>
      <LearningCard
        icon="words"
        title="Vocabulary"
        detail={due ? `${due} word${due === 1 ? '' : 's'} ready to review` : "See today's 10 words"}
        onPress={() => (due ? navigation.navigate('Flashcards') : navigation.navigate('Words'))}
      />
      <LearningCard
        icon="mic"
        title="Pronunciation practice"
        detail="Say a sentence and see which words came through"
        onPress={() => navigation.navigate('Articulation')}
      />
      <LearningCard
        icon="chat"
        title="Speaking challenge"
        detail={topic.title}
        onPress={() => navigation.navigate('Speaking')}
      />
      <WeeklyCard challenge={weekly} onOpen={screen => navigation.navigate(screen)} />
      <StreakCard days={streak(state.activity, state.today)} activity={state.activity} today={state.today}>
        <TextLink label="See my progress" onPress={() => navigation.navigate('Progress')} />
      </StreakCard>
      <Celebration
        visible={!!milestone}
        title={milestone ? MESSAGES[milestone.kind](milestone.n) : ''}
        detail="Every one of them started with you showing up."
        onClose={celebrated}
      />
      <Celebration
        visible={weekWon}
        title="You finished this week's challenge!"
        detail={`${weekly.title} is complete. A new challenge starts on Monday.`}
        onClose={() => dispatch({ type: 'celebrated', ids: [weekBadge(weekly.week)] })}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  greeting: { flexDirection: 'row', alignItems: 'center' },
  says: { fontSize: 17, lineHeight: 25, marginTop: spacing.xs },
  mascot: { marginRight: -spacing.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  goal: { gap: spacing.lg, padding: spacing.lg, borderRadius: radius.lg, backgroundColor: colors.white },
});
