'use client';

import { useEffect, useRef } from 'react';

/**
 * Deteksi idle via Page Visibility API: jika tab tersembunyi lebih lama dari
 * `delayMs`, panggil `onIdle`. Saat tab terlihat lagi, panggil `onActive`.
 */
export function useIdleDetection({ delayMs, onIdle, onActive }: { delayMs: number; onIdle: () => void; onActive: () => void }) {
  const idleRef = useRef(onIdle);
  const activeRef = useRef(onActive);
  idleRef.current = onIdle;
  activeRef.current = onActive;

  useEffect(() => {
    let timeout: ReturnType<typeof setTimeout> | undefined;
    let hiddenAt: number | null = null;

    const onChange = () => {
      if (document.visibilityState === 'hidden') {
        hiddenAt = Date.now();
        clearTimeout(timeout);
        timeout = setTimeout(() => idleRef.current(), delayMs);
      } else {
        clearTimeout(timeout);
        // Jaga-jaga bila timer di-throttle browser dan belum sempat jalan.
        if (hiddenAt !== null && Date.now() - hiddenAt >= delayMs) idleRef.current();
        hiddenAt = null;
        activeRef.current();
      }
    };

    document.addEventListener('visibilitychange', onChange);
    return () => {
      clearTimeout(timeout);
      document.removeEventListener('visibilitychange', onChange);
    };
  }, [delayMs]);
}
