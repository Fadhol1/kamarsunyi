import './globals.css';
import type { Metadata, Viewport } from 'next';
import { Instrument_Serif, JetBrains_Mono, Plus_Jakarta_Sans } from 'next/font/google';

const instrumentSerif = Instrument_Serif({
  subsets: ['latin'],
  weight: '400',
  style: ['normal', 'italic'],
  variable: '--font-serif',
  display: 'swap',
});

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-sans',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'KamarSunyi — Ruang Kerja Virtual Senyap',
  description:
    'Silent co-working space berbasis body doubling. Fokus bersama orang lain secara real-time, tanpa kamera, mikrofon, atau chat.',
};

export const viewport: Viewport = {
  themeColor: '#121110',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="id"
      className={`${instrumentSerif.variable} ${plusJakarta.variable} ${jetbrainsMono.variable}`}
    >
      <body className="min-h-dvh bg-[#121110] font-sans text-[#EAE4D9] antialiased">
        {children}
        {/* Subtle SVG film grain overlay across the entire viewport */}
        <div className="film-grain pointer-events-none fixed inset-0 z-[100]" aria-hidden />
      </body>
    </html>
  );
}
