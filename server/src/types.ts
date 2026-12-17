export const ROOM_IDS = ['perpustakaan-hujan', 'kafe-tengah-malam', 'ruang-coding'] as const;
export type RoomId = (typeof ROOM_IDS)[number];

export const AVATAR_IDS = ['typing', 'reading', 'writing', 'music', 'coffee', 'design'] as const;
export type AvatarId = (typeof AVATAR_IDS)[number];

export const STATUSES = ['focus', 'idle', 'break'] as const;
export type UserStatus = (typeof STATUSES)[number];

export type ReactionType = 'coffee' | 'clap';

/**
 * Snapshot timer milik user. `updatedAt` selalu memakai jam server sehingga
 * klien lain bisa menghitung sisa waktu tanpa terpengaruh perbedaan jam lokal.
 */
export interface TimerSnapshot {
  mode: 'countdown' | 'stopwatch';
  durationSeconds: number;
  running: boolean;
  elapsedMs: number;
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

export interface JoinRoomPayload {
  roomId: RoomId;
  username: string;
  avatar: AvatarId;
  task: string;
  durationSeconds: number;
  status?: UserStatus;
  timer?: Partial<TimerSnapshot>;
}

export interface UpdateStatusPayload {
  status: UserStatus;
  task?: string;
  timer?: Partial<TimerSnapshot>;
}

export interface SendReactionPayload {
  targetSocketId: string;
  reactionType: ReactionType;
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
