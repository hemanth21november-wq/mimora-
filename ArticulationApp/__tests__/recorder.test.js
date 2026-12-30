import { unlink } from '@dr.pogodin/react-native-fs';
import React from 'react';
import { PermissionsAndroid, Platform } from 'react-native';
import Sound from 'react-native-nitro-sound';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { barLevel, judgeTake, noiseFloor } from '../src/utils/levels';
import { useRecorder } from '../src/hooks/useRecorder';
const mock = Sound;
const onRecorded = jest.fn();
let rec;
let view;
const Probe = () => {
    rec = useRecorder({ maxSeconds: 10, onRecorded });
    return null;
};
const speak = async (ms) => {
    for (const db of [-50, -50, -50, -50, -49, -50, -20, -12, -15]) {
        await hear(ms, db);
    }
};
const begin = () => act(async () => {
    await rec.start();
});
const hear = (ms, db) => act(async () => mock.addRecordBackListener.mock.calls.at(-1)[0]({ currentPosition: ms, currentMetering: db }));
beforeEach(async () => {
    jest.clearAllMocks();
    Platform.OS = 'android';
    jest.spyOn(PermissionsAndroid, 'request').mockResolvedValue('granted');
    await act(async () => {
        view = ReactTestRenderer.create(<Probe />);
    });
});
afterEach(async () => act(async () => view.unmount()));
test('records, plays back and deletes the take on leaving', async () => {
    await begin();
    expect(rec.phase).toBe('recording');
    await speak(1500);
    await act(async () => rec.stop());
    expect(rec.phase).toBe('recorded');
    expect(onRecorded).toHaveBeenCalledTimes(1);
    await act(async () => rec.play());
    expect(rec.phase).toBe('playing');
    await act(async () => mock.addPlaybackEndListener.mock.calls[0][0]({ duration: 1, currentPosition: 1 }));
    expect(rec.phase).toBe('recorded');
    await act(async () => view.unmount());
    expect(unlink).toHaveBeenCalled();
});
test('a silent take is not counted as practice', async () => {
    await begin();
    for (let i = 0; i < 8; i++) {
        await hear(2000, -70);
    }
    await act(async () => rec.stop());
    expect(rec).toMatchObject({ phase: 'idle', problem: 'quiet' });
    expect(onRecorded).not.toHaveBeenCalled();
});
test('recording stops by itself at the limit', async () => {
    await begin();
    await speak(9000);
    await hear(10_000, -12);
    expect(mock.stopRecorder).toHaveBeenCalledTimes(1);
    expect(rec.phase).toBe('recorded');
});
test('refused and blocked microphones never start recording', async () => {
    jest.spyOn(PermissionsAndroid, 'request').mockResolvedValueOnce('denied').mockResolvedValueOnce('never_ask_again');
    await begin();
    expect(rec.problem).toBe('denied');
    await begin();
    expect(rec.problem).toBe('blocked');
    expect(mock.startRecorder).not.toHaveBeenCalled();
});
test('leaving mid-recording closes the microphone', async () => {
    await begin();
    await act(async () => view.unmount());
    expect(mock.stopRecorder).toHaveBeenCalledTimes(1);
    expect(unlink).toHaveBeenCalled();
});
test('a noisy room is told apart from speech', async () => {
    // Measured on a phone in a room with a steady hum and nobody speaking.
    const room = [-160, -160, -35.1, -29.5, -22.1, -21.7, -24.5, -24.1, -22, -20.6, -22.8, -23.4, -21.6, -22.7, -20.2, -23.7, -19.4, -20.8, -19.3, -24.5, -22.7];
    expect(judgeTake(room)).toBe('noise');
    expect(judgeTake([...room, -12, -9, -14, ...room.slice(3)])).toBe('speech');
    const floor = noiseFloor(room);
    expect(barLevel(-22, floor)).toBeLessThan(0.15);
    expect(barLevel(-6, floor)).toBeGreaterThan(0.6);
    await begin();
    for (const db of room) {
        await hear(2000, db);
    }
    await act(async () => rec.stop());
    expect(rec).toMatchObject({ phase: 'recorded', problem: 'noise' });
    expect(onRecorded).not.toHaveBeenCalled();
});
