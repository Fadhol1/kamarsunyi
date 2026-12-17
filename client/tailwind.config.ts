import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        serif: ['var(--font-serif)', 'Georgia', 'serif'],
        sans: ['var(--font-sans)', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        mono: ['var(--font-mono)', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        paper: {
          DEFAULT: '#EAE4D9',
          muted: '#8E877D',
          faint: '#5E5850',
        },
        charcoal: {
          DEFAULT: '#121110',
          surface: '#1A1917',
          elevated: '#1F1D1A',
          well: '#22201D',
        },
        terracotta: '#C88A55',
        sage: '#7D9B76',
      },
    },
  },
  plugins: [],
};

export default config;
