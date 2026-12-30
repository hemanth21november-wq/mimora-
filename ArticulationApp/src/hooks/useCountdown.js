import { useCallback, useEffect, useRef, useState } from 'react';

/** Counts down in whole seconds against the clock, so a slow screen cannot stretch it. */
export function useCountdown(onEnd) {
  const [endsAt, setEndsAt] = useState();
  const [left, setLeft] = useState(0);
  const end = useRef(onEnd);
  end.current = onEnd;

  useEffect(() => {
    if (!endsAt) {
      return;
    }
    const tick = () => {
      const s = Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));
      setLeft(s);
      if (!s) {
        setEndsAt(undefined);
        end.current?.();
      }
    };
    const id = setInterval(tick, 250);
    return () => clearInterval(id);
  }, [endsAt]);

  const start = useCallback(seconds => {
    setLeft(seconds);
    setEndsAt(Date.now() + seconds * 1000);
  }, []);
  const stop = useCallback(() => setEndsAt(undefined), []);
  return { left, running: !!endsAt, start, stop };
}
