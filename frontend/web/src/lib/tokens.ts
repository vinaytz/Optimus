/* ── Design Tokens (JS reference) ─────────────────── */

export const tokens = {
  color: {
    brand: {
      primary:   '#4F46E5',
      hover:     '#4338CA',
      light:     '#EEF2FF',
      muted:     '#C7D2FE',
    },
    surface: {
      background: '#FFFFFF',
      subtle:     '#FAFAFA',
      muted:      '#F5F5F4',
      border:     '#E7E5E4',
      text:       '#1C1917',
      secondary:  '#57534E',
      tertiary:   '#A8A29E',
    },
    semantic: {
      success: '#22C55E',
      warning: '#F59E0B',
      danger:  '#EF4444',
      info:    '#3B82F6',
    },
  },
  radius: {
    xs: '4px',
    sm: '6px',
    md: '8px',
    lg: '12px',
    xl: '16px',
  },
  spacing: {
    xs:  '4px',
    sm:  '8px',
    md:  '16px',
    lg:  '24px',
    xl:  '32px',
    '2xl': '48px',
    '3xl': '64px',
  },
} as const;
