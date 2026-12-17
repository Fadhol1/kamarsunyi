'use client';

import { Coffee, Moon } from 'lucide-react';
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import AvatarFigure from './AvatarFigure';
import { ReactionIcon } from './ReactionIcon';
import { AVATARS } from '@/lib/avatars';
import { formatClock } from '@/lib/time';
import type { ReactionType, RoomUser, TimerSnapshot } from '@/lib/types';

export interface FloatingReaction {
  id: string;
  targetSocketId: string;
  type: ReactionType;
  drift: number;
}

const STATUS_LABEL = { focus: 'Fokus', idle: 'Idle', break: 'Istirahat' } as const;

export function getTimerInfo(timer: TimerSnapshot, serverNow: number) {
  const elapsedMs = timer.elapsedMs + (timer.running ? Math.max(0, serverNow - timer.updatedAt) : 0);
  if (timer.mode === 'countdown') {
    const remaining = Math.max(0, timer.durationSeconds * 1000 - elapsedMs);
    return {
      label: 'Sisa waktu',
      seconds: Math.ceil(remaining / 1000),
      running: timer.running,
      progress: Math.min(1, elapsedMs / (timer.durationSeconds * 1000 || 1)),
    };
  }
  return { label: 'Berjalan', seconds: Math.floor(elapsedMs / 1000), running: timer.running, progress: null };
}

interface AvatarDeskProps {
  user: RoomUser;
  isSelf: boolean;
  serverNow: number;
  reactions: FloatingReaction[];
  glowing: boolean;
  open: boolean;
  onHoverStart: (id: string) => void;
  onHoverEnd: (id: string) => void;
  onToggle: (id: string) => void;
  onReact: (targetId: string, type: ReactionType) => void;
}

/**
 * Pengguna duduk bebas di ruang terbuka tanpa kotak kartu kaku.
 */
export default function AvatarDesk({
  user,
  isSelf,
  serverNow,
  reactions,
  glowing,
  open,
  onHoverStart,
  onHoverEnd,
  onToggle,
  onReact,
}: AvatarDeskProps) {
  const anchorRef = useRef<HTMLButtonElement>(null);
  const isFocus = user.status === 'focus';
  const info = getTimerInfo(user.timer, serverNow);
  const avatarMeta = AVATARS.find((a) => a.id === user.avatar);

  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  const remainingFraction = info.progress !== null ? Math.max(0, 1 - info.progress) : 1;
  const dashOffset = info.progress !== null ? circumference * (1 - remainingFraction) : 0;
  const ringColor = glowing ? '#C88A55' : isFocus ? '#7D9B76' : '#8E877D';

  return (
    <div data-avatar-card className="fade-in relative flex w-[144px] flex-col items-center sm:w-[164px]">
      {/* Reaksi melayang perlahan (fade-up, ikon garis tipis) */}
      <div className="pointer-events-none absolute left-1/2 top-0 z-20 h-0 w-0">
        {reactions.map((r) => (
          <span
            key={r.id}
            className="reaction-float absolute left-0 top-0 flex h-8 w-8 items-center justify-center rounded-full border border-[#ebe4d8]/[0.12] bg-[#1F1D1A] text-[#C88A55]"
            style={{ ['--drift' as string]: `${r.drift}px` }}
          >
            <ReactionIcon type={r.type} className="h-4 w-4" />
          </span>
        ))}
      </div>

      {/* Lingkaran avatar bebas di ruang terbuka dengan SVG Progress Ring tipis */}
      <button
        ref={anchorRef}
        type="button"
        onMouseEnter={() => {
          if (window.matchMedia('(hover: hover)').matches) onHoverStart(user.socketId);
        }}
        onMouseLeave={() => onHoverEnd(user.socketId)}
        onClick={() => onToggle(user.socketId)}
        aria-label={`${user.username} — ${STATUS_LABEL[user.status]}. ${user.task}`}
        aria-expanded={open}
        className="group relative flex h-28 w-28 items-center justify-center rounded-full transition-all duration-500 ease-out focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#C88A55] sm:h-32 sm:w-32"
      >
        {/* SVG Progress Ring (strokeWidth 1.5) */}
        <svg
          viewBox="0 0 120 120"
          className="pointer-events-none absolute -inset-1.5 h-[calc(100%+12px)] w-[calc(100%+12px)] -rotate-90"
          aria-hidden
        >
          {/* Lintasan lingkaran dasar tipis */}
          <circle
            cx="60"
            cy="60"
            r={radius}
            fill="none"
            stroke={open ? 'rgba(200, 138, 85, 0.28)' : 'rgba(235, 228, 216, 0.08)'}
            strokeWidth="1.5"
          />
          {/* Cincin progres sisa waktu (menyusut halus) atau statis tipis untuk Stopwatch */}
          <circle
            cx="60"
            cy="60"
            r={radius}
            fill="none"
            stroke={ringColor}
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            opacity={info.progress !== null ? (isFocus || glowing ? 0.9 : 0.55) : 0.4}
            className="transition-[stroke-dashoffset,stroke,opacity] duration-500 ease-out"
          />
        </svg>

        <AvatarFigure
          avatar={user.avatar}
          active={isFocus}
          title={avatarMeta?.activity}
          className={`h-full w-full transition-all duration-500 ease-out ${
            isFocus ? 'opacity-100' : 'opacity-45'
          }`}
        />

        {/* Penanda status minimalis */}
        <span className="absolute bottom-0.5 right-0.5">
          {isFocus ? (
            <span
              className="block h-2.5 w-2.5 rounded-full border-2 border-[#121110]"
              style={{ backgroundColor: '#7D9B76' }}
              title="Sedang fokus"
            />
          ) : (
            <span
              className="grid h-6 w-6 place-items-center rounded-full border border-[#ebe4d8]/[0.12] bg-[#1A1917] text-[#8E877D]"
              title={STATUS_LABEL[user.status]}
            >
              {user.status === 'idle' ? (
                <Moon className="h-3 w-3" strokeWidth={1.5} />
              ) : (
                <Coffee className="h-3 w-3" strokeWidth={1.5} />
              )}
            </span>
          )}
        </span>
      </button>

      {/* Nama, target tugas singkat, dan timer */}
      <div className="mt-3.5 flex w-full flex-col items-center text-center">
        <span className="max-w-full truncate text-[13px] font-medium text-[#EAE4D9]">
          {user.username}
          {isSelf && <span className="ml-1 font-normal text-[#8E877D]">(kamu)</span>}
        </span>
        <span className="mt-0.5 max-w-full truncate text-xs text-[#8E877D]" title={user.task}>
          {user.task}
        </span>
        <span className="mt-1 font-mono text-[11px] tabular-nums text-[#5E5850]">
          {formatClock(info.seconds)}
        </span>
      </div>

      {open && (
        <AvatarPopover
          anchorRef={anchorRef}
          user={user}
          isSelf={isSelf}
          info={info}
          onHoverStart={() => onHoverStart(user.socketId)}
          onHoverEnd={() => onHoverEnd(user.socketId)}
          onReact={(type) => onReact(user.socketId, type)}
        />
      )}
    </div>
  );
}

interface PopoverProps {
  anchorRef: RefObject<HTMLButtonElement | null>;
  user: RoomUser;
  isSelf: boolean;
  info: ReturnType<typeof getTimerInfo>;
  onHoverStart: () => void;
  onHoverEnd: () => void;
  onReact: (type: ReactionType) => void;
}

const POPOVER_WIDTH = 264;

function AvatarPopover({ anchorRef, user, isSelf, info, onHoverStart, onHoverEnd, onReact }: PopoverProps) {
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);
  const [sent, setSent] = useState<ReactionType | null>(null);
  const popRef = useRef<HTMLDivElement>(null);

  const update = useCallback(() => {
    const a = anchorRef.current?.getBoundingClientRect();
    if (!a) return;
    const height = popRef.current?.offsetHeight ?? 195;
    const margin = 12;
    const top = a.top - height - margin > 12 ? a.top - height - margin : a.bottom + margin;
    const left = Math.min(window.innerWidth - POPOVER_WIDTH - 12, Math.max(12, a.left + a.width / 2 - POPOVER_WIDTH / 2));
    setPos({ top, left });
  }, [anchorRef]);

  useLayoutEffect(() => {
    update();
    const raf = requestAnimationFrame(update);
    window.addEventListener('resize', update);
    window.addEventListener('scroll', update, true);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', update);
      window.removeEventListener('scroll', update, true);
    };
  }, [update]);

  useEffect(() => {
    if (!sent) return;
    const t = setTimeout(() => setSent(null), 1500);
    return () => clearTimeout(t);
  }, [sent]);

  const react = (type: ReactionType) => {
    if (sent) return;
    onReact(type);
    setSent(type);
  };

  return createPortal(
    <div
      ref={popRef}
      data-avatar-popover
      onMouseEnter={onHoverStart}
      onMouseLeave={onHoverEnd}
      className="fade-in fixed z-[60] rounded-xl border border-[#ebe4d8]/[0.1] bg-[#1F1D1A] p-4 text-left shadow-xl"
      style={{
        width: POPOVER_WIDTH,
        top: pos?.top ?? -9999,
        left: pos?.left ?? -9999,
        visibility: pos ? 'visible' : 'hidden',
      }}
      role="dialog"
      aria-label={`Info ${user.username}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-[#EAE4D9]">
            {user.username}
            {user.isBot && (
              <span className="ml-1.5 border border-[#ebe4d8]/10 px-1.5 py-0.5 text-[10px] font-normal uppercase tracking-wider text-[#8E877D]">
                demo
              </span>
            )}
          </p>
          <p className="mt-0.5 flex items-center gap-1.5 text-[11px] text-[#8E877D]">
            <span
              className="inline-block h-1.5 w-1.5 rounded-full"
              style={{ backgroundColor: user.status === 'focus' ? '#7D9B76' : '#8E877D' }}
            />
            {STATUS_LABEL[user.status]}
            {user.completedSessions > 0 && ` · ${user.completedSessions} sesi`}
          </p>
        </div>

        <span className="shrink-0 font-mono text-sm tabular-nums text-[#EAE4D9]">{formatClock(info.seconds)}</span>
      </div>

      <div className="mt-3 border-t border-[#ebe4d8]/[0.08] pt-3">
        <p className="text-[10px] uppercase tracking-[0.16em] text-[#8E877D]">Target fokus</p>
        <p className="mt-1 break-words text-[13px] leading-snug text-[#EAE4D9]">{user.task}</p>
      </div>

      {info.progress !== null && (
        <div className="mt-3 h-[2px] w-full overflow-hidden bg-[#ebe4d8]/[0.08]">
          <div
            className="h-full bg-[#C88A55] transition-all duration-500 ease-out"
            style={{ width: `${info.progress * 100}%` }}
          />
        </div>
      )}

      {isSelf ? (
        <p className="mt-3 text-[11px] text-[#8E877D]">Ini mejamu. Rekan lain dapat mengirim reaksi senyap.</p>
      ) : (
        <div className="mt-3.5 grid grid-cols-2 gap-2">
          {(
            [
              ['coffee', 'Angkat Kopi'],
              ['clap', 'Semangat'],
            ] as const
          ).map(([type, label]) => (
            <button
              key={type}
              type="button"
              onClick={() => react(type)}
              disabled={!!sent}
              className="flex items-center justify-center gap-1.5 rounded-lg border border-[#ebe4d8]/[0.1] bg-[#1A1917] px-2.5 py-2 text-xs text-[#EAE4D9] transition-all duration-500 ease-out hover:border-[#C88A55]/60 hover:text-[#C88A55] disabled:opacity-50"
            >
              <ReactionIcon type={type} className="h-3.5 w-3.5" />
              <span>{sent === type ? 'Terkirim' : label}</span>
            </button>
          ))}
        </div>
      )}
    </div>,
    document.body,
  );
}
