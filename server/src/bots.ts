import type { Server } from 'socket.io';
import type { AvatarId, ReactionEvent, RoomId, RoomUser, UserCompletedEvent } from './types';

interface BotProfile {
  username: string;
  avatar: AvatarId;
  task: string;
}

const BOT_PROFILES: BotProfile[] = [
  { username: 'Raka', avatar: 'typing', task: 'Refactor modul pembayaran' },
  { username: 'Sekar', avatar: 'reading', task: 'Baca jurnal metodologi penelitian' },
  { username: 'Dimas', avatar: 'writing', task: 'Nulis draft bab 3 skripsi' },
  { username: 'Laras', avatar: 'music', task: 'Desain ulang landing page' },
  { username: 'Bayu', avatar: 'coffee', task: 'Rapikan laporan keuangan Q4' },
  { username: 'Nadia', avatar: 'design', task: 'Ilustrasi untuk buku anak' },
];

const BOT_COUNT = 3;
const TICK_MS = 5000;

function shuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function currentElapsed(user: RoomUser, now: number): number {
  const { timer } = user;
  return timer.elapsedMs + (timer.running ? Math.max(0, now - timer.updatedAt) : 0);
}

/**
 * Bot demo ringan: hidup sepenuhnya di memori server, tidak punya socket.
 * Mereka sesekali istirahat, menyelesaikan sesi, dan mengirim reaksi senyap.
 */
export class BotManager {
  private intervals = new Map<RoomId, NodeJS.Timeout>();

  constructor(
    private io: Server,
    private rooms: Map<RoomId, Map<string, RoomUser>>,
    private onChange: (roomId: RoomId) => void,
  ) {}

  isEnabled(roomId: RoomId): boolean {
    return this.intervals.has(roomId);
  }

  enable(roomId: RoomId): void {
    if (this.isEnabled(roomId)) return;
    const room = this.rooms.get(roomId);
    if (!room) return;

    const now = Date.now();
    shuffle(BOT_PROFILES)
      .slice(0, BOT_COUNT)
      .forEach((profile, index) => {
        const durationSeconds = Math.random() < 0.5 ? 25 * 60 : 50 * 60;
        const bot: RoomUser = {
          socketId: `bot-${roomId}-${index}-${Math.random().toString(36).slice(2, 7)}`,
          username: profile.username,
          avatar: profile.avatar,
          task: profile.task,
          status: Math.random() < 0.8 ? 'focus' : 'break',
          timer: {
            mode: 'countdown',
            durationSeconds,
            running: true,
            elapsedMs: Math.floor(Math.random() * durationSeconds * 0.7) * 1000,
            updatedAt: now,
          },
          joinedAt: now + index,
          completedSessions: 0,
          isBot: true,
        };
        bot.timer.running = bot.status === 'focus';
        room.set(bot.socketId, bot);
      });

    this.intervals.set(
      roomId,
      setInterval(() => this.tick(roomId), TICK_MS),
    );
    this.onChange(roomId);
  }

  disable(roomId: RoomId): void {
    const interval = this.intervals.get(roomId);
    if (interval) clearInterval(interval);
    this.intervals.delete(roomId);

    const room = this.rooms.get(roomId);
    if (!room) return;
    let removed = false;
    for (const [id, user] of room) {
      if (user.isBot) {
        room.delete(id);
        removed = true;
      }
    }
    if (removed) this.onChange(roomId);
  }

  private tick(roomId: RoomId): void {
    const room = this.rooms.get(roomId);
    if (!room) return;
    const now = Date.now();
    const users = [...room.values()];
    const bots = users.filter((u) => u.isBot);
    const humans = users.filter((u) => !u.isBot);
    let changed = false;

    for (const bot of bots) {
      const elapsed = currentElapsed(bot, now);

      // Sesi bot selesai → kilau apresiasi untuk semua orang.
      if (bot.timer.mode === 'countdown' && elapsed >= bot.timer.durationSeconds * 1000) {
        bot.completedSessions += 1;
        bot.timer = { ...bot.timer, elapsedMs: 0, running: false, updatedAt: now };
        bot.status = 'break';
        const event: UserCompletedEvent = { roomId, socketId: bot.socketId, username: bot.username };
        this.io.to(roomId).emit('user_completed', event);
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

      // Sesekali beri semangat ke manusia (atau sesama bot).
      if (Math.random() < 0.03) {
        const pool = humans.length > 0 && Math.random() < 0.75 ? humans : bots.filter((b) => b !== bot);
        const target = pool[Math.floor(Math.random() * pool.length)];
        if (target) {
          const reaction: ReactionEvent = {
            id: `${now}-${Math.random().toString(36).slice(2, 8)}`,
            roomId,
            fromSocketId: bot.socketId,
            fromUsername: bot.username,
            targetSocketId: target.socketId,
            reactionType: Math.random() < 0.5 ? 'coffee' : 'clap',
          };
          this.io.to(roomId).emit('receive_reaction', reaction);
        }
      }
    }

    if (changed) this.onChange(roomId);
  }
}
