import React, { createContext, useContext, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { clearLocal, loadLocal, same, saveLocal, saveLook, syncRemote } from '../services/progressService';
import { voxy } from '../components/VoxyMascot/VoxyController';
import { dailyTarget } from '../utils/learning';
import { hasProgress, initialState, learnedToday, reducer } from '../utils/progress';

const SAVE_DELAY = 2500;
const RETRY_DELAY = 30000;
const Context = createContext(null);

/**
 * Holds the learner's progress. It is always saved on the phone; with an account it is also saved to
 * Firestore. Give it a `key` per account, so one learner never sees another's progress.
 */
export function ProgressProvider({ uid, children, loading = null }) {
  const [state, dispatch] = useReducer((s, a) => reducer(s, a), undefined, () => initialState());
  const [ready, setReady] = useState(false);
  const [sync, setSync] = useState(uid ? 'saving' : 'local');
  const [attempt, setAttempt] = useState(0);
  const latest = useRef(state);
  latest.current = state;

  useEffect(() => {
    let alive = true;
    const load = async () => {
      let saved = await loadLocal(uid);
      // With a copy on this phone the app opens at once, and the first save joins the account's copy.
      if (uid && !saved) {
        try {
          saved = await syncRemote(uid);
          if (!saved) {
            // A brand-new account takes over what was learned without one.
            const guest = await loadLocal();
            if (guest && (guest.onboarded || hasProgress(guest))) {
              saved = guest;
              await saveLocal(uid, guest);
              await clearLocal();
            }
          }
        } catch (e) {
          console.log('Account progress is unavailable for now:', e?.message);
          setSync('offline');
        }
      }
      if (alive) {
        if (saved) {
          dispatch({ type: 'hydrate', state: saved });
        }
        setReady(true);
      }
    };
    load();
    return () => {
      alive = false;
    };
  }, [uid]);

  useEffect(() => {
    if (ready) {
      saveLocal(uid, state);
    }
  }, [ready, state, uid]);

  useEffect(() => {
    if (!ready || !uid) {
      return;
    }
    let alive = true;
    let timer;
    const push = async () => {
      const sent = latest.current;
      try {
        const joined = await syncRemote(uid, sent);
        if (!alive) {
          return; // Something changed meanwhile, and that change has its own save.
        }
        if (same(joined, sent)) {
          setSync('saved');
        } else {
          dispatch({ type: 'hydrate', state: joined }); // Another phone had more.
        }
      } catch (e) {
        console.log('Could not sync yet:', e?.message);
        if (alive) {
          setSync('offline');
          timer = setTimeout(() => setAttempt(n => n + 1), RETRY_DELAY);
        }
      }
    };
    setSync(now => (now === 'offline' ? now : 'saving'));
    timer = setTimeout(push, SAVE_DELAY);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [attempt, ready, state, uid]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', s => {
      if (s === 'active') {
        dispatch({ type: 'newDay' });
        setAttempt(n => n + 1); // Picks up what another phone saved.
      }
    });
    return () => sub.remove();
  }, []);

  const look = state.prefs.voxy;
  useEffect(() => {
    if (ready) {
      voxy.wear(look);
      saveLook(voxy.robot());
    }
  }, [look, ready]);

  // Only a word learned just now can reach the goal, not loading saved progress or choosing a smaller goal.
  const learned = learnedToday(state);
  const target = dailyTarget(state);
  const before = useRef();
  useEffect(() => {
    if (ready && before.current !== undefined && learned === before.current + 1 && learned === target) {
      voxy.react('dailyGoalReached');
    }
    before.current = ready ? learned : undefined;
  }, [learned, ready, target]);

  const value = useMemo(() => ({ state, dispatch, sync }), [state, sync]);
  return ready ? <Context.Provider value={value}>{children}</Context.Provider> : loading;
}

export const useProgress = () => {
  const value = useContext(Context);
  if (!value) {
    throw new Error('useProgress must be used inside ProgressProvider');
  }
  return value;
};
