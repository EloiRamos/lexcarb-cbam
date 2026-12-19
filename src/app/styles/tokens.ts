
export type ThemeMode = 'light' | 'dark';

export const colors = {
  // Primary palette (achromatic)
  ink: 'var(--lc-ink)',
  inkDeep: 'var(--lc-ink-deep)',
  inkSoft: 'var(--lc-ink-soft)',
  inkMute: 'var(--lc-ink-mute)',
  inkFaint: 'var(--lc-ink-faint)',

  // Surfaces
  paper: 'var(--lc-paper)',
  paper2: 'var(--lc-paper-2)',
  paper3: 'var(--lc-paper-3)',
  card: 'var(--lc-card)',

  // Borders
  line: 'var(--lc-line)',
  lineStrong: 'var(--lc-line-strong)',

  // Legacy aliases (for backwards compatibility)
  bgPrimary: 'var(--lc-paper)',
  bgSecondary: 'var(--lc-paper-2)',
  bgTertiary: 'var(--lc-paper-3)',
  textPrimary: 'var(--lc-ink)',
  textSecondary: 'var(--lc-ink-soft)',
  textMuted: 'var(--lc-ink-mute)',
  textInverse: 'var(--lc-paper)',
  borderLight: 'var(--lc-line)',
  borderMedium: 'var(--lc-line-strong)',
  borderDark: 'var(--lc-ink-faint)',

  // Interactive
  interactivePrimary: 'var(--lc-interactive-primary)',
  interactiveHover: 'var(--lc-interactive-hover)',
  interactiveActive: 'var(--lc-interactive-active)',

  // Pills / tags (visual only, no semantics)
  pillBg: 'var(--lc-pill-bg)',
  pillFg: 'var(--lc-pill-fg)',
  pillBorder: 'var(--lc-pill-border)',
  toneEmphasis: 'var(--lc-tone-emphasis)',
  toneOutline: 'var(--lc-tone-outline)',
} as const;

export const themeVariables: Record<ThemeMode, Record<string, string>> = {
  light: {
    '--lc-page': '#F4EFE7',
    '--lc-paper': '#EFE6D9',
    '--lc-paper-2': '#F7F1E8',
    '--lc-paper-3': '#EFE6D9',
    '--lc-card': '#FCFAF6',
    '--lc-ink': '#0A0F1C',
    '--lc-ink-deep': '#1B2B4B',
    '--lc-ink-soft': '#445063',
    '--lc-ink-mute': '#7A828F',
    '--lc-ink-faint': '#7A828F',
    '--lc-line': '#DDD4C7',
    '--lc-line-strong': '#C9BEAF',
    '--lc-interactive-primary': '#1B2B4B',
    '--lc-interactive-hover': '#445063',
    '--lc-interactive-active': '#FFFFFF',
    '--lc-pill-bg': '#F7F1E8',
    '--lc-pill-fg': '#1B2B4B',
    '--lc-pill-border': '#C9BEAF',
    '--lc-tone-emphasis': '#1B2B4B',
    '--lc-tone-outline': '#C9BEAF',
    '--lc-focus-ring': 'rgba(10,15,28,0.08)',
    '--lc-sidebar-shadow': '0 0 0 1px rgba(10,15,28,0.02)',
  },
  dark: {
    '--lc-page': '#0B0D10',
    '--lc-paper': '#1B2129',
    '--lc-paper-2': '#151A21',
    '--lc-paper-3': '#1B2129',
    '--lc-card': '#11151A',
    '--lc-ink': '#F5F7FA',
    '--lc-ink-deep': '#E8EBEF',
    '--lc-ink-soft': '#C7CDD5',
    '--lc-ink-mute': '#8D96A2',
    '--lc-ink-faint': '#8D96A2',
    '--lc-line': '#27303A',
    '--lc-line-strong': '#35404B',
    '--lc-interactive-primary': '#E8EBEF',
    '--lc-interactive-hover': '#C7CDD5',
    '--lc-interactive-active': '#0A0F1C',
    '--lc-pill-bg': '#151A21',
    '--lc-pill-fg': '#E8EBEF',
    '--lc-pill-border': '#35404B',
    '--lc-tone-emphasis': '#E8EBEF',
    '--lc-tone-outline': '#35404B',
    '--lc-focus-ring': 'rgba(243,245,248,0.10)',
    '--lc-sidebar-shadow': '0 0 0 1px rgba(255,255,255,0.03)',
  },
} as const;

export const spacing = {
  0: '0',
  1: '4px',
  2: '8px',
  3: '12px',
  4: '16px',
  5: '20px',
  6: '24px',
  7: '28px',
  8: '32px',
  9: '36px',
  10: '40px',
  11: '44px',
  12: '48px',
  16: '64px',
} as const;

export const typography = {
  fontFamily: {
    sans: '"Instrument Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif',
    mono: '"JetBrains Mono", ui-monospace, "SF Mono", Menlo, Consolas, monospace',
  },
  fontSize: {
    xs: '10px',
    sm: '11px',
    base: '13px',
    md: '14px',
    lg: '18px',
    xl: '28px',
    '2xl': '32px',
  },
  fontWeight: {
    normal: 400,
    medium: 500,
    semibold: 600,
    bold: 700,
  },
  letterSpacing: {
    tight: '-0.02em',
    normal: '0',
    wide: '0.05em',
    wider: '0.08em',
    widest: '0.16em',
  },
  lineHeight: {
    tight: 1.15,
    normal: 1.5,
    relaxed: 1.75,
  },
} as const;

export const borderRadius = {
  none: '0',
  sm: '6px',
  md: '10px',
  lg: '14px',
} as const;

export const shadows = {
  none: 'none',
  sm: '0 1px 2px rgba(10,15,28,0.05)',
  md: '0 4px 12px rgba(10,15,28,0.06), 0 1px 0 rgba(10,15,28,0.03)',
} as const;
