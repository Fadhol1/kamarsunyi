'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

interface TimerState {
  running: boolean;
  accumulatedMs: number;
  resumedAt: number | null;
  /** Bertambah setiap reset → memicu sinkronisasi ke server. */
  runId: number;
}

/**
 * Timer berbasis timestamp (bukan hitungan tick) sehingga tetap akurat
 * walau tab di-background dan interval di-throttle browser.
 */
export function useFocusTimer(durationSeconds: number) {
  const [duration, setDuration] = useState(durationSeconds);
  const [state, setState] = useState<TimerState>(() => ({
    running: true,
    accumulatedMs: 0,
    resumedAt: Date.now(),
    runId: 0,
  }));
  const [now, setNow] = useState(() => Date.now());
  const stateRef = useRef(state);
  stateRef.current = state;

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, []);

  const mode: 'countdown' | 'stopwatch' = duration > 0 ? 'countdown' : 'stopwatch';

  const getElapsedMs = useCallback((at = Date.now()) => {
    const s = stateRef.current;
    return s.accumulatedMs + (s.running && s.resumedAt ? Math.max(0, at - s.resumedAt) : 0);
  }, []);

  const pause = useCallback(() => {
    setState((s) => {
      if (!s.running) return s;
      const t = Date.now();
      return { ...s, running: false, accumulatedMs: s.accumulatedMs + (s.resumedAt ? t - s.resumedAt : 0), resumedAt: null };
    });
  }, []);

  const resume = useCallback(() => {
    setState((s) => (s.running ? s : { ...s, running: true, resumedAt: Date.now() }));
  }, []);

  const reset = useCallback((nextDuration?: number, autostart = true) => {
    if (typeof nextDuration === 'number') setDuration(nextDuration);
    setState((s) => ({ running: autostart, accumulatedMs: 0, resumedAt: autostart ? Date.now() : null, runId: s.runId + 1 }));
  }, []);

  const getSnapshot = useCallback(
    () => ({
      mode,
      durationSeconds: duration,
      running: stateRef.current.running,
      elapsedMs: Math.round(getElapsedMs()),
    }),
    [mode, duration, getElapsedMs],
  );

  const elapsedMs = state.accumulatedMs + (state.running && state.resumedAt ? Math.max(0, now - state.resumedAt) : 0);
  const remainingMs = mode === 'countdown' ? Math.max(0, duration * 1000 - elapsedMs) : null;

  return {
    mode,
    duration,
    running: state.running,
    runId: state.runId,
    elapsedMs,
    remainingMs,
    /** Detik yang ditampilkan: sisa (countdown) atau berjalan (stopwatch). */
    displaySeconds: mode === 'countdown' ? Math.ceil((remainingMs ?? 0) / 1000) : Math.floor(elapsedMs / 1000),
    progress: mode === 'countdown' && duration > 0 ? Math.min(1, elapsedMs / (duration * 1000)) : null,
    pause,
    resume,
    reset,
    getElapsedMs,
    getSnapshot,
  };
}

export type FocusTimer = ReturnType<typeof useFocusTimer>;
