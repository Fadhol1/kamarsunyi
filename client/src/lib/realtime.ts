'use client';

import type { RealtimeChannel } from '@supabase/supabase-js';
import { ROOMS } from './rooms';
import { getSocket } from './socket';
import { getSupabaseClient, isSupabaseEnabled } from './supabase';
import type {
  AvatarId,
  ReactionEvent,
  ReactionType,
  RoomId,
  RoomStatePayload,
  RoomUser,
  RoomsCount,
  SessionConfig,
  TimerSnapshot,
  UserCompletedEvent,
  UserStatus,
} from './types';

/* -------------------------------------------------------------------------- */
/*                               Lobby counts                                 */
/* -------------------------------------------------------------------------- */

const EMPTY_COUNTS: RoomsCount = {
  'perpustakaan-hujan': 0,
  'kafe-tengah-malam': 0,
  'ruang-coding': 0,
};

const roomChannelName = (roomId: RoomId) => `kamarsunyi:room:${roomId}`;

export function subscribeLobbyCounts(
  onCounts: (counts: RoomsCount) => void,
  onConnectionChange: (connected: boolean) => void,
): () => void {
  const supabase = getSupabaseClient();
  if (supabase) {
    const counts: RoomsCount = { ...EMPTY_COUNTS };
    const subscribed = new Set<RoomId>();
    const channels: RealtimeChannel[] = [];

    ROOMS.forEach((room) => {
      // Gunakan key unik sementara agar tidak bentrok dengan tab yang masuk ruangan, tanpa memanggil track().
      const ch = supabase.channel(roomChannelName(room.id));
      ch.on('presence', { event: 'sync' }, () => {
        const state = ch.presenceState<RoomUser>();
        counts[room.id] = Object.keys(state).length;
        onCounts({ ...counts });
      }).subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          subscribed.add(room.id);
          onConnectionChange(true);
          const state = ch.presenceState<RoomUser>();
          counts[room.id] = Object.keys(state).length;
          onCounts({ ...counts });
        } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          if (subscribed.size === 0) onConnectionChange(false);
        }
      });
      channels.push(ch);
    });

    return () => {
      channels.forEach((ch) => {
        void supabase.removeChannel(ch);
      });
    };
  }

  // Fallback lokal: Socket.io server (port 3001)
  const socket = getSocket();
  const request = () => {
    onConnectionChange(true);
    socket.emit('get_rooms_count', (data: RoomsCount) => onCounts(data));
  };
  const onDisconnect = () => onConnectionChange(false);
  const onError = () => onConnectionChange(false);

  socket.on('rooms_count', onCounts);
  socket.on('connect', request);
  socket.on('disconnect', onDisconnect);
  socket.on('connect_error', onError);
  if (socket.connected) request();
  else if (!socket.active) socket.connect();

  return () => {
    socket.off('rooms_count', onCounts);
    socket.off('connect', request);
    socket.off('disconnect', onDisconnect);
    socket.off('connect_error', onError);
  };
}

/* -------------------------------------------------------------------------- */
/*                                Room session                                */
/* -------------------------------------------------------------------------- */

export interface RoomSessionConnection {
  updateStatus: (payload: { status: UserStatus; task: string; timer: Omit<TimerSnapshot, 'updatedAt'> }) => void;
  sendReaction: (targetSocketId: string, reactionType: ReactionType) => void;
  completeSession: () => void;
  toggleDemoBots: (enabled: boolean) => void;
  leave: () => void;
}

export interface ConnectRoomOptions {
  roomId: RoomId;
  config: SessionConfig;
  initialStatus: UserStatus;
  initialTimer: Omit<TimerSnapshot, 'updatedAt'>;
  onJoined: (info: { selfId: string; serverNow: number }) => void;
  onRoomState: (payload: RoomStatePayload) => void;
  onReaction: (event: ReactionEvent) => void;
  onCompleted: (event: UserCompletedEvent) => void;
  onConnectionChange: (connected: boolean) => void;
  onError: (message: string) => void;
}

/* ---------------------- Demo Bots lokal (mode Supabase) --------------------- */

const BOT_PROFILES: { username: string; avatar: AvatarId; task: string }[] = [
  { username: 'Raka', avatar: 'typing', task: 'Refactor modul pembayaran' },
  { username: 'Sekar', avatar: 'reading', task: 'Baca jurnal metodologi penelitian' },
  { username: 'Dimas', avatar: 'writing', task: 'Nulis draft bab 3 skripsi' },
  { username: 'Laras', avatar: 'music', task: 'Desain ulang landing page' },
  { username: 'Bayu', avatar: 'coffee', task: 'Rapikan laporan keuangan Q4' },
  { username: 'Nadia', avatar: 'design', task: 'Ilustrasi untuk buku anak' },
];

function createDemoBots(roomId: RoomId): RoomUser[] {
  const now = Date.now();
  const shuffled = [...BOT_PROFILES].sort(() => Math.random() - 0.5).slice(0, 3);
  return shuffled.map((p, idx) => {
    const durationSeconds = Math.random() < 0.5 ? 25 * 60 : 50 * 60;
    const isFocus = Math.random() < 0.85;
    return {
      socketId: `bot-${roomId}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
      username: p.username,
      avatar: p.avatar,
      task: p.task,
      status: isFocus ? 'focus' : 'break',
      timer: {
        mode: 'countdown',
        durationSeconds,
        running: isFocus,
        elapsedMs: Math.floor(Math.random() * durationSeconds * 0.65) * 1000,
        updatedAt: now,
      },
      joinedAt: now + idx + 1,
      completedSessions: 0,
      isBot: true,
    };
  });
}

function makeClientId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `u-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function connectRoomSession(opts: ConnectRoomOptions): RoomSessionConnection {
  const supabase = getSupabaseClient();
  if (supabase) {
    return connectSupabaseRoom(supabase, opts);
  }
  return connectSocketRoom(opts);
}

function connectSupabaseRoom(
  supabase: NonNullable<ReturnType<typeof getSupabaseClient>>,
  opts: ConnectRoomOptions,
): RoomSessionConnection {
  const selfId = makeClientId();
  let joined = false;
  let closed = false;
  let demoBotsEnabled = false;
  let demoBots: RoomUser[] = [];
  let botInterval: ReturnType<typeof setInterval> | null = null;
  let lastReactionAt = 0;

  let selfUser: RoomUser = {
    socketId: selfId,
    username: opts.config.username,
    avatar: opts.config.avatar,
    task: opts.config.task,
    status: opts.initialStatus,
    timer: { ...opts.initialTimer, updatedAt: Date.now() },
    joinedAt: Date.now(),
    completedSessions: 0,
    isBot: false,
  };

  const ch = supabase.channel(roomChannelName(opts.roomId), {
    config: {
      presence: { key: selfId },
      broadcast: { self: true },
    },
  });

  const emitCombinedState = () => {
    if (closed) return;
    const raw = ch.presenceState<RoomUser>();
    const map = new Map<string, RoomUser>();
    for (const [key, entries] of Object.entries(raw)) {
      const latest = entries[entries.length - 1];
      if (latest && latest.username) {
        map.set(key, { ...latest, socketId: latest.socketId || key });
      }
    }
    if (!map.has(selfId) && joined) {
      map.set(selfId, selfUser);
    }
    const users = [...map.values(), ...demoBots].sort((a, b) => a.joinedAt - b.joinedAt);
    opts.onRoomState({
      roomId: opts.roomId,
      users,
      serverNow: Date.now(),
      demoBots: demoBotsEnabled,
    });
  };

  ch.on('presence', { event: 'sync' }, emitCombinedState)
    .on('broadcast', { event: 'reaction' }, ({ payload }) => {
      if (!closed && payload) opts.onReaction(payload as ReactionEvent);
    })
    .on('broadcast', { event: 'completed' }, ({ payload }) => {
      if (!closed && payload) opts.onCompleted(payload as UserCompletedEvent);
    })
    .subscribe(async (status) => {
      if (closed) return;
      if (status === 'SUBSCRIBED') {
        opts.onConnectionChange(true);
        const res = await ch.track(selfUser);
        if (res === 'ok') {
          joined = true;
          opts.onJoined({ selfId, serverNow: Date.now() });
          emitCombinedState();
        } else {
          opts.onError('Gagal bergabung ke ruangan.');
        }
      } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
        opts.onConnectionChange(false);
      }
    });

  const stopBots = () => {
    if (botInterval) clearInterval(botInterval);
    botInterval = null;
    demoBotsEnabled = false;
    demoBots = [];
    emitCombinedState();
  };

  const startBots = () => {
    if (demoBotsEnabled) return;
    demoBotsEnabled = true;
    demoBots = createDemoBots(opts.roomId);
    emitCombinedState();

    botInterval = setInterval(() => {
      if (closed) return;
      const now = Date.now();
      let changed = false;
      for (const bot of demoBots) {
        const elapsed =
          bot.timer.elapsedMs + (bot.timer.running ? Math.max(0, now - bot.timer.updatedAt) : 0);
        if (bot.timer.mode === 'countdown' && elapsed >= bot.timer.durationSeconds * 1000) {
          bot.completedSessions += 1;
          bot.timer = { ...bot.timer, elapsedMs: 0, running: false, updatedAt: now };
          bot.status = 'break';
          opts.onCompleted({ roomId: opts.roomId, socketId: bot.socketId, username: bot.username });
          changed = true;
          continue;
        }
        const roll = Math.random();
        if (bot.status === 'focus' && roll < 0.04) {
          bot.status = 'break';
          bot.timer = { ...bot.timer, elapsedMs: elapsed, running: false, updatedAt: now };
          changed = true;
        } else if (bot.status !== 'focus' && roll < 0.35) {
          bot.status = 'focus';
          bot.timer = { ...bot.timer, running: true, updatedAt: now };
          changed = true;
        }
        if (Math.random() < 0.03) {
          opts.onReaction({
            id: `${now}-${Math.random().toString(36).slice(2, 8)}`,
            roomId: opts.roomId,
            fromSocketId: bot.socketId,
            fromUsername: bot.username,
            targetSocketId: selfId,
            reactionType: Math.random() < 0.5 ? 'coffee' : 'clap',
          });
        }
      }
      if (changed) emitCombinedState();
    }, 5000);
  };

  return {
    updateStatus: ({ status, task, timer }) => {
      selfUser = {
        ...selfUser,
        status,
        task,
        timer: { ...timer, updatedAt: Date.now() },
      };
      if (joined && !closed) {
        void ch.track(selfUser);
      }
    },
    sendReaction: (targetSocketId, reactionType) => {
      const now = Date.now();
      if (now - lastReactionAt < 700 || targetSocketId === selfId) return;
      lastReactionAt = now;
      const event: ReactionEvent = {
        id: `${now}-${Math.random().toString(36).slice(2, 8)}`,
        roomId: opts.roomId,
        fromSocketId: selfId,
        fromUsername: selfUser.username,
        targetSocketId,
        reactionType,
      };
      // Jika target adalah bot lokal, tampilkan langsung tanpa broadcast.
      if (targetSocketId.startsWith('bot-')) {
        opts.onReaction(event);
        return;
      }
      void ch.send({ type: 'broadcast', event: 'reaction', payload: event });
    },
    completeSession: () => {
      selfUser = { ...selfUser, completedSessions: selfUser.completedSessions + 1 };
      if (joined && !closed) {
        void ch.track(selfUser);
        const event: UserCompletedEvent = {
          roomId: opts.roomId,
          socketId: selfId,
          username: selfUser.username,
        };
        void ch.send({ type: 'broadcast', event: 'completed', payload: event });
      }
    },
    toggleDemoBots: (enabled) => {
      if (enabled) startBots();
      else stopBots();
    },
    leave: () => {
      if (closed) return;
      closed = true;
      if (botInterval) clearInterval(botInterval);
      void ch.untrack();
      void supabase.removeChannel(ch);
    },
  };
}

/* ------------------------ Fallback Socket.io lokal ------------------------ */

function connectSocketRoom(opts: ConnectRoomOptions): RoomSessionConnection {
  const socket = getSocket();
  let latestStatus = opts.initialStatus;
  let latestTask = opts.config.task;
  let latestTimer = opts.initialTimer;

  const join = () => {
    opts.onConnectionChange(true);
    socket.emit(
      'join_room',
      {
        roomId: opts.roomId,
        username: opts.config.username,
        avatar: opts.config.avatar,
        task: latestTask,
        durationSeconds: opts.config.durationSeconds,
        status: latestStatus,
        timer: latestTimer,
      },
      (res: { ok: boolean; error?: string; socketId?: string; serverNow?: number }) => {
        if (res?.ok) {
          opts.onJoined({ selfId: res.socketId ?? socket.id ?? '', serverNow: res.serverNow ?? Date.now() });
        } else {
          opts.onError(res?.error ?? 'Gagal masuk ruangan.');
        }
      },
    );
  };

  const onState = (payload: RoomStatePayload) => {
    if (payload.roomId === opts.roomId) opts.onRoomState(payload);
  };
  const onReaction = (e: ReactionEvent) => {
    if (e.roomId === opts.roomId) opts.onReaction(e);
  };
  const onCompleted = (e: UserCompletedEvent) => {
    if (e.roomId === opts.roomId) opts.onCompleted(e);
  };
  const onDisconnect = () => opts.onConnectionChange(false);
  const onConnectError = () => opts.onConnectionChange(false);

  socket.on('connect', join);
  socket.on('disconnect', onDisconnect);
  socket.on('connect_error', onConnectError);
  socket.on('room_state', onState);
  socket.on('receive_reaction', onReaction);
  socket.on('user_completed', onCompleted);

  if (socket.connected) join();
  else if (!socket.active) socket.connect();

  return {
    updateStatus: ({ status, task, timer }) => {
      latestStatus = status;
      latestTask = task;
      latestTimer = timer;
      socket.emit('update_status', { status, task, timer });
    },
    sendReaction: (targetSocketId, reactionType) => {
      socket.emit('send_reaction', { targetSocketId, reactionType });
    },
    completeSession: () => {
      socket.emit('complete_session', { roomId: opts.roomId });
    },
    toggleDemoBots: (enabled) => {
      socket.emit('toggle_demo_bots', { enabled });
    },
    leave: () => {
      socket.off('connect', join);
      socket.off('disconnect', onDisconnect);
      socket.off('connect_error', onConnectError);
      socket.off('room_state', onState);
      socket.off('receive_reaction', onReaction);
      socket.off('user_completed', onCompleted);
      socket.emit('leave_room');
    },
  };
}

export { isSupabaseEnabled };
