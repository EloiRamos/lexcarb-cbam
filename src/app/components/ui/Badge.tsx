import React from 'react';
import { colors, spacing, borderRadius, typography } from '../../styles/tokens.js';

type BadgeTone = 'neutral' | 'muted' | 'emphasis' | 'outline';

interface BadgeProps {
  readonly tone?: BadgeTone;
  readonly children: React.ReactNode;
}

const TONE_STYLES: Record<BadgeTone, React.CSSProperties> = {
  neutral: {
    background: colors.bgSecondary,
    color: colors.textMuted,
    border: `1px solid ${colors.borderLight}`,
  },
  muted: {
    background: colors.bgTertiary,
    color: colors.textSecondary,
    border: `1px solid ${colors.borderMedium}`,
  },
  emphasis: {
    background: colors.toneEmphasis,
    color: colors.textInverse,
    border: `1px solid ${colors.toneEmphasis}`,
  },
  outline: {
    background: 'transparent',
    color: colors.textSecondary,
    border: `1px solid ${colors.toneOutline}`,
  },
};

export function Badge({ tone = 'neutral', children }: BadgeProps): React.ReactElement {
  return React.createElement('span', {
    style: {
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: `${spacing[1] as string} ${spacing[3] as string}`,
      borderRadius: '999px',
      fontSize: typography.fontSize.xs,
      fontFamily: typography.fontFamily.mono,
      fontWeight: typography.fontWeight.medium,
      letterSpacing: typography.letterSpacing.wider,
      textTransform: 'uppercase' as const,
      lineHeight: 1.2,
      ...TONE_STYLES[tone],
    } as React.CSSProperties,
  }, children);
}
