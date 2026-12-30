import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { useVoxyActivity } from '../components/VoxyMascot/VoxyController';
import { askForMicrophone, startRecognition, stopRecognition, stopSpeaking } from '../services/speechService';
import { LEVELS } from '../utils/levels';

const FINISH_MS = 3000;
/** The recogniser needs a moment to close before it can start again. */
const RESUME_MS = 400;
const MAX_RESUMES_WITHOUT_WORDS = 5;

/**
 * Turns speech into text. Phases: idle, starting, listening, finishing, done.
 * `onDone(text)` is called once per attempt that heard any words.
 * Phones end recognition by themselves after a short pause. With `keepGoing` it starts again and adds
 * to what was heard, until `stop` is called or nothing is said for `silenceMs`.
 */
export function useSpeechToText({ silenceMs, onDone, keepGoing }) {
  const [phase, setPhaseState] = useState('idle');
  const [transcript, setTranscript] = useState('');
  const [problem, setProblem] = useState();
  const [levels, setLevels] = useState([]);
  const phaseRef = useRef('idle');
  useVoxyActivity('listening', phase === 'listening');
  useVoxyActivity('thinking', phase === 'finishing');
  const text = useRef('');
  const mounted = useRef(true);
  const detach = useRef(() => {});
  const timer = useRef();
  const resumeTimer = useRef();
  const done = useRef(onDone);
  done.current = onDone;

  const setPhase = useCallback(p => {
    phaseRef.current = p;
    if (mounted.current) {
      setPhaseState(p);
    }
  }, []);

  const finish = useCallback(
    found => {
      if (!['starting', 'listening', 'finishing'].includes(phaseRef.current)) {
        return;
      }
      clearTimeout(timer.current);
      clearTimeout(resumeTimer.current);
      resumeTimer.current = undefined;
      detach.current();
      // Words already heard matter more than an error at the end.
      const heard = text.current;
      setProblem(heard ? undefined : found ?? 'nospeech');
      setPhase(heard ? 'done' : 'idle');
      if (heard && mounted.current) {
        done.current?.(heard);
      }
    },
    [setPhase],
  );

  const stop = useCallback(() => {
    if (!['starting', 'listening'].includes(phaseRef.current)) {
      return;
    }
    if (resumeTimer.current) {
      finish(); // Nothing is running between two sessions.
      return;
    }
    setPhase('finishing');
    stopRecognition();
    // Some phones never report the end.
    timer.current = setTimeout(() => finish(), FINISH_MS);
  }, [finish, setPhase]);

  /** Resolves to true once listening has been requested. */
  const start = useCallback(async () => {
    if (!['idle', 'done'].includes(phaseRef.current)) {
      return false;
    }
    setPhase('starting');
    setProblem(undefined);
    setTranscript('');
    setLevels([]);
    text.current = '';
    stopSpeaking();
    const refused = await askForMicrophone().catch(() => 'failed');
    if (refused || !mounted.current) {
      setProblem(refused);
      setPhase('idle');
      return false;
    }
    let heardAt = Date.now();
    let emptyResumes = 0;
    const listen = resumed => {
      const before = text.current;
      const left = silenceMs - (Date.now() - heardAt);
      const ended = reason => {
        const pause = Date.now() - heardAt;
        const canResume = keepGoing && phaseRef.current === 'listening' && (!reason || reason === 'nospeech' || reason === 'failed');
        // The phone's timer is only accurate to a second.
        if (!canResume || pause > silenceMs - 1000 || emptyResumes >= MAX_RESUMES_WITHOUT_WORDS) {
          finish(reason);
          return;
        }
        detach.current();
        emptyResumes += 1;
        clearTimeout(resumeTimer.current);
        resumeTimer.current = setTimeout(() => {
          resumeTimer.current = undefined;
          try {
            listen(true);
          } catch (e) {
            console.warn('Could not keep listening', e);
            finish();
          }
        }, RESUME_MS);
      };
      detach.current = startRecognition({
        silenceMs: resumed ? Math.max(1000, left) : silenceMs,
        quiet: resumed,
        onReady: () => phaseRef.current === 'starting' && setPhase('listening'),
        onText: t => {
          if (!t) {
            return;
          }
          heardAt = Date.now();
          emptyResumes = 0;
          text.current = before ? `${before} ${t}` : t;
          setTranscript(text.current);
        },
        onStop: () => ended(),
        onProblem: (p, trace) => {
          if (p !== 'nospeech') {
            console.log('Speech recognition:', p, trace);
          }
          ended(p);
        },
        onLevel: v => setLevels(l => [...l.slice(1 - LEVELS), Math.min(1, Math.max(0, v))]),
      });
    };
    try {
      listen(false);
      return true;
    } catch (e) {
      console.warn('Could not start speech recognition', e);
      setProblem('unavailable');
      setPhase('idle');
      return false;
    }
  }, [finish, keepGoing, setPhase, silenceMs]);

  const clear = useCallback(() => {
    if (['idle', 'done'].includes(phaseRef.current)) {
      setPhase('idle');
      setProblem(undefined);
      setTranscript('');
      text.current = '';
    }
  }, [setPhase]);

  useEffect(() => {
    mounted.current = true;
    // The microphone must never stay open after the learner leaves.
    const sub = AppState.addEventListener('change', s => s === 'background' && stop());
    return () => {
      mounted.current = false;
      sub.remove();
      clearTimeout(timer.current);
      clearTimeout(resumeTimer.current);
      if (['starting', 'listening', 'finishing'].includes(phaseRef.current)) {
        phaseRef.current = 'idle';
        detach.current();
        stopRecognition();
      }
    };
  }, [stop]);

  return { phase, transcript, problem, levels, start, stop, clear };
}
