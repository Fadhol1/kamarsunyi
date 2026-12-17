'use client';

import { ArrowLeft, RotateCcw } from 'lucide-react';
import { formatDuration } from '@/lib/time';

interface CompletionModalProps {
  username: string;
  roomName: string;
  task: string;
  seconds: number;
  counted: boolean;
  completedAt: number;
  totalFocusSeconds: number;
  sessionsCompleted: number;
  onNewSession: () => void;
  onExit: () => void;
}

function formatReceiptDate(timestamp: number): string {
  const date = new Date(timestamp);
  const datePart = new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
  const timePart = new Intl.DateTimeFormat('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date);
  return `${datePart} · ${timePart}`;
}

/**
 * Kartu Ringkasan Sesi (Session Receipt) bergaya struk/tiket kertas minimalis.
 */
export default function CompletionModal({
  username,
  roomName,
  task,
  seconds,
  counted,
  completedAt,
  totalFocusSeconds,
  sessionsCompleted,
  onNewSession,
  onExit,
}: CompletionModalProps) {
  const minutes = Math.floor(Math.max(0, seconds) / 60);
  const durationLabel = minutes >= 1 ? `${minutes} menit` : '< 1 menit';

  return (
    <div className="fixed inset-0 z-[70] grid place-items-center bg-[#121110]/80 p-5">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="receipt-title"
        className="fade-in w-full max-w-[360px]"
      >
        {/* Tiket / Struk Kertas Minimalis */}
        <div className="rounded-xl border border-[#ebe4d8]/[0.12] bg-[#1A1917] px-6 py-7 shadow-2xl">
          {/* Header Struk */}
          <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-[0.2em] text-[#8E877D]">
            <span>Catatan Sesi Selesai</span>
            <span className="text-[#7D9B76]">●</span>
          </div>

          <h2 id="receipt-title" className="mt-3 font-serif text-3xl leading-tight text-[#EAE4D9]">
            {roomName}
          </h2>
          <p className="mt-1 text-xs text-[#8E877D]">
            {counted ? `Kerja bagus, ${username}.` : 'Sesi diakhiri lebih awal (< 1 menit).'}
          </p>

          {/* Garis putus-putus */}
          <div className="my-5 border-t border-dashed border-[#ebe4d8]/[0.15]" />

          {/* Rincian Data Sesi */}
          <dl className="space-y-3 text-xs">
            <div>
              <dt className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#8E877D]">Target</dt>
              <dd className="mt-1 break-words text-sm text-[#EAE4D9]">{task}</dd>
            </div>

            <div className="flex items-baseline justify-between gap-4 pt-1">
              <dt className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#8E877D]">Durasi fokus</dt>
              <dd className="font-mono text-sm tabular-nums text-[#EAE4D9]">{durationLabel}</dd>
            </div>

            <div className="flex items-baseline justify-between gap-4">
              <dt className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#8E877D]">Waktu selesai</dt>
              <dd className="font-mono text-xs tabular-nums text-[#8E877D]">{formatReceiptDate(completedAt)}</dd>
            </div>
          </dl>

          {/* Garis putus-putus */}
          <div className="my-5 border-t border-dashed border-[#ebe4d8]/[0.15]" />

          {/* Ringkasan kumulatif kecil */}
          <div className="flex items-center justify-between font-mono text-[11px] tabular-nums text-[#8E877D]">
            <span>Total fokus: {formatDuration(totalFocusSeconds)}</span>
            <span>{sessionsCompleted} sesi</span>
          </div>
        </div>

        {/* 2 Tombol Minimalis di Bawah Kartu */}
        <div className="mt-3 grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={onNewSession}
            className="flex items-center justify-center gap-1.5 rounded-lg bg-[#C88A55] px-3.5 py-2.5 text-xs font-medium text-[#121110] transition-all duration-500 ease-out hover:bg-[#d49661]"
          >
            <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.5} />
            <span>Lanjut Sesi Baru</span>
          </button>

          <button
            type="button"
            onClick={onExit}
            className="flex items-center justify-center gap-1.5 rounded-lg border border-[#ebe4d8]/[0.12] bg-[#1A1917] px-3.5 py-2.5 text-xs text-[#8E877D] transition-all duration-500 ease-out hover:border-[#ebe4d8]/[0.24] hover:text-[#EAE4D9]"
          >
            <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.5} />
            <span>Kembali ke Lobi</span>
          </button>
        </div>
      </div>
    </div>
  );
}
