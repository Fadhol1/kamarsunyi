'use client';

import { Check, Pause, Pencil, Play } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { FocusTimer } from '@/hooks/useFocusTimer';
import { formatClock } from '@/lib/time';

interface TimerPanelProps {
  timer: FocusTimer;
  task: string;
  disabled?: boolean;
  onTaskChange: (task: string) => void;
  onTogglePause: () => void;
  onFinish: () => void;
}

export default function TimerPanel({ timer, task, disabled, onTaskChange, onTogglePause, onFinish }: TimerPanelProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(task);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!editing) setDraft(task);
  }, [task, editing]);

  useEffect(() => {
    if (editing) inputRef.current?.select();
  }, [editing]);

  const commit = () => {
    const value = draft.trim().slice(0, 50);
    if (value && value !== task) onTaskChange(value);
    setEditing(false);
  };

  return (
    <div className="flex w-full min-w-0 flex-wrap items-center justify-between gap-x-5 gap-y-2 md:w-auto md:flex-nowrap md:justify-center">
      {/* Angka timer besar bersih dengan JetBrains Mono tabular-nums */}
      <div className="flex items-center gap-4">
        <div className="shrink-0">
          <p
            className={`font-mono text-2xl font-medium leading-none tabular-nums tracking-tight transition-colors duration-500 ease-out sm:text-[28px] ${
              timer.running ? 'text-[#EAE4D9]' : 'text-[#8E877D]'
            }`}
            aria-live="off"
          >
            {formatClock(timer.displaySeconds)}
          </p>
          <div className="mt-1.5 h-[2px] w-full overflow-hidden bg-[#ebe4d8]/[0.08]">
            <div
              className="h-full bg-[#C88A55] transition-all duration-500 ease-out"
              style={{
                width: timer.progress !== null ? `${timer.progress * 100}%` : '100%',
                opacity: timer.progress !== null ? 0.9 : 0.3,
              }}
            />
          </div>
        </div>

        {/* Target fokus yang bisa diedit cepat — lebar tetap terkendali agar dock tidak bergeser */}
        <div className="w-[160px] shrink-0">
          {editing ? (
            <input
              ref={inputRef}
              value={draft}
              maxLength={50}
              onChange={(e) => setDraft(e.target.value)}
              onBlur={commit}
              onKeyDown={(e) => {
                if (e.key === 'Enter') commit();
                if (e.key === 'Escape') {
                  setDraft(task);
                  setEditing(false);
                }
              }}
              className="w-full max-w-[160px] border-b border-[#C88A55] bg-transparent py-0.5 text-xs text-[#EAE4D9] outline-none"
              aria-label="Edit target fokus"
            />
          ) : (
            <button
              type="button"
              onClick={() => setEditing(true)}
              className="group flex w-full max-w-[160px] items-center gap-1.5 text-left transition-colors duration-300"
              title={task}
            >
              <span className="max-w-[160px] truncate text-xs text-[#8E877D] transition-colors group-hover:text-[#EAE4D9]">
                {task}
              </span>
              <Pencil
                className="h-3 w-3 shrink-0 text-[#5E5850] transition-colors group-hover:text-[#EAE4D9]"
                strokeWidth={1.5}
              />
            </button>
          )}
        </div>
      </div>

      {/* Tombol kontrol minimalis bergaya teks/ikon */}
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={onTogglePause}
          disabled={disabled}
          className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs text-[#8E877D] transition-all duration-500 ease-out hover:bg-[#22201D] hover:text-[#EAE4D9] disabled:opacity-40"
        >
          {timer.running ? <Pause className="h-3.5 w-3.5" strokeWidth={1.5} /> : <Play className="h-3.5 w-3.5" strokeWidth={1.5} />}
          <span>{timer.running ? 'Pause' : 'Lanjut'}</span>
        </button>

        <button
          type="button"
          onClick={onFinish}
          disabled={disabled}
          className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[#C88A55] transition-all duration-500 ease-out hover:bg-[#C88A55]/10 disabled:opacity-40"
        >
          <Check className="h-3.5 w-3.5" strokeWidth={1.5} />
          <span>Selesai</span>
        </button>
      </div>
    </div>
  );
}
