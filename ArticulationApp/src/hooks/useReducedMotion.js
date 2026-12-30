import { useSyncExternalStore } from 'react';
import { AccessibilityInfo } from 'react-native';

// Many small parts ask for this, so the phone's setting is read once and shared.
let reduced = false;
let watching = false;
const listeners = new Set();
const update = value => {
  reduced = !!value;
  listeners.forEach(l => l());
};
const subscribe = listener => {
  listeners.add(listener);
  if (!watching) {
    watching = true;
    AccessibilityInfo.isReduceMotionEnabled().then(update).catch(() => {});
    AccessibilityInfo.addEventListener('reduceMotionChanged', update);
  }
  return () => listeners.delete(listener);
};

export const useReducedMotion = () => useSyncExternalStore(subscribe, () => reduced);
