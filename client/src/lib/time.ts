/** 1499 → "24:59", 3725 → "1:02:05" */
export function formatClock(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const pad = (n: number) => n.toString().padStart(2, '0');
  return h > 0 ? `${h}:${pad(m)}:${pad(sec)}` : `${pad(m)}:${pad(sec)}`;
}

/** 5400 → "1j 30m", 600 → "10m", 30 → "0m" */
export function formatDuration(totalSeconds: number): string {
  const minutes = Math.floor(Math.max(0, totalSeconds) / 60);
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m}m`;
  return m === 0 ? `${h}j` : `${h}j ${m}m`;
}

export function describeDuration(durationSeconds: number): string {
  if (durationSeconds <= 0) return 'Bebas · Stopwatch';
  const minutes = Math.round(durationSeconds / 60);
  if (minutes === 25) return 'Pomodoro · 25 menit';
  if (minutes === 50) return 'Deep Work · 50 menit';
  return `${minutes} menit`;
}
