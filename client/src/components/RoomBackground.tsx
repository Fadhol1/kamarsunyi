'use client';

import { useMemo } from 'react';
import type { RoomTheme } from '@/lib/rooms';

function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

/**
 * Atmosfer ruangan organik & redup (pointer-events-none):
 * - Perpustakaan Hujan: rintik vertikal tipis & pelan (opacity 0.06–0.1) di atas #13161A.
 * - Kafe Tengah Malam: pendaran cahaya lampu hangat lembut di sudut atas di atas #171411.
 * - Ruang Coding: subtle architectural grid di atas #121413.
 */
export default function RoomBackground({ room }: { room: RoomTheme }) {
  const rainDrops = useMemo(() => {
    const rand = seeded(17);
    return Array.from({ length: 34 }, () => ({
      left: rand() * 100,
      height: 52 + rand() * 64,
      duration: 3.4 + rand() * 2.6,
      delay: -rand() * 6,
      opacity: 0.06 + rand() * 0.04, // 0.06 – 0.10
    }));
  }, []);

  return (
    <div
      className="pointer-events-none absolute inset-0 overflow-hidden transition-colors duration-500 ease-out"
      style={{ backgroundColor: room.baseColor }}
      aria-hidden
    >
      {/* Radial vignette lembut sesuai tema ruangan */}
      <div className="absolute inset-0" style={{ background: room.vignette }} />

      {/* Perpustakaan Hujan: rintik hujan vertikal sangat tipis & pelan */}
      {room.id === 'perpustakaan-hujan' && (
        <div className="absolute inset-0">
          {rainDrops.map((d, i) => (
            <span
              key={i}
              className="rain-streak"
              style={{
                left: `${d.left}%`,
                height: d.height,
                opacity: d.opacity,
                animationDuration: `${d.duration}s`,
                animationDelay: `${d.delay}s`,
              }}
            />
          ))}
        </div>
      )}

      {/* Kafe Tengah Malam: pendaran lampu pijar hangat lembut di sudut atas */}
      {room.id === 'kafe-tengah-malam' && (
        <div
          className="absolute -right-24 -top-24 h-[520px] w-[520px] rounded-full"
          style={{
            background:
              'radial-gradient(circle, rgba(200, 138, 85, 0.11) 0%, rgba(200, 138, 85, 0.04) 42%, transparent 72%)',
          }}
        />
      )}

      {/* Ruang Coding: subtle grid teknis */}
      {room.id === 'ruang-coding' && (
        <div
          className="absolute inset-0"
          style={{
            backgroundImage:
              'linear-gradient(rgba(235, 228, 216, 0.028) 1px, transparent 1px), linear-gradient(90deg, rgba(235, 228, 216, 0.028) 1px, transparent 1px)',
            backgroundSize: '48px 48px',
            maskImage: 'radial-gradient(ellipse at 50% 45%, black 15%, transparent 75%)',
            WebkitMaskImage: 'radial-gradient(ellipse at 50% 45%, black 15%, transparent 75%)',
          }}
        />
      )}

      {/* Subtle edge vignette */}
      <div
        className="absolute inset-0"
        style={{ background: 'radial-gradient(ellipse at center, transparent 52%, rgba(0, 0, 0, 0.42) 100%)' }}
      />
    </div>
  );
}
