'use client';

import { Clock3, Infinity as InfinityIcon, Timer, X } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import AvatarFigure from './AvatarFigure';
import { getAmbientEngine } from '@/lib/ambient';
import { AVATARS } from '@/lib/avatars';
import type { RoomTheme } from '@/lib/rooms';
import { getProfile, saveProfile } from '@/lib/storage';
import type { AvatarId, SessionConfig } from '@/lib/types';

const MAX_NAME = 20;
const MAX_TASK = 50;

const DURATIONS: { value: number; label: string; hint: string; icon: typeof Timer }[] = [
  { value: 25 * 60, label: '25 menit', hint: 'Pomodoro', icon: Timer },
  { value: 50 * 60, label: '50 menit', hint: 'Deep Work', icon: Clock3 },
  { value: 0, label: 'Bebas', hint: 'Stopwatch', icon: InfinityIcon },
];

interface PreJoinModalProps {
  room: RoomTheme;
  onSubmit: (config: SessionConfig) => void;
  onClose?: () => void;
  initial?: Partial<SessionConfig>;
}

export default function PreJoinModal({ room, onSubmit, onClose, initial }: PreJoinModalProps) {
  const [username, setUsername] = useState(initial?.username ?? '');
  const [avatar, setAvatar] = useState<AvatarId>(initial?.avatar ?? 'typing');
  const [task, setTask] = useState(initial?.task ?? '');
  const [duration, setDuration] = useState<number>(initial?.durationSeconds ?? 25 * 60);
  const [touched, setTouched] = useState(false);
  const nameRef = useRef<HTMLInputElement>(null);
  const taskRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const profile = getProfile();
    if (profile && !initial?.username) {
      setUsername(profile.username);
      setAvatar(profile.avatar);
      setDuration(profile.durationSeconds);
      setTimeout(() => taskRef.current?.focus(), 50);
    } else {
      setTimeout(() => nameRef.current?.focus(), 50);
    }
  }, [initial?.username]);

  useEffect(() => {
    if (!onClose) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const nameError = !username.trim() ? 'Nama panggilan wajib diisi.' : '';
  const taskError = !task.trim() ? 'Target fokus wajib diisi.' : '';

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (nameError || taskError) return;
    const config: SessionConfig = {
      username: username.trim().slice(0, MAX_NAME),
      avatar,
      task: task.trim().slice(0, MAX_TASK),
      durationSeconds: duration,
    };
    saveProfile({ username: config.username, avatar, durationSeconds: duration });
    // Buka AudioContext pada gestur klik pengguna agar suara ambien langsung berjalan saat masuk ruangan.
    getAmbientEngine().unlock();
    onSubmit(config);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#121110]/80 p-0 sm:items-center sm:p-6"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      <form
        onSubmit={handleSubmit}
        className="fade-in relative max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-t-2xl border border-[#ebe4d8]/[0.1] bg-[#1A1917] p-6 shadow-2xl sm:rounded-2xl sm:p-8"
        aria-labelledby="prejoin-title"
        role="dialog"
        aria-modal="true"
        noValidate
      >
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="absolute right-5 top-5 rounded-lg p-1.5 text-[#8E877D] transition-colors duration-300 hover:bg-[#22201D] hover:text-[#EAE4D9]"
            aria-label="Tutup"
          >
            <X className="h-4 w-4" strokeWidth={1.5} />
          </button>
        )}

        <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#C88A55]">
          Ruang {room.code} · Persiapan
        </p>
        <h2 id="prejoin-title" className="mt-1.5 font-serif text-3xl text-[#EAE4D9]">
          {room.name}
        </h2>
        <p className="mt-1 text-xs text-[#8E877D]">
          Tanpa kamera, mikrofon, atau kolom chat. Duduk dan mulai bekerja.
        </p>

        {/* Nama */}
        <label className="mt-6 block">
          <span className="flex items-center justify-between text-xs text-[#8E877D]">
            <span>Nama panggilan</span>
            <span className="font-mono text-[11px] tabular-nums text-[#5E5850]">
              {username.length}/{MAX_NAME}
            </span>
          </span>
          <input
            ref={nameRef}
            value={username}
            maxLength={MAX_NAME}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="mis. Nara"
            className="mt-2 w-full rounded-lg border border-[#ebe4d8]/[0.1] bg-[#121110] px-3.5 py-2.5 text-sm text-[#EAE4D9] placeholder:text-[#5E5850] outline-none transition-colors duration-300 focus:border-[#C88A55]"
            aria-invalid={touched && !!nameError}
          />
          {touched && nameError && <span className="mt-1.5 block text-xs text-[#C88A55]">{nameError}</span>}
        </label>

        {/* Avatar */}
        <fieldset className="mt-5">
          <legend className="text-xs text-[#8E877D]">Pilih avatar</legend>
          <div className="mt-2.5 grid grid-cols-3 gap-2 sm:grid-cols-6">
            {AVATARS.map((a) => {
              const selected = a.id === avatar;
              return (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => setAvatar(a.id)}
                  aria-pressed={selected}
                  title={a.activity}
                  className={`flex flex-col items-center rounded-xl border px-1.5 pb-2 pt-2 transition-all duration-500 ease-out ${
                    selected
                      ? 'border-[#C88A55] bg-[#22201D]'
                      : 'border-[#ebe4d8]/[0.06] bg-transparent hover:border-[#ebe4d8]/[0.16]'
                  }`}
                >
                  <AvatarFigure avatar={a.id} active={selected} className="h-12 w-12" title={a.label} />
                  <span
                    className={`mt-1.5 text-[10px] leading-tight ${
                      selected ? 'text-[#EAE4D9]' : 'text-[#8E877D]'
                    }`}
                  >
                    {a.activity}
                  </span>
                </button>
              );
            })}
          </div>
        </fieldset>

        {/* Target */}
        <label className="mt-5 block">
          <span className="flex items-center justify-between text-xs text-[#8E877D]">
            <span>Target fokus sesi ini</span>
            <span className="font-mono text-[11px] tabular-nums text-[#5E5850]">
              {task.length}/{MAX_TASK}
            </span>
          </span>
          <input
            ref={taskRef}
            value={task}
            maxLength={MAX_TASK}
            onChange={(e) => setTask(e.target.value)}
            placeholder="mis. Beresin API autentikasi"
            className="mt-2 w-full rounded-lg border border-[#ebe4d8]/[0.1] bg-[#121110] px-3.5 py-2.5 text-sm text-[#EAE4D9] placeholder:text-[#5E5850] outline-none transition-colors duration-300 focus:border-[#C88A55]"
            aria-invalid={touched && !!taskError}
          />
          {touched && taskError && <span className="mt-1.5 block text-xs text-[#C88A55]">{taskError}</span>}
        </label>

        {/* Durasi */}
        <fieldset className="mt-5">
          <legend className="text-xs text-[#8E877D]">Durasi timer</legend>
          <div className="mt-2 grid grid-cols-3 gap-2">
            {DURATIONS.map((d) => {
              const selected = d.value === duration;
              const Icon = d.icon;
              return (
                <button
                  key={d.value}
                  type="button"
                  onClick={() => setDuration(d.value)}
                  aria-pressed={selected}
                  className={`flex flex-col items-center gap-1 rounded-xl border px-2 py-3 transition-all duration-500 ease-out ${
                    selected
                      ? 'border-[#C88A55] bg-[#22201D] text-[#EAE4D9]'
                      : 'border-[#ebe4d8]/[0.08] bg-transparent text-[#8E877D] hover:border-[#ebe4d8]/[0.18] hover:text-[#EAE4D9]'
                  }`}
                >
                  <Icon
                    className="h-4 w-4"
                    strokeWidth={1.5}
                    style={{ color: selected ? '#C88A55' : undefined }}
                  />
                  <span className="text-xs font-medium">{d.label}</span>
                  <span className="text-[10px] text-[#8E877D]">{d.hint}</span>
                </button>
              );
            })}
          </div>
        </fieldset>

        <button
          type="submit"
          className="mt-7 w-full rounded-lg bg-[#C88A55] px-4 py-3 text-sm font-medium text-[#121110] transition-all duration-500 ease-out hover:bg-[#d49661]"
        >
          Masuk &amp; mulai fokus
        </button>
      </form>
    </div>
  );
}
