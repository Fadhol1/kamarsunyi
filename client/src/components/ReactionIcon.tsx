import { Coffee } from 'lucide-react';
import type { ReactionType } from '@/lib/types';

/** Ikon reaksi garis tipis (tanpa emoji) — strokeWidth 1.5 */
export function ReactionIcon({ type, className = 'h-4 w-4' }: { type: ReactionType; className?: string }) {
  if (type === 'coffee') {
    return <Coffee className={className} strokeWidth={1.5} />;
  }
  // Minimalist thin-stroke applause / encouragement spark icon
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden
    >
      <path d="M7.5 13.5 11 10a1.4 1.4 0 0 1 2 2l-2.5 2.5" />
      <path d="M10.5 14.5 14.5 10.5a1.4 1.4 0 0 1 2 2L13 16" />
      <path d="M13 16l3.5-3.5a1.4 1.4 0 0 1 2 2L14 19a5.2 5.2 0 0 1-7.4 0l-.1-.1a5.2 5.2 0 0 1 0-7.4L9 9" />
      <path d="M12 4.5V6" />
      <path d="M16.8 6.2 15.8 7.3" />
      <path d="M7.2 6.2 8.2 7.3" />
    </svg>
  );
}
