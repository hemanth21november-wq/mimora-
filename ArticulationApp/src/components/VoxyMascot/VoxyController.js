import { useEffect, useSyncExternalStore } from 'react';
import { DEFAULT_ROBOT, robotOf } from './VoxyRobots';

/** What the learner or the app just did, and how Voxy answers for a moment. */
export const REACTIONS = {
  appOpened: { expression: 'welcome', ms: 3000 },
  lessonStarted: { expression: 'happy', ms: 2200 },
  answerCorrect: { expression: 'correct', ms: 2600 },
  answerWrong: { expression: 'encouraging', ms: 3400 },
  lessonCompleted: { expression: 'celebrating', ms: 4000 },
  tapped: { expression: 'correct', ms: 1100 },
  dailyGoalReached: { expression: 'celebrating', ms: 4500 },
};
/** Things that last as long as they last. The first one that is happening wins. */
const ACTIVITIES = ['listening', 'speaking', 'thinking'];
export const IDLE_MS = 45_000;

/** One shared state for the whole app: activity first, then a reaction, then sleep, then the screen's own mood. */
export function createVoxyController() {
  const listeners = new Set();
  const wordListeners = new Set();
  const running = Object.fromEntries(ACTIVITIES.map(a => [a, 0]));
  let reaction;
  let asleep = false;
  let robot = DEFAULT_ROBOT;
  let reactionTimer;
  let idleTimer;
  const changed = () => listeners.forEach(l => l());

  /** Any sign of the learner wakes Voxy and restarts the wait before sleeping. */
  const touch = () => {
    clearTimeout(idleTimer);
    idleTimer = setTimeout(() => {
      asleep = true;
      changed();
    }, IDLE_MS);
    if (asleep) {
      asleep = false;
      changed();
    }
  };
  const settle = () => {
    clearTimeout(reactionTimer);
    if (reaction) {
      reaction = undefined;
      changed();
    }
  };

  return {
    touch,
    settle,
    react: event => {
      const { expression, ms } = REACTIONS[event];
      touch();
      clearTimeout(reactionTimer);
      reaction = expression;
      reactionTimer = setTimeout(settle, ms);
      changed();
    },
    begin: activity => {
      touch();
      running[activity] += 1;
      changed();
    },
    end: activity => {
      touch();
      running[activity] = Math.max(0, running[activity] - 1);
      changed();
    },
    /** `mood` is the screen's own expression, shown when nothing else is going on. */
    expression: mood => ACTIVITIES.find(a => running[a]) ?? reaction ?? (asleep ? 'idle' : mood),
    subscribe: listener => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    /** Called for each word the phone speaks, so the mouth can follow the real voice. */
    word: () => wordListeners.forEach(l => l()),
    onWord: listener => {
      wordListeners.add(listener);
      return () => wordListeners.delete(listener);
    },
    /** The look the learner chose, shown everywhere at once. */
    robot: () => robot,
    wear: id => {
      const next = robotOf(id).id;
      if (next !== robot) {
        robot = next;
        changed();
      }
    },
    stop: () => {
      clearTimeout(idleTimer);
      clearTimeout(reactionTimer);
    },
  };
}

export const voxy = createVoxyController();

export const useVoxyExpression = mood => useSyncExternalStore(voxy.subscribe, () => voxy.expression(mood));

export const useVoxyRobot = () => useSyncExternalStore(voxy.subscribe, voxy.robot);

/** Reports an activity to Voxy for as long as `on` is true and the screen is open. */
export const useVoxyActivity = (activity, on) => {
  useEffect(() => {
    if (!on) {
      return;
    }
    voxy.begin(activity);
    return () => voxy.end(activity);
  }, [activity, on]);
};
