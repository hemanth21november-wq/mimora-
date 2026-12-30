import { readFile, TemporaryDirectoryPath, unlink } from '@dr.pogodin/react-native-fs';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import Sound from 'react-native-nitro-sound';
import { useVoxyActivity } from '../components/VoxyMascot/VoxyController';
import { askForMicrophone, stopSpeaking } from '../services/speechService';
import { barLevel, judgeTake, LEVELS, noiseFloor } from '../utils/levels';
/** One reused temporary file, so there is never more than one recording on the phone. */
const FILE = `${TemporaryDirectoryPath.replace(/\/$/, '')}/practice.m4a`;
const AUDIO = { AudioChannels: 1, AudioSamplingRate: 44100, AudioEncodingBitRate: 96000 };
const TICK = 0.1;
const MIN_SECONDS = 0.4;
const ignore = () => { };
/** Also run at startup, in case the app was closed by force during a recording. */
export const deleteRecording = () => unlink(FILE).catch(ignore);

/** The current take as base64 text, to have its sounds checked. */
export const readRecording = () => readFile(FILE, 'base64');

/** Records one take at a time and plays it back. The take is deleted when the screen closes. */
export function useRecorder({ maxSeconds, onRecorded }) {
    const [phase, setPhaseState] = useState('idle');
    const [problem, setProblem] = useState();
    const [levels, setLevels] = useState([]);
    const phaseRef = useRef('idle');
    useVoxyActivity('listening', phase === 'recording');
    useVoxyActivity('thinking', phase === 'stopping');
    const mounted = useRef(true);
    const seconds = useRef(0);
    const readings = useRef([]);
    const done = useRef(onRecorded);
    done.current = onRecorded;
    const setPhase = useCallback((p) => {
        phaseRef.current = p;
        if (mounted.current) {
            setPhaseState(p);
        }
    }, []);
    const stop = useCallback(async () => {
        if (phaseRef.current !== 'recording') {
            return;
        }
        setPhase('stopping');
        Sound.removeRecordBackListener();
        let found;
        try {
            await Sound.stopRecorder();
            const heard = judgeTake(readings.current);
            found = seconds.current < MIN_SECONDS ? 'short' : heard === 'faint' ? 'quiet' : heard === 'noise' ? 'noise' : undefined;
        }
        catch {
            found = 'short'; // Android refuses to save a take with no sound in it.
        }
        if (!mounted.current) {
            return;
        }
        setProblem(found);
        // A take that sounds like background noise can still be played, in case the guess is wrong.
        setPhase(found && found !== 'noise' ? 'idle' : 'recorded');
        if (!found) {
            done.current?.();
        }
    }, [setPhase]);
    /** Resolves to true once the microphone is running. */
    const start = useCallback(async () => {
        if (!['idle', 'recorded', 'playing'].includes(phaseRef.current)) {
            return false;
        }
        const wasPlaying = phaseRef.current === 'playing';
        setPhase('starting');
        setProblem(undefined);
        setLevels([]);
        seconds.current = 0;
        readings.current = [];
        stopSpeaking();
        try {
            if (wasPlaying) {
                await Sound.stopPlayer().catch(ignore);
            }
            const refused = await askForMicrophone();
            if (refused || !mounted.current) {
                setProblem(refused);
                setPhase('idle');
                return false;
            }
            Sound.setSubscriptionDuration(TICK);
            Sound.addRecordBackListener(e => {
                const db = e.currentMetering ?? -160;
                seconds.current = e.currentPosition / 1000;
                readings.current.push(db);
                const level = barLevel(db, noiseFloor(readings.current));
                setLevels(l => [...l.slice(1 - LEVELS), level]);
                if (seconds.current >= maxSeconds) {
                    stop();
                }
            });
            await Sound.startRecorder(FILE, AUDIO, true);
            if (!mounted.current) {
                return false;
            }
            setPhase('recording');
            return true;
        }
        catch (e) {
            console.warn('Could not start recording', e);
            Sound.removeRecordBackListener();
            setProblem('failed');
            setPhase('idle');
            return false;
        }
    }, [maxSeconds, setPhase, stop]);
    const stopPlaying = useCallback(async () => {
        if (phaseRef.current === 'playing') {
            setPhase('recorded');
            Sound.removePlaybackEndListener();
            await Sound.stopPlayer().catch(ignore);
        }
    }, [setPhase]);
    const play = useCallback(async () => {
        if (phaseRef.current !== 'recorded') {
            return;
        }
        stopSpeaking();
        setPhase('playing');
        try {
            Sound.addPlaybackEndListener(() => {
                if (phaseRef.current === 'playing') {
                    setPhase('recorded');
                }
            });
            await Sound.startPlayer(FILE);
        }
        catch (e) {
            if (phaseRef.current === 'playing') {
                console.warn('Could not play the recording', e);
                setProblem('failed');
                setPhase('recorded');
            }
        }
    }, [setPhase]);
    /** Forgets the current take, for example before the next word. */
    const clear = useCallback(async () => {
        await stopPlaying();
        setProblem(undefined);
        setLevels([]);
        setPhase('idle');
        await deleteRecording();
    }, [setPhase, stopPlaying]);
    useEffect(() => {
        mounted.current = true;
        // Never keep the microphone open while the app is in the background.
        const sub = AppState.addEventListener('change', s => {
            if (s === 'background') {
                stop();
                stopPlaying();
            }
        });
        return () => {
            mounted.current = false;
            sub.remove();
            Sound.removeRecordBackListener();
            Sound.removePlaybackEndListener();
            const active = phaseRef.current;
            const ending = active === 'recording' || active === 'starting' || active === 'stopping'
                ? Sound.stopRecorder()
                : active === 'playing'
                    ? Sound.stopPlayer()
                    : Promise.resolve('');
            ending.catch(ignore).then(deleteRecording);
        };
    }, [stop, stopPlaying]);
    return { phase, problem, levels, start, stop, play, stopPlaying, clear };
}
