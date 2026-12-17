'use client';

import { isAvatarId } from './avatars';
import type { RoomId, SessionConfig } from './types';

/* ----------------------------- Statistik pribadi ---------------------------- */

const STATS_KEY = 'kamarsunyi:stats';
const PROFILE_KEY = 'kamarsunyi:profile';
const MIXER_KEY = 'kamarsunyi:mixer';
const STATS_EVENT = 'kamarsunyi:stats-changed';

export interface PersonalStats {
  totalFocusSeconds: number;
  sessionsCompleted: number;
  lastSessionAt: number | null;
}

const EMPTY_STATS: PersonalStats = { totalFocusSeconds: 0, sessionsCompleted: 0, lastSessionAt: null };

function readJSON<T>(storage: Storage | undefined, key: string): T | null {
  if (!storage) return null;
  try {
    const raw = storage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function writeJSON(storage: Storage | undefined, key: string, value: unknown) {
  if (!storage) return;
  try {
    storage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage penuh / mode privat — abaikan */
  }
}

const local = () => (typeof window === 'undefined' ? undefined : window.localStorage);
const session = () => (typeof window === 'undefined' ? undefined : window.sessionStorage);

export function getStats(): PersonalStats {
  const s = readJSON<Partial<PersonalStats>>(local(), STATS_KEY);
  return {
    totalFocusSeconds: Math.max(0, Number(s?.totalFocusSeconds) || 0),
    sessionsCompleted: Math.max(0, Number(s?.sessionsCompleted) || 0),
    lastSessionAt: typeof s?.lastSessionAt === 'number' ? s.lastSessionAt : null,
  };
}

function saveStats(stats: PersonalStats) {
  writeJSON(local(), STATS_KEY, stats);
  window.dispatchEvent(new Event(STATS_EVENT));
}

export function addFocusSeconds(seconds: number) {
  if (seconds <= 0) return;
  const stats = getStats();
  saveStats({ ...stats, totalFocusSeconds: stats.totalFocusSeconds + Math.round(seconds) });
}

export function incrementSessions() {
  const stats = getStats();
  saveStats({ ...stats, sessionsCompleted: stats.sessionsCompleted + 1, lastSessionAt: Date.now() });
}

export function subscribeStats(callback: () => void): () => void {
  const onStorage = (e: StorageEvent) => {
    if (e.key === STATS_KEY) callback();
  };
  window.addEventListener(STATS_EVENT, callback);
  window.addEventListener('storage', onStorage);
  return () => {
    window.removeEventListener(STATS_EVENT, callback);
    window.removeEventListener('storage', onStorage);
  };
}

export { EMPTY_STATS };

/* ------------------------------ Profil terakhir ----------------------------- */

export interface SavedProfile {
  username: string;
  avatar: SessionConfig['avatar'];
  durationSeconds: number;
}

export function getProfile(): SavedProfile | null {
  const p = readJSON<Partial<SavedProfile>>(local(), PROFILE_KEY);
  if (!p) return null;
  return {
    username: typeof p.username === 'string' ? p.username.slice(0, 20) : '',
    avatar: isAvatarId(p.avatar) ? p.avatar : 'typing',
    durationSeconds: typeof p.durationSeconds === 'number' ? p.durationSeconds : 25 * 60,
  };
}

export function saveProfile(profile: SavedProfile) {
  writeJSON(local(), PROFILE_KEY, profile);
}

/* ------------------------- Konfigurasi sesi per ruangan ------------------------ */

const sessionKey = (roomId: RoomId) => `kamarsunyi:session:${roomId}`;

export function getSessionConfig(roomId: RoomId): SessionConfig | null {
  const c = readJSON<Partial<SessionConfig>>(session(), sessionKey(roomId));
  if (!c || typeof c.username !== 'string' || typeof c.task !== 'string') return null;
  if (!c.username.trim() || !c.task.trim()) return null;
  return {
    username: c.username.slice(0, 20),
    task: c.task.slice(0, 50),
    avatar: isAvatarId(c.avatar) ? c.avatar : 'typing',
    durationSeconds: typeof c.durationSeconds === 'number' ? c.durationSeconds : 25 * 60,
  };
}

export function saveSessionConfig(roomId: RoomId, config: SessionConfig) {
  writeJSON(session(), sessionKey(roomId), config);
}

export function clearSessionConfig(roomId: RoomId) {
  session()?.removeItem(sessionKey(roomId));
}

/* --------------------------------- Mixer ---------------------------------- */

export interface MixerSettings {
  master: number;
  muted: boolean;
  channels: { brown: number; white: number; rain: number };
}

export function getMixerSettings(): MixerSettings | null {
  return readJSON<MixerSettings>(local(), MIXER_KEY);
}

export function saveMixerSettings(settings: MixerSettings) {
  writeJSON(local(), MIXER_KEY, settings);
}
