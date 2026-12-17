'use client';

import { ArrowUpRight, WifiOff } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import PreJoinModal from '@/components/PreJoinModal';
import { ROOMS, type RoomTheme } from '@/lib/rooms';
import { getSocket } from '@/lib/socket';
import { EMPTY_STATS, getStats, saveSessionConfig, subscribeStats, type PersonalStats } from '@/lib/storage';
import { formatDuration } from '@/lib/time';
import type { RoomsCount, SessionConfig } from '@/lib/types';

export default function LobbyPage() {
  const router = useRouter();
  const [counts, setCounts] = useState<RoomsCount | null>(null);
  const [connected, setConnected] = useState<boolean | null>(null);
  const [stats, setStats] = useState<PersonalStats>(EMPTY_STATS);
  const [selected, setSelected] = useState<RoomTheme | null>(null);

  useEffect(() => {
    setStats(getStats());
    return subscribeStats(() => setStats(getStats()));
  }, []);

  useEffect(() => {
    const socket = getSocket();
    const request = () => {
      setConnected(true);
      socket.emit('get_rooms_count', (data: RoomsCount) => setCounts(data));
    };
    const onDisconnect = () => setConnected(false);
    const onError = () => setConnected(false);

    socket.on('rooms_count', setCounts);
    socket.on('connect', request);
    socket.on('disconnect', onDisconnect);
    socket.on('connect_error', onError);
    if (socket.connected) request();
    else if (!socket.active) socket.connect();

    return () => {
      socket.off('rooms_count', setCounts);
      socket.off('connect', request);
      socket.off('disconnect', onDisconnect);
      socket.off('connect_error', onError);
    };
  }, []);

  const handleJoin = (config: SessionConfig) => {
    if (!selected) return;
    saveSessionConfig(selected.id, config);
    router.push(`/room/${selected.id}`);
  };

  const totalOnline = counts ? Object.values(counts).reduce((a, b) => a + b, 0) : 0;

  return (
    <main className="relative flex min-h-dvh flex-col bg-[#121110] text-[#EAE4D9]">
      {/* Subtle warm radial corner vignette */}
      <div
        className="pointer-events-none fixed inset-0"
        style={{
          background:
            'radial-gradient(900px 550px at 8% 0%, rgba(200, 138, 85, 0.045), transparent 65%), radial-gradient(700px 500px at 95% 100%, rgba(125, 155, 118, 0.03), transparent 65%)',
        }}
        aria-hidden
      />

      <div className="relative mx-auto flex w-full max-w-4xl flex-1 flex-col px-6 pb-8 pt-6 sm:px-10 sm:pt-9">
        {/* Top bar */}
        <header className="flex items-center justify-between gap-4 border-b border-[#ebe4d8]/[0.08] pb-4">
          <div className="flex items-baseline gap-3">
            <span className="font-serif text-2xl tracking-tight text-[#EAE4D9]">KamarSunyi</span>
            <span className="hidden text-xs tracking-wide text-[#8E877D] sm:inline">
              Ruang kerja virtual senyap
            </span>
          </div>

          <div className="flex items-center gap-2 text-xs text-[#8E877D]">
            {connected === false ? (
              <span className="flex items-center gap-1.5 text-[#C88A55]">
                <WifiOff className="h-3.5 w-3.5" strokeWidth={1.5} />
                Server belum terhubung
              </span>
            ) : (
              <span className="flex items-center gap-2">
                <span
                  className="h-1.5 w-1.5 rounded-full transition-all duration-500 ease-out"
                  style={{ backgroundColor: connected ? '#7D9B76' : '#5E5850' }}
                />
                {connected ? (
                  <span>
                    <span className="font-mono tabular-nums text-[#EAE4D9]">{totalOnline}</span> orang hadir
                  </span>
                ) : (
                  <span>Menghubungkan…</span>
                )}
              </span>
            )}
          </div>
        </header>

        {/* Quiet editorial preamble */}
        <section className="fade-in pb-7 pt-7 sm:pb-9 sm:pt-9">
          <h1 className="max-w-2xl font-serif text-4xl leading-[1.08] tracking-tight text-[#EAE4D9] sm:text-5xl">
            Fokus bersama, <span className="italic text-[#C88A55]">dalam diam.</span>
          </h1>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-[#8E877D]">
            Tanpa kamera, tanpa mikrofon, tanpa kolom chat. Pilih sebuah ruangan, tuliskan satu tujuan, dan bekerja
            berdampingan dengan tenang.
          </p>
        </section>

        {/* Architectural Room Directory */}
        <section aria-label="Daftar ruangan" className="fade-in">
          <div className="flex items-center justify-between border-b border-[#ebe4d8]/[0.08] pb-2.5 text-[11px] uppercase tracking-[0.18em] text-[#8E877D]">
            <span>Direktori Ruangan</span>
            <span>Kehadiran</span>
          </div>

          <div className="divide-y divide-[#ebe4d8]/[0.08] border-b border-[#ebe4d8]/[0.08]">
            {ROOMS.map((room) => {
              const count = counts?.[room.id] ?? 0;
              return (
                <button
                  key={room.id}
                  type="button"
                  onClick={() => setSelected(room)}
                  className="group flex w-full flex-col gap-2 py-5 text-left transition-all duration-500 ease-out hover:bg-[#1A1917]/60 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#C88A55] sm:flex-row sm:items-center sm:justify-between sm:px-4 sm:py-5"
                >
                  <div className="flex items-baseline gap-5 sm:gap-7">
                    <span className="font-mono text-xs tabular-nums text-[#8E877D] transition-all duration-500 ease-out group-hover:text-[#C88A55]">
                      {room.code}
                    </span>
                    <div>
                      <h2 className="font-serif text-2xl tracking-tight text-[#EAE4D9] transition-all duration-500 ease-out group-hover:translate-x-1 sm:text-[34px] sm:leading-none">
                        {room.name}
                      </h2>
                      <p className="mt-1.5 text-sm text-[#8E877D]">{room.tagline}</p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pl-9 sm:justify-end sm:gap-8 sm:pl-0">
                    <span className="flex items-center gap-2 text-xs text-[#8E877D]">
                      <span
                        className="h-1.5 w-1.5 rounded-full transition-all duration-500 ease-out"
                        style={{
                          backgroundColor: count > 0 ? '#7D9B76' : 'rgba(235, 228, 216, 0.2)',
                        }}
                      />
                      <span className="font-mono tabular-nums text-[#EAE4D9]">{counts ? count : '—'}</span>
                      <span>aktif</span>
                    </span>

                    <ArrowUpRight
                      className="h-4 w-4 text-[#8E877D] transition-all duration-500 ease-out group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[#EAE4D9]"
                      strokeWidth={1.5}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Quiet footnote: Personal Stats from localStorage */}
        <footer className="mt-auto flex flex-col gap-2 pt-7 text-xs text-[#8E877D] sm:flex-row sm:items-center sm:justify-between">
          <p className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span className="uppercase tracking-[0.14em] text-[#5E5850]">Catatan pribadimu</span>
            <span>
              Total fokus{' '}
              <span className="font-mono tabular-nums text-[#EAE4D9]">
                {formatDuration(stats.totalFocusSeconds)}
              </span>
            </span>
            <span className="text-[#5E5850]">/</span>
            <span>
              Sesi selesai{' '}
              <span className="font-mono tabular-nums text-[#EAE4D9]">{stats.sessionsCompleted}</span>
            </span>
          </p>
          <p className="text-[#5E5850]">Tersimpan lokal di perangkat ini</p>
        </footer>
      </div>

      {selected && <PreJoinModal room={selected} onSubmit={handleJoin} onClose={() => setSelected(null)} />}
    </main>
  );
}
