'use client';

import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import PreJoinModal from '@/components/PreJoinModal';
import RoomBackground from '@/components/RoomBackground';
import RoomSession from '@/components/RoomSession';
import { getRoom } from '@/lib/rooms';
import { getSessionConfig, saveSessionConfig } from '@/lib/storage';
import type { SessionConfig } from '@/lib/types';

export default function RoomPage() {
  const params = useParams<{ roomId: string }>();
  const router = useRouter();
  const room = getRoom(params?.roomId);
  const [config, setConfig] = useState<SessionConfig | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (room) setConfig(getSessionConfig(room.id));
    setReady(true);
  }, [room]);

  if (!room) {
    return (
      <main className="grid min-h-dvh place-items-center bg-[#121110] p-6 text-center text-[#EAE4D9]">
        <div>
          <p className="font-serif text-2xl">Ruangan tidak ditemukan.</p>
          <Link
            href="/"
            className="mt-4 inline-block border-b border-[#C88A55]/60 pb-0.5 text-xs text-[#C88A55] transition-colors hover:border-[#C88A55]"
          >
            Kembali ke lobby
          </Link>
        </div>
      </main>
    );
  }

  if (!ready) return <main className="min-h-dvh bg-[#121110]" />;

  if (!config) {
    return (
      <main className="relative min-h-dvh overflow-hidden bg-[#121110]">
        <RoomBackground room={room} />
        <PreJoinModal
          room={room}
          onSubmit={(c) => {
            saveSessionConfig(room.id, c);
            setConfig(c);
          }}
          onClose={() => router.push('/')}
        />
      </main>
    );
  }

  return (
    <RoomSession
      room={room}
      config={config}
      onConfigChange={(c) => {
        saveSessionConfig(room.id, c);
        setConfig(c);
      }}
    />
  );
}
