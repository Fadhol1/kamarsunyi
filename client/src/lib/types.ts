export type RoomId = 'perpustakaan-hujan' | 'kafe-tengah-malam' | 'ruang-coding';
export type AvatarId = 'typing' | 'reading' | 'writing' | 'music' | 'coffee' | 'design';
export type UserStatus = 'focus' | 'idle' | 'break';
export type ReactionType = 'coffee' | 'clap';

export interface TimerSnapshot {
  mode: 'countdown' | 'stopwatch';
  durationSeconds: number;
  running: boolean;
  elapsedMs: number;
  /** Jam server (ms) saat snapshot diterima server. */
  updatedAt: number;
}

export interface RoomUser {
  socketId: string;
  username: string;
  avatar: AvatarId;
  task: string;
  status: UserStatus;
  timer: TimerSnapshot;
  joinedAt: number;
  completedSessions: number;
  isBot: boolean;
}

export interface SessionConfig {
  username: string;
  avatar: AvatarId;
  task: string;
  /** 0 = mode bebas (stopwatch). */
  durationSeconds: number;
}

export interface RoomStatePayload {
  roomId: RoomId;
  users: RoomUser[];
  serverNow: number;
  demoBots: boolean;
}

export interface ReactionEvent {
  id: string;
  roomId: RoomId;
  fromSocketId: string;
  fromUsername: string;
  targetSocketId: string;
  reactionType: ReactionType;
}

export interface UserCompletedEvent {
  roomId: RoomId;
  socketId: string;
  username: string;
}

export type RoomsCount = Record<RoomId, number>;
