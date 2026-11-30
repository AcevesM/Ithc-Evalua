import type { Config } from 'tailwindcss';

// Theme-aware monochrome palette. "black" = page background, "white" = foreground.
// In light mode the CSS variables (app/globals.css) swap, so every bg-black / text-white /
// ink-* class inverts automatically — one design, two themes.
const v = (name: string) => `rgb(var(${name}) / <alpha-value>)`;

const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}', './hooks/**/*.{ts,tsx}', './lib/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        black: v('--c-black'),
        white: v('--c-white'),
        ink: {
          950: v('--c-ink-950'),
          900: v('--c-ink-900'),
          800: v('--c-ink-800'),
          500: v('--c-ink-500'),
          300: v('--c-ink-300'),
          100: v('--c-ink-100'),
        },
      },
      fontFamily: {
        sans: ['var(--font-sans)', 'system-ui', 'sans-serif'],
        mono: ['var(--font-mono)', 'ui-monospace', 'monospace'],
      },
      letterSpacing: {
        widest2: '0.25em',
      },
    },
  },
  plugins: [],
};

export default config;
