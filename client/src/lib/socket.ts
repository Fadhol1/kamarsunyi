'use client';

import { io, type Socket } from 'socket.io-client';

let socket: Socket | null = null;

export function getSocketUrl(): string {
  const configured = process.env.NEXT_PUBLIC_SOCKET_URL?.trim().replace(/\/+$/, '');
  if (configured) return configured;
  if (typeof window === 'undefined') return 'http://localhost:3001';
  // Pakai hostname yang sama dengan halaman → bisa dites dari HP di jaringan lokal.
  return `${window.location.protocol}//${window.location.hostname}:3001`;
}

/** Satu koneksi Socket.io untuk seluruh aplikasi (lobby ↔ ruangan). */
export function getSocket(): Socket {
  if (!socket) {
    socket = io(getSocketUrl(), {
      transports: ['websocket', 'polling'],
      reconnectionDelay: 800,
      reconnectionDelayMax: 4000,
    });
  }
  return socket;
}
