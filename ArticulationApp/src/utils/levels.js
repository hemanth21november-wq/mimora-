/** What the microphone reports when it has nothing to measure, such as while starting up. */
const NO_READING = -160;
/** Below this even the loudest moment is too faint to be useful. */
const FAINT_DB = -42;
/** Speech rises at least this far above the room's steady background; a fan or traffic varies less. */
const SPEECH_RISE_DB = 6;
const START_UP_READINGS = 3;
const measured = (readings) => readings.slice(START_UP_READINGS).filter(db => db > NO_READING);
/** The steady background level: what the quieter fifth of the readings sits at. */
export const noiseFloor = (readings) => {
    const sorted = measured(readings).sort((a, b) => a - b);
    return sorted.length ? sorted[Math.floor(sorted.length * 0.2)] : NO_READING;
};
/** Height of a level bar from 0 to 1, measured from the background so that noise stays low. */
export const LEVELS = 32;

export const barLevel = (db, floor) => floor === NO_READING ? 0 : Math.min(1, Math.max(0, (db - floor - 2) / 20));
export const judgeTake = (readings) => {
    const loudest = Math.max(NO_READING, ...measured(readings));
    if (loudest < FAINT_DB) {
        return 'faint';
    }
    return loudest - noiseFloor(readings) >= SPEECH_RISE_DB ? 'speech' : 'noise';
};
