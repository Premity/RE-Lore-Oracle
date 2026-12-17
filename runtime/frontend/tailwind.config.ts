import type { Config } from 'tailwindcss'

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        're-red': '#8B0000',
        're-red-bright': '#CC0000',
        're-dark': '#0a0a0a',
        're-surface': '#141414',
        're-surface-2': '#1e1e1e',
        're-border': '#2a2a2a',
        're-text': '#d4d4d4',
        're-muted': '#6b6b6b',
        // Terminal theme (phosphor CRT)
        'term-bg': '#070a07',
        'term-panel': '#0b100b',
        'term-line': '#2f5a30',
        'term-green': '#9fe8a0',
        'term-bright': '#c8ffc9',
        'term-dim': '#6fae70',
        'term-muted': '#558a56', // dimmest text colour that still passes 4.5:1
        'term-amber': '#ffb347',
        'term-red': '#ff5a4e',
      },
      fontFamily: {
        mono: ['JetBrains Mono', 'Courier New', 'monospace'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
        term: ['"IBM Plex Mono"', 'ui-monospace', 'monospace'],
        crt: ['VT323', '"IBM Plex Mono"', 'monospace'],
      },
    },
  },
  plugins: [],
} satisfies Config
