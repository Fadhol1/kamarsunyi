import cors, { type CorsOptions } from 'cors';
import express from 'express';
import { createServer } from 'http';
import { Server, type Socket } from 'socket.io';
import { BotManager } from './bots';
import {
  AVATAR_IDS,
  ROOM_IDS,
  STATUSES,
  type AvatarId,
  type JoinRoomPayload,
  type ReactionEvent,
  type RoomId,
  type RoomStatePayload,
  type RoomUser,
  type RoomsCount,
  type SendReactionPayload,
  type TimerSnapshot,
  type UpdateStatusPayload,
  type UserCompletedEvent,
  type UserStatus,
} from './types';

const PORT = Number(process.env.PORT) || 3001;
const MAX_USERNAME = 20;
const MAX_TASK = 50;
const MAX_DURATION_SECONDS = 4 * 60 * 60;
const REACTION_COOLDOWN_MS = 700;

/* -------------------------------------------------------------------------- */
/*                                    CORS                                    */
/* -------------------------------------------------------------------------- */

// CLIENT_ORIGIN bisa berisi daftar origin dipisah koma (mendukung wildcard, mis. https://*.vercel.app).
// Jika kosong, izinkan origin apa pun yang berjalan di port 3000 (localhost / IP LAN).
const explicitOrigins = (process.env.CLIENT_ORIGIN ?? '')
  .split(',')
  .map((o) => o.trim().replace(/\/+$/, ''))
  .filter(Boolean);

function matchesOriginPattern(origin: string, pattern: string): boolean {
  if (pattern === '*') return true;
  if (!pattern.includes('*')) return origin === pattern;
  const escaped = pattern.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '[^/]+');
  return new RegExp(`^${escaped}$`).test(origin);
}

function isAllowedOrigin(origin: string | undefined): boolean {
  if (!origin) return true; // tools non-browser (curl, health check)
  const normalized = origin.replace(/\/+$/, '');
  if (explicitOrigins.length > 0) {
    return explicitOrigins.some((pattern) => matchesOriginPattern(normalized, pattern));
  }
  return /^https?:\/\/[^/]+:3000$/.test(normalized);
}

const corsOptions: CorsOptions = {
  origin: (origin, callback) => callback(null, isAllowedOrigin(origin)),
  methods: ['GET', 'POST'],
};

/* -------------------------------------------------------------------------- */
/*                               In-memory state                              */
/* -------------------------------------------------------------------------- */

const rooms = new Map<RoomId, Map<string, RoomUser>>();
ROOM_IDS.forEach((id) => rooms.set(id, new Map()));

const socketRoom = new Map<string, RoomId>();
const lastReactionAt = new Map<string, number>();

/* -------------------------------------------------------------------------- */
/*                                   Server                                   */
/* -------------------------------------------------------------------------- */

const app = express();
app.use(cors(corsOptions));

app.get('/', (_req, res) => {
  res.json({ name: 'KamarSunyi realtime server', status: 'ok' });
});

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', rooms: getRoomsCount(), uptime: process.uptime() });
});

const httpServer = createServer(app);
const io = new Server(httpServer, { cors: corsOptions });

const bots = new BotManager(io, rooms, (roomId) => {
  broadcastRoomState(roomId);
  broadcastRoomsCount();
});

/* -------------------------------------------------------------------------- */
/*                                   Helpers                                  */
/* -------------------------------------------------------------------------- */

function isRoomId(value: unknown): value is RoomId {
  return typeof value === 'string' && (ROOM_IDS as readonly string[]).includes(value);
}

function isAvatarId(value: unknown): value is AvatarId {
  return typeof value === 'string' && (AVATAR_IDS as readonly string[]).includes(value);
}

function isStatus(value: unknown): value is UserStatus {
  return typeof value === 'string' && (STATUSES as readonly string[]).includes(value);
}

function sanitizeText(value: unknown, max: number): string {
  if (typeof value !== 'string') return '';
  // Buang karakter kontrol, rapikan spasi, potong sesuai batas.
  return value
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max);
}

function clampNumber(value: unknown, min: number, max: number, fallback: number): number {
  const n = typeof value === 'number' && Number.isFinite(value) ? value : fallback;
  return Math.min(max, Math.max(min, n));
}

function sanitizeTimer(raw: Partial<TimerSnapshot> | undefined, durationSeconds: number, prev?: TimerSnapshot): TimerSnapshot {
  const base: TimerSnapshot = prev ?? {
    mode: durationSeconds > 0 ? 'countdown' : 'stopwatch',
    durationSeconds,
    running: true,
    elapsedMs: 0,
    updatedAt: Date.now(),
  };
  if (!raw || typeof raw !== 'object') return base;
  const mode = raw.mode === 'stopwatch' || raw.mode === 'countdown' ? raw.mode : base.mode;
  return {
    mode,
    durationSeconds: mode === 'stopwatch' ? 0 : clampNumber(raw.durationSeconds, 60, MAX_DURATION_SECONDS, base.durationSeconds || 25 * 60),
    running: typeof raw.running === 'boolean' ? raw.running : base.running,
    elapsedMs: clampNumber(raw.elapsedMs, 0, MAX_DURATION_SECONDS * 1000 * 3, base.elapsedMs),
    // Selalu pakai jam server sebagai acuan.
    updatedAt: Date.now(),
  };
}

function getRoomsCount(): RoomsCount {
  const counts = {} as RoomsCount;
  for (const id of ROOM_IDS) counts[id] = rooms.get(id)?.size ?? 0;
  return counts;
}

function broadcastRoomsCount(): void {
  io.emit('rooms_count', getRoomsCount());
}

function broadcastRoomState(roomId: RoomId): void {
  const room = rooms.get(roomId);
  if (!room) return;
  const payload: RoomStatePayload = {
    roomId,
    users: [...room.values()].sort((a, b) => a.joinedAt - b.joinedAt),
    serverNow: Date.now(),
    demoBots: bots.isEnabled(roomId),
  };
  io.to(roomId).emit('room_state', payload);
}

function getUser(socket: Socket): { roomId: RoomId; user: RoomUser } | null {
  const roomId = socketRoom.get(socket.id);
  if (!roomId) return null;
  const user = rooms.get(roomId)?.get(socket.id);
  return user ? { roomId, user } : null;
}

function leaveCurrentRoom(socket: Socket): void {
  const roomId = socketRoom.get(socket.id);
  if (!roomId) return;
  const room = rooms.get(roomId);
  room?.delete(socket.id);
  socketRoom.delete(socket.id);
  socket.leave(roomId);

  // Bot dimatikan otomatis saat tidak ada manusia tersisa.
  const humansLeft = room ? [...room.values()].some((u) => !u.isBot) : false;
  if (!humansLeft && bots.isEnabled(roomId)) {
    bots.disable(roomId);
  }

  broadcastRoomState(roomId);
  broadcastRoomsCount();
}

type Ack<T = unknown> = (response: T) => void;
const safeAck = <T>(ack: unknown): Ack<T> => (typeof ack === 'function' ? (ack as Ack<T>) : () => undefined);

/* -------------------------------------------------------------------------- */
/*                                Socket events                               */
/* -------------------------------------------------------------------------- */

io.on('connection', (socket) => {
  socket.on('get_rooms_count', (ack?: unknown) => {
    const counts = getRoomsCount();
    if (typeof ack === 'function') safeAck<RoomsCount>(ack)(counts);
    else socket.emit('rooms_count', counts);
  });

  socket.on('join_room', (payload: JoinRoomPayload, ack?: unknown) => {
    const reply = safeAck<{ ok: boolean; error?: string; socketId?: string; serverNow?: number }>(ack);
    if (!payload || !isRoomId(payload.roomId)) return reply({ ok: false, error: 'Ruangan tidak ditemukan.' });

    const username = sanitizeText(payload.username, MAX_USERNAME);
    const task = sanitizeText(payload.task, MAX_TASK);
    if (!username) return reply({ ok: false, error: 'Nama panggilan wajib diisi.' });
    if (!task) return reply({ ok: false, error: 'Target fokus wajib diisi.' });

    const durationSeconds = Math.round(clampNumber(payload.durationSeconds, 0, MAX_DURATION_SECONDS, 25 * 60));

    leaveCurrentRoom(socket);

    const user: RoomUser = {
      socketId: socket.id,
      username,
      avatar: isAvatarId(payload.avatar) ? payload.avatar : 'typing',
      task,
      status: isStatus(payload.status) ? payload.status : 'focus',
      timer: sanitizeTimer(payload.timer, durationSeconds),
      joinedAt: Date.now(),
      completedSessions: 0,
      isBot: false,
    };

    rooms.get(payload.roomId)!.set(socket.id, user);
    socketRoom.set(socket.id, payload.roomId);
    socket.join(payload.roomId);

    reply({ ok: true, socketId: socket.id, serverNow: Date.now() });
    broadcastRoomState(payload.roomId);
    broadcastRoomsCount();
  });

  socket.on('leave_room', () => leaveCurrentRoom(socket));

  socket.on('update_status', (payload: UpdateStatusPayload) => {
    const found = getUser(socket);
    if (!found || !payload) return;
    const { roomId, user } = found;

    if (isStatus(payload.status)) user.status = payload.status;
    if (payload.task !== undefined) {
      const task = sanitizeText(payload.task, MAX_TASK);
      if (task) user.task = task;
    }
    if (payload.timer) user.timer = sanitizeTimer(payload.timer, user.timer.durationSeconds, user.timer);

    broadcastRoomState(roomId);
  });

  socket.on('send_reaction', (payload: SendReactionPayload) => {
    const found = getUser(socket);
    if (!found || !payload) return;
    if (payload.reactionType !== 'coffee' && payload.reactionType !== 'clap') return;

    const now = Date.now();
    if (now - (lastReactionAt.get(socket.id) ?? 0) < REACTION_COOLDOWN_MS) return;

    const target = rooms.get(found.roomId)?.get(payload.targetSocketId);
    if (!target || target.socketId === socket.id) return;
    lastReactionAt.set(socket.id, now);

    const event: ReactionEvent = {
      id: `${now}-${Math.random().toString(36).slice(2, 8)}`,
      roomId: found.roomId,
      fromSocketId: socket.id,
      fromUsername: found.user.username,
      targetSocketId: target.socketId,
      reactionType: payload.reactionType,
    };
    io.to(found.roomId).emit('receive_reaction', event);
  });

  socket.on('complete_session', (payload: { roomId?: RoomId } | undefined) => {
    const found = getUser(socket);
    if (!found) return;
    if (payload?.roomId && payload.roomId !== found.roomId) return;

    found.user.completedSessions += 1;
    const event: UserCompletedEvent = {
      roomId: found.roomId,
      socketId: socket.id,
      username: found.user.username,
    };
    io.to(found.roomId).emit('user_completed', event);
    broadcastRoomState(found.roomId);
  });

  socket.on('toggle_demo_bots', (payload: { enabled?: boolean } | undefined) => {
    const found = getUser(socket);
    if (!found) return;
    const enabled = typeof payload?.enabled === 'boolean' ? payload.enabled : !bots.isEnabled(found.roomId);
    if (enabled) bots.enable(found.roomId);
    else bots.disable(found.roomId);
    broadcastRoomState(found.roomId);
  });

  socket.on('disconnect', () => {
    leaveCurrentRoom(socket);
    lastReactionAt.delete(socket.id);
  });
});

httpServer.listen(PORT, () => {
  console.log(`🌙 KamarSunyi realtime server berjalan di http://localhost:${PORT}`);
});
