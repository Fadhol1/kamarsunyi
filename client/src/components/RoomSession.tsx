'use client';

import { ArrowLeft, Bot, Check, CheckCircle2, Link2, WifiOff } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import AmbientMixer from './AmbientMixer';
import AvatarDesk, { type FloatingReaction } from './AvatarDesk';
import CompletionModal from './CompletionModal';
import { ReactionIcon } from './ReactionIcon';
import RoomBackground from './RoomBackground';
import StatusToggle from './StatusToggle';
import TimerPanel from './TimerPanel';
import { useFocusTimer } from '@/hooks/useFocusTimer';
import { useIdleDetection } from '@/hooks/useIdleDetection';
import { getAmbientEngine } from '@/lib/ambient';
import type { RoomTheme } from '@/lib/rooms';
import { getSocket } from '@/lib/socket';
import { addFocusSeconds, clearSessionConfig, getStats, incrementSessions } from '@/lib/storage';
import { formatClock } from '@/lib/time';
import type {
  ReactionEvent,
  ReactionType,
  RoomStatePayload,
  RoomUser,
  SessionConfig,
  UserCompletedEvent,
  UserStatus,
} from '@/lib/types';

const IDLE_AFTER_MS = 60_000;
const REACTION_LIFETIME_MS = 3000;
const GLOW_LIFETIME_MS = 4000;

interface Toast {
  id: string;
  text: string;
  icon: 'coffee' | 'clap' | 'complete';
}

const DEFAULT_PAGE_TITLE = 'KamarSunyi — Ruang Kerja Virtual Senyap';

interface Completion {
  seconds: number;
  counted: boolean;
  completedAt: number;
}

interface RoomSessionProps {
  room: RoomTheme;
  config: SessionConfig;
  onConfigChange: (config: SessionConfig) => void;
}

export default function RoomSession({ room, config, onConfigChange }: RoomSessionProps) {
  const router = useRouter();
  const socket = useMemo(() => getSocket(), []);
  const timer = useFocusTimer(config.durationSeconds);

  const [users, setUsers] = useState<RoomUser[]>([]);
  const [selfId, setSelfId] = useState<string | null>(null);
  const [joined, setJoined] = useState(false);
  const [connected, setConnected] = useState(true);
  const [joinError, setJoinError] = useState<string | null>(null);
  const [demoBots, setDemoBots] = useState(false);
  const [status, setStatus] = useState<UserStatus>('focus');
  const [task, setTask] = useState(config.task);
  const [serverOffset, setServerOffset] = useState(0);
  const [reactions, setReactions] = useState<FloatingReaction[]>([]);
  const [glowing, setGlowing] = useState<Record<string, true>>({});
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [completion, setCompletion] = useState<Completion | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [pinned, setPinned] = useState(false);
  const [copied, setCopied] = useState(false);

  const statusRef = useRef(status);
  const taskRef = useRef(task);
  const timerRef = useRef(timer);
  const autoIdleRef = useRef(false);
  const completedRef = useRef(false);
  const committedMsRef = useRef(0);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  statusRef.current = status;
  taskRef.current = task;
  timerRef.current = timer;

  /* ------------------------------- Helpers ------------------------------- */

  const pushToast = useCallback((text: string, icon: Toast['icon']) => {
    const id = Math.random().toString(36).slice(2);
    setToasts((t) => [...t.slice(-2), { id, text, icon }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3800);
  }, []);

  /** Simpan waktu fokus yang belum tercatat ke localStorage. */
  const commitFocus = useCallback((elapsedMs: number) => {
    const delta = elapsedMs - committedMsRef.current;
    if (delta > 0) {
      addFocusSeconds(delta / 1000);
      committedMsRef.current = elapsedMs;
    }
  }, []);

  /* ---------------------------- Socket lifecycle ---------------------------- */

  useEffect(() => {
    const join = () => {
      setConnected(true);
      socket.emit(
        'join_room',
        {
          roomId: room.id,
          username: config.username,
          avatar: config.avatar,
          task: taskRef.current,
          durationSeconds: config.durationSeconds,
          status: statusRef.current,
          timer: timerRef.current.getSnapshot(),
        },
        (res: { ok: boolean; error?: string; socketId?: string; serverNow?: number }) => {
          if (res?.ok) {
            setSelfId(res.socketId ?? socket.id ?? null);
            setJoined(true);
            setJoinError(null);
            if (res.serverNow) setServerOffset(res.serverNow - Date.now());
          } else {
            setJoinError(res?.error ?? 'Gagal masuk ruangan.');
          }
        },
      );
    };

    const onState = (payload: RoomStatePayload) => {
      if (payload.roomId !== room.id) return;
      setUsers(payload.users);
      setDemoBots(payload.demoBots);
      setServerOffset(payload.serverNow - Date.now());
    };

    const onReaction = (e: ReactionEvent) => {
      if (e.roomId !== room.id) return;
      const item: FloatingReaction = {
        id: e.id,
        targetSocketId: e.targetSocketId,
        type: e.reactionType,
        drift: Math.round((Math.random() - 0.5) * 28),
      };
      setReactions((r) => [...r, item]);
      setTimeout(() => setReactions((r) => r.filter((x) => x.id !== item.id)), REACTION_LIFETIME_MS);
      if (e.targetSocketId === socket.id) {
        pushToast(
          e.reactionType === 'coffee'
            ? `${e.fromUsername} mengangkat kopi untukmu`
            : `${e.fromUsername} memberimu semangat`,
          e.reactionType,
        );
      }
    };

    const onCompleted = (e: UserCompletedEvent) => {
      if (e.roomId !== room.id) return;
      setGlowing((g) => ({ ...g, [e.socketId]: true }));
      setTimeout(
        () =>
          setGlowing((g) => {
            const next = { ...g };
            delete next[e.socketId];
            return next;
          }),
        GLOW_LIFETIME_MS,
      );
      if (e.socketId !== socket.id) pushToast(`${e.username} menyelesaikan satu sesi fokus`, 'complete');
    };

    const onDisconnect = () => {
      setConnected(false);
      setJoined(false);
    };
    const onConnectError = () => setConnected(false);

    socket.on('connect', join);
    socket.on('disconnect', onDisconnect);
    socket.on('connect_error', onConnectError);
    socket.on('room_state', onState);
    socket.on('receive_reaction', onReaction);
    socket.on('user_completed', onCompleted);

    if (socket.connected) join();
    else if (!socket.active) socket.connect();

    return () => {
      socket.off('connect', join);
      socket.off('disconnect', onDisconnect);
      socket.off('connect_error', onConnectError);
      socket.off('room_state', onState);
      socket.off('receive_reaction', onReaction);
      socket.off('user_completed', onCompleted);
      socket.emit('leave_room');
    };
  }, [socket, room.id, config.username, config.avatar, config.durationSeconds, pushToast]);

  // Sinkronkan status / target / timer setiap kali berubah.
  useEffect(() => {
    if (!joined) return;
    socket.emit('update_status', { status, task, timer: timerRef.current.getSnapshot() });
  }, [socket, joined, status, task, timer.running, timer.runId]);

  /* --------------------------- Idle detection --------------------------- */

  useIdleDetection({
    delayMs: IDLE_AFTER_MS,
    onIdle: () => {
      if (statusRef.current === 'focus') {
        autoIdleRef.current = true;
        setStatus('idle');
      }
    },
    onActive: () => {
      if (autoIdleRef.current) {
        autoIdleRef.current = false;
        if (statusRef.current === 'idle') setStatus('focus');
      }
    },
  });

  // Perbarui judul tab browser secara real-time saat timer berjalan, kembalikan saat keluar.
  useEffect(() => {
    if (timer.running && !completion) {
      document.title = `(${formatClock(timer.displaySeconds)}) ${room.name} — KamarSunyi`;
    } else {
      document.title = `${room.name} — KamarSunyi`;
    }
  }, [timer.running, timer.displaySeconds, room.name, completion]);

  useEffect(() => {
    return () => {
      document.title = DEFAULT_PAGE_TITLE;
    };
  }, []);

  const copyInviteLink = useCallback(async () => {
    const url = window.location.href;
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = url;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }, []);

  /* ------------------------------ Controls ------------------------------ */

  const goFocus = useCallback(() => {
    autoIdleRef.current = false;
    timer.resume();
    setStatus('focus');
  }, [timer]);

  const goBreak = useCallback(() => {
    autoIdleRef.current = false;
    timer.pause();
    setStatus('break');
  }, [timer]);

  const finishSession = useCallback(
    (auto: boolean) => {
      if (completedRef.current) return;
      completedRef.current = true;
      const t = timerRef.current;
      const elapsedMs = auto ? t.duration * 1000 : t.getElapsedMs();
      t.pause();
      commitFocus(elapsedMs);

      const counted = auto || elapsedMs >= 60_000;
      if (counted) {
        incrementSessions();
        socket.emit('complete_session', { roomId: room.id });
        getAmbientEngine().playChime();
      }
      autoIdleRef.current = false;
      setStatus('break');
      setOpenId(null);
      setCompletion({ seconds: elapsedMs / 1000, counted, completedAt: Date.now() });
    },
    [commitFocus, room.id, socket],
  );

  // Timer mencapai 00:00 -> sesi selesai.
  useEffect(() => {
    if (timer.mode === 'countdown' && timer.remainingMs === 0) finishSession(true);
  }, [timer.mode, timer.remainingMs, finishSession]);

  const startNewSession = () => {
    completedRef.current = false;
    committedMsRef.current = 0;
    timer.reset();
    setStatus('focus');
    setCompletion(null);
  };

  const exitRoom = useCallback(() => {
    if (!completedRef.current) commitFocus(timerRef.current.getElapsedMs());
    clearSessionConfig(room.id);
    socket.emit('leave_room');
    router.push('/');
  }, [commitFocus, room.id, router, socket]);

  useEffect(() => {
    const onHide = () => {
      if (!completedRef.current) commitFocus(timerRef.current.getElapsedMs());
    };
    window.addEventListener('pagehide', onHide);
    return () => window.removeEventListener('pagehide', onHide);
  }, [commitFocus]);

  const changeTask = (value: string) => {
    setTask(value);
    onConfigChange({ ...config, task: value });
  };

  const sendReaction = (targetSocketId: string, reactionType: ReactionType) => {
    socket.emit('send_reaction', { targetSocketId, reactionType });
  };

  /* --------------------------- Popover control --------------------------- */

  const cancelClose = () => {
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    closeTimerRef.current = null;
  };
  const hoverStart = (id: string) => {
    cancelClose();
    if (pinned && openId !== id) setPinned(false);
    setOpenId(id);
  };
  const hoverEnd = () => {
    if (pinned) return;
    cancelClose();
    closeTimerRef.current = setTimeout(() => setOpenId(null), 180);
  };
  const togglePinned = (id: string) => {
    cancelClose();
    if (openId === id && pinned) {
      setOpenId(null);
      setPinned(false);
    } else {
      setOpenId(id);
      setPinned(true);
    }
  };

  useEffect(() => {
    if (!openId) return;
    const onDown = (e: PointerEvent) => {
      const el = e.target as HTMLElement | null;
      if (el?.closest('[data-avatar-card]') || el?.closest('[data-avatar-popover]')) return;
      setOpenId(null);
      setPinned(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenId(null);
        setPinned(false);
      }
    };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [openId]);

  useEffect(() => {
    if (openId && !users.some((u) => u.socketId === openId)) setOpenId(null);
  }, [users, openId]);

  /* -------------------------------- View -------------------------------- */

  const myId = selfId ?? socket.id ?? null;
  const serverNow = Date.now() + serverOffset;
  const sortedUsers = useMemo(() => {
    const list = [...users];
    list.sort((a, b) => {
      if (a.socketId === myId) return -1;
      if (b.socketId === myId) return 1;
      return a.joinedAt - b.joinedAt;
    });
    return list;
  }, [users, myId]);
  const focusCount = users.filter((u) => u.status === 'focus').length;
  const stats = completion ? getStats() : null;

  return (
    <div className="relative flex h-dvh flex-col overflow-hidden text-[#EAE4D9]">
      <RoomBackground room={room} />

      {/* -------------------------- Seamless Top Bar -------------------------- */}
      <header className="relative z-20 flex items-center justify-between gap-4 border-b border-[#ebe4d8]/[0.08] px-5 py-4 sm:px-8">
        <div className="flex min-w-0 items-baseline gap-3">
          <span className="hidden font-mono text-xs text-[#8E877D] sm:inline">{room.code}</span>
          <h1 className="truncate font-serif text-2xl tracking-tight text-[#EAE4D9] sm:text-[26px]">
            {room.name}
          </h1>
        </div>

        <div className="flex shrink-0 items-center gap-4 sm:gap-6">
          <p className="flex items-center gap-2 text-[11px] uppercase tracking-widest text-[#8E877D]">
            <span
              className="inline-block h-1.5 w-1.5 rounded-full"
              style={{ backgroundColor: connected ? '#7D9B76' : '#C88A55' }}
            />
            {connected ? (
              <span>
                <span className="font-mono tabular-nums text-[#EAE4D9]">{focusCount}</span> fokus
              </span>
            ) : (
              <span className="flex items-center gap-1 text-[#C88A55]">
                <WifiOff className="h-3 w-3" strokeWidth={1.5} /> Terputus
              </span>
            )}
          </p>

          <button
            type="button"
            onClick={() => socket.emit('toggle_demo_bots', { enabled: !demoBots })}
            disabled={!joined}
            className={`flex items-center gap-1.5 text-xs transition-all duration-500 ease-out disabled:opacity-40 ${
              demoBots ? 'text-[#C88A55]' : 'text-[#8E877D] hover:text-[#EAE4D9]'
            }`}
            title="Tambahkan 3 bot ringan agar ruangan terasa hidup"
            aria-pressed={demoBots}
          >
            <Bot className="h-3.5 w-3.5" strokeWidth={1.5} />
            <span className="hidden sm:inline">Demo Bots</span>
          </button>

          <button
            type="button"
            onClick={copyInviteLink}
            className={`flex items-center gap-1.5 text-xs transition-all duration-500 ease-out ${
              copied ? 'text-[#7D9B76]' : 'text-[#8E877D] hover:text-[#EAE4D9]'
            }`}
            title="Salin tautan ruangan untuk mengundang rekan"
          >
            {copied ? (
              <Check className="h-3.5 w-3.5" strokeWidth={1.5} />
            ) : (
              <Link2 className="h-3.5 w-3.5" strokeWidth={1.5} />
            )}
            <span className="hidden sm:inline">{copied ? 'Tersalin' : 'Undang'}</span>
          </button>

          <button
            type="button"
            onClick={exitRoom}
            className="flex items-center gap-1.5 text-xs text-[#8E877D] transition-all duration-500 ease-out hover:text-[#EAE4D9]"
          >
            <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.5} />
            <span className="hidden sm:inline">Keluar</span>
          </button>
        </div>
      </header>

      {/* ------------------------- Spatial Open Canvas ------------------------ */}
      <main className="relative z-10 flex-1 overflow-y-auto">
        <div className="flex min-h-full flex-col items-center justify-center px-6 pb-32 pt-10 sm:px-12 sm:pb-36">
          {joinError && (
            <p className="mb-8 border border-[#C88A55]/30 bg-[#1A1917] px-4 py-2 text-xs text-[#C88A55]">
              {joinError}
            </p>
          )}

          {!connected && users.length === 0 && (
            <p className="mb-8 flex items-center gap-2 text-xs text-[#8E877D]">
              <WifiOff className="h-3.5 w-3.5" strokeWidth={1.5} />
              Menghubungkan ke server real-time (port 3001)…
            </p>
          )}

          {/* Avatar duduk bebas di ruang terbuka yang lapang */}
          <div className="flex w-full max-w-4xl flex-wrap items-start justify-center gap-x-10 gap-y-12 sm:gap-x-14 sm:gap-y-14">
            {sortedUsers.map((user) => (
              <AvatarDesk
                key={user.socketId}
                user={user}
                isSelf={user.socketId === myId}
                serverNow={serverNow}
                reactions={reactions.filter((r) => r.targetSocketId === user.socketId)}
                glowing={!!glowing[user.socketId]}
                open={openId === user.socketId}
                onHoverStart={hoverStart}
                onHoverEnd={hoverEnd}
                onToggle={togglePinned}
                onReact={sendReaction}
              />
            ))}
          </div>

          {joined && users.length <= 1 && !demoBots && (
            <p className="mt-14 max-w-sm text-center text-xs leading-relaxed text-[#8E877D]">
              Ruangan ini masih lengang. Buka tab lain, ajak seorang rekan, atau aktifkan{' '}
              <button
                type="button"
                onClick={() => socket.emit('toggle_demo_bots', { enabled: true })}
                className="border-b border-[#8E877D]/50 text-[#EAE4D9] transition-colors hover:border-[#C88A55] hover:text-[#C88A55]"
              >
                Demo Bots
              </button>
              .
            </p>
          )}
        </div>
      </main>

      {/* --------------------- Floating Tactile Bottom Deck -------------------- */}
      <footer
        className="pointer-events-none fixed inset-x-0 bottom-0 z-30 flex justify-center px-3 pb-4 sm:px-6 sm:pb-6"
        style={{ paddingBottom: 'max(1rem, env(safe-area-inset-bottom))' }}
      >
        <div className="pointer-events-auto grid w-full max-w-4xl grid-cols-2 items-center gap-x-4 gap-y-3 rounded-2xl border border-[#ebe4d8]/[0.09] bg-[#1A1917] px-4 py-3 shadow-2xl sm:px-5 md:grid-cols-[1fr_auto_1fr]">
          <div className="order-2 justify-self-start md:order-none">
            <AmbientMixer room={room} />
          </div>

          <div className="order-1 col-span-2 border-b border-[#ebe4d8]/[0.06] pb-3 md:order-none md:col-span-1 md:border-b-0 md:border-x md:border-[#ebe4d8]/[0.07] md:px-6 md:pb-0">
            <TimerPanel
              timer={timer}
              task={task}
              disabled={!!completion}
              onTaskChange={changeTask}
              onTogglePause={() => (timer.running ? goBreak() : goFocus())}
              onFinish={() => finishSession(false)}
            />
          </div>

          <div className="order-3 justify-self-end md:order-none">
            <StatusToggle status={status} onChange={(s) => (s === 'focus' ? goFocus() : goBreak())} />
          </div>
        </div>
      </footer>

      {/* ---------------------------- Quiet Toasts ---------------------------- */}
      <div
        className="pointer-events-none fixed inset-x-0 top-20 z-[65] flex flex-col items-center gap-2 px-4"
        aria-live="polite"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            className="fade-in flex items-center gap-2 rounded-full border border-[#ebe4d8]/[0.1] bg-[#1F1D1A] px-4 py-2 text-xs text-[#EAE4D9] shadow-lg"
          >
            {t.icon === 'complete' ? (
              <CheckCircle2 className="h-3.5 w-3.5 text-[#7D9B76]" strokeWidth={1.5} />
            ) : (
              <ReactionIcon type={t.icon} className="h-3.5 w-3.5 text-[#C88A55]" />
            )}
            <span>{t.text}</span>
          </div>
        ))}
      </div>

      {completion && stats && (
        <CompletionModal
          username={config.username}
          roomName={room.name}
          task={task}
          seconds={completion.seconds}
          counted={completion.counted}
          completedAt={completion.completedAt}
          totalFocusSeconds={stats.totalFocusSeconds}
          sessionsCompleted={stats.sessionsCompleted}
          onNewSession={startNewSession}
          onExit={exitRoom}
        />
      )}
    </div>
  );
}
