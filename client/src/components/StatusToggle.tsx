'use client';

import { Coffee, Moon } from 'lucide-react';
import type { UserStatus } from '@/lib/types';

interface StatusToggleProps {
  status: UserStatus;
  onChange: (status: 'focus' | 'break') => void;
}

export default function StatusToggle({ status, onChange }: StatusToggleProps) {
  return (
    <div className="flex items-center gap-2">
      {status === 'idle' && (
        <span className="hidden items-center gap-1 text-[11px] text-[#8E877D] sm:flex" title="Terdeteksi idle">
          <Moon className="h-3 w-3" strokeWidth={1.5} />
          Idle
        </span>
      )}
      <div className="flex items-center gap-1" role="radiogroup" aria-label="Status">
        <button
          type="button"
          role="radio"
          aria-checked={status === 'focus'}
          onClick={() => onChange('focus')}
          className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs transition-all duration-500 ease-out ${
            status === 'focus'
              ? 'bg-[#22201D] text-[#EAE4D9]'
              : 'text-[#8E877D] hover:text-[#EAE4D9]'
          }`}
        >
          <span
            className="h-1.5 w-1.5 rounded-full transition-colors duration-500"
            style={{ backgroundColor: status === 'focus' ? '#7D9B76' : '#5E5850' }}
          />
          <span>Fokus</span>
        </button>

        <button
          type="button"
          role="radio"
          aria-checked={status === 'break'}
          onClick={() => onChange('break')}
          className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs transition-all duration-500 ease-out ${
            status === 'break'
              ? 'bg-[#22201D] text-[#EAE4D9]'
              : 'text-[#8E877D] hover:text-[#EAE4D9]'
          }`}
        >
          <Coffee className="h-3.5 w-3.5" strokeWidth={1.5} />
          <span className="hidden lg:inline">Istirahat</span>
          <span className="lg:hidden">Rehat</span>
        </button>
      </div>
    </div>
  );
}
