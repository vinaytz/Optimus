import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      /* ── Color Tokens ─────────────────────────────── */
      colors: {
        brand: {
          50:  '#EEF2FF',
          100: '#E0E7FF',
          200: '#C7D2FE',
          300: '#A5B4FC',
          400: '#818CF8',
          500: '#6366F1',  // primary accent — indigo
          600: '#4F46E5',
          700: '#4338CA',
          800: '#3730A3',
          900: '#312E81',
          950: '#1E1B4B',
        },
        surface: {
          0:   '#FFFFFF',
          50:  '#FAFAFA',
          100: '#F5F5F4',
          200: '#E7E5E4',
          300: '#D6D3D1',
          400: '#A8A29E',
          500: '#78716C',
          600: '#57534E',
          700: '#44403C',
          800: '#292524',
          900: '#1C1917',
          950: '#0C0A09',
        },
        success: { 50: '#F0FDF4', 500: '#22C55E', 600: '#16A34A', 700: '#15803D' },
        warning: { 50: '#FFFBEB', 500: '#F59E0B', 600: '#D97706', 700: '#B45309' },
        danger:  { 50: '#FEF2F2', 500: '#EF4444', 600: '#DC2626', 700: '#B91C1C' },
        info:    { 50: '#EFF6FF', 500: '#3B82F6', 600: '#2563EB', 700: '#1D4ED8' },
      },

      /* ── Typography Scale ─────────────────────────── */
      fontFamily: {
        sans: [
          'Inter',
          '-apple-system',
          'BlinkMacSystemFont',
          'Segoe UI',
          'Roboto',
          'sans-serif',
        ],
        mono: ['JetBrains Mono', 'Fira Code', 'monospace'],
      },
      fontSize: {
        'display-xl': ['3.5rem',  { lineHeight: '1.1',  letterSpacing: '-0.025em', fontWeight: '700' }],
        'display':    ['3rem',    { lineHeight: '1.1',  letterSpacing: '-0.025em', fontWeight: '700' }],
        'heading-1':  ['2.25rem', { lineHeight: '1.2',  letterSpacing: '-0.02em',  fontWeight: '700' }],
        'heading-2':  ['1.875rem',{ lineHeight: '1.25', letterSpacing: '-0.02em',  fontWeight: '600' }],
        'heading-3':  ['1.5rem',  { lineHeight: '1.3',  letterSpacing: '-0.015em', fontWeight: '600' }],
        'heading-4':  ['1.25rem', { lineHeight: '1.4',  letterSpacing: '-0.01em',  fontWeight: '600' }],
        'body-lg':    ['1.125rem',{ lineHeight: '1.6',  fontWeight: '400' }],
        'body':       ['1rem',    { lineHeight: '1.6',  fontWeight: '400' }],
        'body-sm':    ['0.875rem',{ lineHeight: '1.5',  fontWeight: '400' }],
        'caption':    ['0.75rem', { lineHeight: '1.5',  fontWeight: '500' }],
        'overline':   ['0.6875rem',{ lineHeight: '1.5', fontWeight: '600', letterSpacing: '0.08em' }],
      },

      /* ── Spacing (4px base) ───────────────────────── */
      spacing: {
        '0.5': '2px',
        '1':   '4px',
        '1.5': '6px',
        '2':   '8px',
        '2.5': '10px',
        '3':   '12px',
        '4':   '16px',
        '5':   '20px',
        '6':   '24px',
        '7':   '28px',
        '8':   '32px',
        '9':   '36px',
        '10':  '40px',
        '12':  '48px',
        '14':  '56px',
        '16':  '64px',
        '20':  '80px',
        '24':  '96px',
        '28':  '112px',
        '32':  '128px',
      },

      /* ── Border Radius ────────────────────────────── */
      borderRadius: {
        'xs':   '4px',
        'sm':   '6px',
        'md':   '8px',
        'lg':   '12px',
        'xl':   '16px',
        '2xl':  '20px',
        '3xl':  '24px',
      },

      /* ── Shadows (soft, layered) ──────────────────── */
      boxShadow: {
        'xs':   '0 1px 2px 0 rgb(0 0 0 / 0.04)',
        'sm':   '0 1px 3px 0 rgb(0 0 0 / 0.06), 0 1px 2px -1px rgb(0 0 0 / 0.06)',
        'md':   '0 4px 6px -1px rgb(0 0 0 / 0.06), 0 2px 4px -2px rgb(0 0 0 / 0.04)',
        'lg':   '0 10px 15px -3px rgb(0 0 0 / 0.06), 0 4px 6px -4px rgb(0 0 0 / 0.04)',
        'xl':   '0 20px 25px -5px rgb(0 0 0 / 0.06), 0 8px 10px -6px rgb(0 0 0 / 0.04)',
        'card': '0 1px 3px 0 rgb(0 0 0 / 0.04), 0 1px 2px -1px rgb(0 0 0 / 0.02)',
        'elevated': '0 4px 12px 0 rgb(0 0 0 / 0.05), 0 1px 4px -1px rgb(0 0 0 / 0.03)',
        'float': '0 12px 28px -4px rgb(0 0 0 / 0.08), 0 4px 8px -2px rgb(0 0 0 / 0.04)',
      },

      /* ── Transitions ──────────────────────────────── */
      transitionDuration: {
        '150': '150ms',
        '200': '200ms',
        '250': '250ms',
      },
      transitionTimingFunction: {
        'ease-out-expo': 'cubic-bezier(0.19, 1, 0.22, 1)',
      },

      /* ── Max Width ────────────────────────────────── */
      maxWidth: {
        'container': '1280px',
        'narrow':    '640px',
        'wide':      '1440px',
      },

      /* ── Keyframes & Animations ───────────────────── */
      keyframes: {
        'fade-in': {
          from: { opacity: '0', transform: 'translateY(4px)' },
          to:   { opacity: '1', transform: 'translateY(0)' },
        },
        'fade-out': {
          from: { opacity: '1' },
          to:   { opacity: '0' },
        },
        'slide-up': {
          from: { opacity: '0', transform: 'translateY(16px)' },
          to:   { opacity: '1', transform: 'translateY(0)' },
        },
        'scale-in': {
          from: { opacity: '0', transform: 'scale(0.96)' },
          to:   { opacity: '1', transform: 'scale(1)' },
        },
        'spin-slow': {
          from: { transform: 'rotate(0deg)' },
          to:   { transform: 'rotate(360deg)' },
        },
        'pulse-soft': {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.6' },
        },
      },
      animation: {
        'fade-in':   'fade-in 0.2s ease-out',
        'fade-out':  'fade-out 0.15s ease-in',
        'slide-up':  'slide-up 0.3s cubic-bezier(0.19, 1, 0.22, 1)',
        'scale-in':  'scale-in 0.2s ease-out',
        'spin-slow': 'spin-slow 2s linear infinite',
        'pulse-soft':'pulse-soft 2s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};

export default config;
